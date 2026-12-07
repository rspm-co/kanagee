import React from 'react';
import {createRoot} from 'react-dom/client';
import SiteShell from './components/SiteShell';
import {SiteHeader,SiteFooter} from './components/SiteChrome';
import './styles/main.css';
import {event} from './config/event';

async function start(){
 const runtime=window.__KANAGEE_BOOKING_STATUS__;
 if(typeof runtime?.housefull==='boolean'){event.housefull=runtime.housefull;event.ticketBookingEnabled=!runtime.housefull&&!event.feedbackEnabled}
 const path=window.location.pathname.replace(/\/$/,'');
 if(path==='/feedback'||(event.feedbackEnabled&&(path===''||(event.housefull&&!['/admin','/about','/contact','/terms','/privacy'].includes(path))))){
  const {default:Page}=path==='/feedback'?await import('./components/FeedbackPage'):await import('./components/PostEventPage');
  createRoot(document.getElementById('root')).render(<Page/>);return;
 }
 if(event.housefull&&path!=='/admin'&&!['/about','/contact','/terms','/privacy'].includes(path)){
  const {default:HousefullPage}=await import('./components/HousefullPage');
  createRoot(document.getElementById('root')).render(<HousefullPage/>);
  document.title='KANAGEE is Housefull — Bookings Closed';
  return;
 }
 let Page,chrome=false;
 if(path==='/admin')Page=(await import('./components/Admin')).default;
 else if(path==='/about')Page=(await import('./components/AboutPage')).default;
 else if(path==='/festival')Page=(await import('./components/FestivalPage')).default;
 else if(['/about','/contact','/terms','/privacy'].includes(path)){Page=(await import('./components/InformationPage')).default;chrome=true}
 else Page=(await import('./components/LandingPage')).default;
 createRoot(document.getElementById('root')).render(<React.StrictMode><SiteShell path={path}>{paused=><Page path={path} paused={paused} {...(chrome?{header:<SiteHeader/>,footer:<SiteFooter/>}:path===''?{footer:<SiteFooter/>}:{})}/>}</SiteShell></React.StrictMode>);
 if(navigator.modelContext?.registerTool)void import('./agentTools.js').then(({registerAgentTools})=>registerAgentTools());
}
void start().catch(()=>{
 // Retain the prerendered content and working links if a chunk cannot download.
 console.error('Interactive features could not load. Please refresh the page.');
});
