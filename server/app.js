import express from 'express';
import rateLimit from 'express-rate-limit';
import {adminRoutes} from './admin.js';
import {agentRoutes} from './agents.js';
import {createBookingStatusStore} from './bookingStatus.js';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createFeedbackService} from './feedback.js';

export function createApp({pool, origin, staticDirectory, admin,bookingStatusStore,defaultHousefull=false,feedbackService}) {
  const app=express();
  const feedback=feedbackService??createFeedbackService({pool});
  const bookingStore=bookingStatusStore??createBookingStatusStore({pool});
  const status=async()=>{try{return (await bookingStore.get())?.housefull??defaultHousefull}catch{return defaultHousefull}};
  const runtimeDirectory=resolve(staticDirectory,'../site-pages');
  let runtimeRoutes={};try{runtimeRoutes=JSON.parse(readFileSync(resolve(runtimeDirectory,'routes.json'),'utf8'))}catch{}
  const templates=new Map();
  app.disable('x-powered-by');
  app.get('/api/booking-status',async(_req,res)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');res.json({ok:true,housefull:await status()})});
  app.use('/api', (_req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next()});
  app.use('/api',rateLimit({windowMs:60_000,limit:15,standardHeaders:'draft-7',legacyHeaders:false,message:{ok:false,message:'Please try again in a minute.'}}));
  app.use('/api/feedback',express.json({limit:'32kb'}));
  app.use('/api',express.json({limit:'2kb'}));
  app.use('/api/admin',adminRoutes({pool,origin,admin,bookingStatusStore:bookingStore,defaultHousefull,feedbackService:feedback}));
  app.post('/api/feedback',rateLimit({windowMs:15*60_000,limit:10,standardHeaders:'draft-7',legacyHeaders:false,message:{ok:false,message:'You have submitted several responses. Please try again later.'}}),async(req,res)=>{
    if(req.get('origin')!==origin)return res.status(403).json({ok:false,message:'Please submit feedback from the KANAGEE website.'});
    if(!req.is('application/json'))return res.status(415).json({ok:false,message:'Please use the feedback form.'});
    try{const result=await feedback.submit(req.body);res.status(result.ok?201:422).json(result)}
    catch{console.error('Festival feedback could not be saved.');res.status(503).json({ok:false,message:'Your feedback could not be saved. Please try again shortly; your answers are still on this page.'})}
  });
  app.get('/api/health',(_req,res)=>res.json({ok:true}));
  const register=async(req,res)=>{
    if(req.get('origin')&&req.get('origin')!==origin)return res.status(403).json({ok:false});
    if(!req.is('application/json'))return res.status(415).json({ok:false});
    const {mobile,consent,purpose}=req.body??{};
    if(typeof mobile!=='string'||!/^\+91[6-9]\d{9}$/.test(mobile)||consent!==true||purpose!=='ticket-launch')return res.status(422).json({ok:false});
    if(!pool)return res.status(503).json({ok:false,message:'Registration is not configured yet.'});
    try{
      await pool.execute("INSERT INTO ticket_interests (mobile,purpose,consent_at,created_at) VALUES (?, 'ticket-launch', UTC_TIMESTAMP(), UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE id=id",[mobile]);
      return res.json({ok:true});
    }catch{
      console.error('Ticket interest registration failed.');
      return res.status(503).json({ok:false,message:'Unable to save right now. Please try again.'});
    }
  };
  // Preserve the previous endpoint for frontend builds already deployed.
  app.post(['/api/ticket-interest','/api/ticket-interest.php'],register);
  app.use('/api',(_req,res)=>res.status(404).json({ok:false}));
  app.use(agentRoutes({staticDirectory,origin}));
  app.use('/countdown',(_req,res,next)=>{res.set('X-Robots-Tag','noindex, nofollow, noarchive');next()});
  // Keep old registration links usable while stall applications are closed.
  app.get('/register', (_req,res)=>{
    res.set('Cache-Control','no-store');
    res.redirect(302,'/');
  });
  // Choose a prerendered page before sending HTML, so the wrong screen never flashes.
  app.use(async(req,res,next)=>{
    if(!['GET','HEAD'].includes(req.method))return next();
    const route=req.path.replace(/\/index\.html$/,'/').replace(/\/$/,'')||'/';
    const name=runtimeRoutes[route];if(typeof name!=='string')return next();
    const file=name+'.'+(await status()?'housefull':'open')+'.html';
    try{
      if(!templates.has(file))templates.set(file,await readFile(resolve(runtimeDirectory,file),'utf8'));
      res.set('Cache-Control','no-store');res.type('html').send(templates.get(file));
    }catch{res.status(503).type('text').send('The website is temporarily unavailable. Please try again shortly.')}
  });
  app.use(express.static(staticDirectory,{dotfiles:'deny',index:'index.html',setHeaders(res,file){
    const name=file.replaceAll('\\','/');
    const versioned=/\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(name)||/\.[a-f0-9]{12}\.(webp|svg|jpg)$/.test(name);
    res.set('Cache-Control',versioned?'public, max-age=31536000, immutable':'no-cache');
  }}));
  app.use((error,_req,res,_next)=>res.status(error.status===413?413:400).json({ok:false,message:'Invalid request.'}));
  return app;
}
