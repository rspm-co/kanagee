import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {versionImageUrls} from './versioned-assets.mjs';
import {createServer} from 'vite';
import {event,venueFullAddress} from '../src/config/event.js';
import {publicPages,siteUrl,structuredData,pageMarkdown,festivalFacts} from '../src/config/site.js';
await mkdir(new URL('../dist/server/',import.meta.url),{recursive:true});
await mkdir(new URL('../dist/scripts/',import.meta.url),{recursive:true});
for(const file of ['server.js','server/app.js','server/admin.js','server/bookingStatus.js','server/feedback.js','shared/feedback.js','server/interestReport.js','server/agents.js','package.json','package-lock.json','scripts/hostinger-build.mjs']){
  await mkdir(new URL('./',new URL('../dist/'+file,import.meta.url)),{recursive:true});
  await copyFile(new URL('../'+file,import.meta.url),new URL('../dist/'+file,import.meta.url));
}
const output=new URL('../dist/client/',import.meta.url);
// Standalone unlisted display: intentionally excluded from all public discovery lists.
const countdownUrl=new URL('countdown/index.html',output);
await writeFile(countdownUrl,versionImageUrls(await readFile(countdownUrl,'utf8')));
let html=await readFile(new URL('index.html',output),'utf8');

// Inline Vite's exact compiled stylesheet: no duplicate rules or unstyled first paint.
const styles=[...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)];
let inlineBytes=0;
for(const match of styles){
  const href=match[0].match(/\bhref="([^"]+)"/)?.[1];
  if(!href?.startsWith('/assets/')||!href.endsWith('.css'))continue;
  const root=fileURLToPath(output);
  const stylesheet=resolve(root,'.'+href);
  if(relative(root,stylesheet).startsWith('..'))throw new Error('Stylesheet outside build output');
  const css=await readFile(stylesheet,'utf8');
  if(/@import\s/i.test(css))throw new Error('Render-blocking CSS import found');
  html=html.replace(match[0],'<style data-site-styles>'+css.replace(/<\/style/gi,'<\\/style')+'</style>');
  inlineBytes+=Buffer.byteLength(css);
}
if(!inlineBytes)throw new Error('Compiled stylesheet was not found for inlining');
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
// Render the actual React pages at build time so content is available without JavaScript.
const renderer=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',ssr:{noExternal:['gsap']}});
const defaultHousefull=event.housefull;
await writeFile(new URL('booking-status-default.json',output),JSON.stringify({housefull:defaultHousefull}));
const runtimeDirectory=new URL('../site-pages/',output);
await mkdir(runtimeDirectory,{recursive:true});
const runtimeRoutes={};
let stopBuildMotion;
try{
  const runtimeEvent=await renderer.ssrLoadModule('/src/config/event.js');
  runtimeEvent.event.housefull=false;runtimeEvent.event.ticketBookingEnabled=!runtimeEvent.event.feedbackEnabled;
  const rendering=await renderer.ssrLoadModule('/src/build-render.jsx');
  stopBuildMotion=rendering.stopBuildMotion;
  for(const page of [...publicPages,{path:'/admin/',title:'KANAGEE Admin',description:'Private KANAGEE administration.'}]){
    const admin=page.path==='/admin/';
    const name=page.path==='/'?'home':page.path.split('/').filter(Boolean).join('-');
    if(!admin)runtimeRoutes[page.path.replace(/\/$/,'')||'/']=name;
    for(const housefull of admin?[false]:[false,true]){
      event.housefull=housefull;event.ticketBookingEnabled=!housefull&&!event.feedbackEnabled;
      let document=page.path==='/'&&!housefull?html:html.replace(/<link\b[^>]*\bdata-landing-hero\b[^>]*>/g,'');
      const title=housefull&&!event.feedbackEnabled?'KANAGEE is Housefull — Bookings Closed':page.title;
      const description=housefull&&!event.feedbackEnabled?'KANAGEE is Housefull. Bookings are currently closed. View your previously booked ticket.':page.description;
      document=document.replace(/<title>[^<]*<\/title>/,'<title>'+escape(title)+'</title>').replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+escape(description)+'"/>');
      const canonical=siteUrl+page.path;
      document=document.replace('</head>','<link rel="canonical" href="'+canonical+'"/>'+(admin?'<meta name="robots" content="noindex,nofollow"/>':'<link rel="alternate" type="text/markdown" href="'+canonical+'index.md"/><script type="application/ld+json">'+JSON.stringify(structuredData(page)).replaceAll('<','\\u003c')+'</script><script data-booking-status>window.__KANAGEE_BOOKING_STATUS__='+JSON.stringify({housefull})+';</script>')+'</head>');
      if(!housefull&&page.path==='/festival/')document=document.replace('</head>','<link rel="preload" as="image" type="image/webp" href="/festival-thali.webp" imagesrcset="/festival-thali-480w.webp 480w, /festival-thali-640w.webp 640w, /festival-thali-800w.webp 800w, /festival-thali.webp 1254w" imagesizes="(max-width: 760px) 88vw, (max-width: 1350px) 43vw, 580px" fetchpriority="high"></head>');
      if(!admin)document=document.replace('<div id="root"></div>','<div id="root">'+rendering.renderPage(page.path,{housefull})+'</div>');
      document=versionImageUrls(document);
      const directory=new URL('.'+page.path,output);await mkdir(directory,{recursive:true});
      if(!housefull)await writeFile(new URL('index.html',directory),document);
      if(!admin){
        await writeFile(new URL(name+'.'+(housefull?'housefull':'open')+'.html',runtimeDirectory),document);
        if(!housefull)await writeFile(new URL('index.md',directory),pageMarkdown(page));
      }
    }
  }
  await writeFile(new URL('routes.json',runtimeDirectory),JSON.stringify(runtimeRoutes));
}finally{event.housefull=defaultHousefull;event.ticketBookingEnabled=!defaultHousefull&&!event.feedbackEnabled;stopBuildMotion?.();await renderer.close()}
await writeFile(new URL('sitemap.xml',output),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicPages.map(p=>'<url><loc>'+siteUrl+p.path+'</loc></url>').join('')+'</urlset>\n');
await writeFile(new URL('robots.txt',output),'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nContent-Signal: search=yes, ai-input=yes, ai-train=no\n\nSitemap: '+siteUrl+'/sitemap.xml\n');
await writeFile(new URL('llms.txt',output),'# KANAGEE\n\n> Maharashtra food festival organised by Ladachi Kulfi — R S Papal Group.\n\n'+event.dates+', '+event.dailyHours+', '+venueFullAddress+'. Toll-free: 1800 210 3696. Book through the Ladachi Kulfi mobile app.\n\n## Official pages\n\n'+publicPages.map(p=>'- ['+p.title+']('+siteUrl+p.path+'): '+p.description).join('\n')+'\n\n## Agent resources\n\n- [Markdown home]('+siteUrl+'/index.md)\n- [MCP server card]('+siteUrl+'/.well-known/mcp/server-card.json)\n\nPublic MCP tools only provide festival information; they cannot access signups, administer the site, or book tickets.\n');
console.log('Deployment prepared: inlined '+inlineBytes+' bytes of site CSS; fonts load without blocking first paint.');
await writeFile(new URL('agent-data.json',output),JSON.stringify(festivalFacts()));
