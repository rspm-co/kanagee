import express from 'express';
import {writeInterestReport} from './interestReport.js';
import rateLimit from 'express-rate-limit';
import {createHmac,createHash,timingSafeEqual,randomBytes} from 'node:crypto';

const cookieName='__Host-kanagee_admin';
const ttl=3600;
const equal=(a,b)=>timingSafeEqual(createHash('sha256').update(String(a)).digest(),createHash('sha256').update(String(b)).digest());
export function adminRoutes({pool,origin,admin={},bookingStatusStore,defaultHousefull=false,feedbackService}){
  const router=express.Router();
  const ready=typeof admin.password==='string'&&admin.password.length>=12&&typeof admin.secret==='string'&&admin.secret.length>=32;
  const sign=value=>createHmac('sha256',admin.secret).update(value).digest('base64url');
  const cookie=(value,age=ttl)=>`${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
  router.use((_req,res,next)=>{res.set('Cache-Control','no-store');res.set('Vary','Cookie');next()});
  router.post('/login',rateLimit({windowMs:15*60_000,limit:5,standardHeaders:'draft-7',legacyHeaders:false,message:{ok:false,message:'Too many login attempts. Try again in 15 minutes.'}}), (req,res)=>{
    if(!ready)return res.status(503).json({ok:false,message:'Admin access has not been configured.'});
    if(req.get('origin')!==origin)return res.status(403).json({ok:false});
    const {username,password}=req.body??{};
    if(typeof username!=='string'||typeof password!=='string'||!equal(username,admin.username||'admin')||!equal(password,admin.password))return res.status(401).json({ok:false,message:'Incorrect username or password.'});
    const payload=Buffer.from(JSON.stringify({exp:Date.now()+ttl*1000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
    res.set('Set-Cookie',cookie(payload+'.'+sign(payload)));return res.json({ok:true});
  });
  router.post('/logout',(req,res)=>{
    if(req.get('origin')!==origin)return res.status(403).json({ok:false});
    res.set('Set-Cookie',cookie('',0));res.json({ok:true});
  });
  router.use((req,res,next)=>{
    if(!ready)return res.status(503).json({ok:false,message:'Admin access has not been configured.'});
    try{
      const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
      const parts=token.split('.');
      if(parts.length!==2||!equal(parts[1],sign(parts[0])))throw Error('Unauthorized');
      const data=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
      if(!Number.isFinite(data.exp)||data.exp<=Date.now())throw Error('Expired');
      next();
    }catch{return res.status(401).json({ok:false,message:'Please sign in again.'})}
  });
  router.get('/session',(_req,res)=>res.json({ok:true}));
  router.get('/feedback',async(req,res)=>{
    const page=Math.max(1,Math.min(100000,Number.parseInt(req.query.page,10)||1));
    try{res.json(await feedbackService.list(page))}
    catch{res.status(503).json({ok:false,message:'Unable to load festival feedback. Please check the database connection.'})}
  });
  router.get('/feedback/export',async(_req,res)=>{
    try{
      res.set('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.set('Content-Disposition','attachment; filename="kanagee-festival-feedback.xlsx"');
      await feedbackService.export(res);
    }catch{
      if(res.headersSent){res.destroy();return}
      res.removeHeader('Content-Disposition');res.status(503).type('json').json({ok:false,message:'Unable to export festival feedback. Please try again.'});
    }
  });
  router.get('/booking-status',async(_req,res)=>{
    try{
      const saved=await bookingStatusStore.get({fresh:true});
      res.json({ok:true,housefull:saved?.housefull??defaultHousefull,updatedAt:saved?.updatedAt??null});
    }catch{return res.status(503).json({ok:false,message:'Unable to load booking status. Check the database connection and settings-table permissions.'})}
  });
  router.put('/booking-status',async(req,res)=>{
    if(req.get('origin')!==origin)return res.status(403).json({ok:false,message:'Request origin was rejected.'});
    if(!req.is('application/json'))return res.status(415).json({ok:false});
    if(typeof req.body?.housefull!=='boolean')return res.status(422).json({ok:false,message:'Choose Housefull on or off.'});
    try{
      const saved=await bookingStatusStore.set(req.body.housefull);
      res.json({ok:true,...saved});
    }catch{return res.status(503).json({ok:false,message:'Booking status was not saved. Check the database connection and settings-table permissions, then try again.'})}
  });
  router.get('/interests/export',async(req,res)=>{
    if(!pool)return res.status(503).json({ok:false,message:'Database is not configured.'});
    const search=typeof req.query.search==='string'?req.query.search.replace(/\D/g,'').slice(0,12):'';
    const baseFilter="purpose='ticket-launch'"+(search?' AND mobile LIKE ?':'');
    const baseValues=search?['%'+search+'%']:[];
    async function batch(cursor){
      const cursorFilter=cursor?' AND (created_at < ? OR (created_at = ? AND id < ?))':'';
      const values=cursor?[...baseValues,cursor.created_at,cursor.created_at,cursor.id]:baseValues;
      const [rows]=await pool.execute('SELECT id,mobile,consent_at,created_at,notification_status,notified_at FROM ticket_interests WHERE '+baseFilter+cursorFilter+' ORDER BY created_at DESC,id DESC LIMIT 500',values);
      return rows;
    }
    try{
      const first=await batch(null);
      async function* contacts(){
        let rows=first;
        while(rows.length){
          for(const row of rows)yield row;
          if(rows.length<500)return;
          rows=await batch(rows[rows.length-1]);
        }
      }
      const timestamp=new Date().toISOString().replace(/[:.]/g,'-');
      res.set('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.set('Content-Disposition','attachment; filename="kanagee-interested-visitors-'+timestamp+'.xlsx"');
      await writeInterestReport({stream:res,records:contacts(),search});
    }catch{
      console.error('Admin Excel report export failed.');
      if(res.headersSent){res.destroy();return}
      res.removeHeader('Content-Disposition');res.status(503).json({ok:false,message:'Unable to generate the Excel report. Please try again.'});
    }
  });
  router.get('/interests',async(req,res)=>{
    if(!pool)return res.status(503).json({ok:false,message:'Database is not configured.'});
    const page=Math.max(1,Math.min(100000,Number.parseInt(req.query.page,10)||1));
    const search=typeof req.query.search==='string'?req.query.search.replace(/\D/g,'').slice(0,12):'';
    const filter="purpose='ticket-launch'"+(search?' AND mobile LIKE ?':'');
    const values=search?['%'+search+'%']:[];
    try{
      const [counts]=await pool.execute('SELECT COUNT(*) AS total FROM ticket_interests WHERE '+filter,values);
      const [rows]=await pool.execute('SELECT id,mobile,consent_at,created_at,notification_status,notified_at FROM ticket_interests WHERE '+filter+' ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET '+((page-1)*25),values);
      res.json({ok:true,total:Number(counts[0].total),page,pageSize:25,rows});
    }catch{console.error('Admin contact list query failed.');res.status(503).json({ok:false,message:'Unable to load contacts. Check the database connection and table setup.'})}
  });
  return router;
}
