import React,{useEffect,useRef} from 'react';
import {ArrowUpRight,Heart,MessageSquare,X} from 'lucide-react';
import {event} from '../config/event';

export default function PostEventPage(){
 const popup=useRef(null);
 useEffect(()=>{
  const key='kanagee-feedback-popup-2026';let timer;let previousFocus;let previousOverflow;let locked=false;
  function restore(){if(locked){document.body.style.overflow=previousOverflow;locked=false}if(previousFocus?.isConnected)previousFocus.focus()}
  function open(){
   try{if(sessionStorage.getItem(key))return}catch{}
   if(document.hidden||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,[contenteditable="true"]')){timer=setTimeout(open,1500);return}
   const dialog=popup.current;if(!dialog?.showModal)return;
   previousFocus=document.activeElement;dialog.showModal();previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';locked=true;
   try{sessionStorage.setItem(key,'shown')}catch{}
  }
  const dialog=popup.current;dialog?.addEventListener('close',restore);timer=setTimeout(open,1000);
  return()=>{clearTimeout(timer);dialog?.removeEventListener('close',restore);if(dialog?.open)dialog.close();restore()};
 },[]);
 function closeOutside(e){if(e.target!==e.currentTarget)return;const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.current?.close()}

 return <div className="post-event-page"><header className="feedback-header"><a href="/" aria-label="KANAGEE home"><img src="/kanagee-logo-transparent-128w.webp" width="55" height="60" alt="कणगी — KANAGEE"/><span>KANAGEE<small>FOOD, PEOPLE & MEMORIES</small></span></a><a className="post-event-header-link" href="/feedback/">Share feedback <ArrowUpRight size={16}/></a></header>
  <main><section className="post-event-hero"><div className="post-event-copy"><span className="eyebrow">{event.dates} · THANK YOU, PUNE</span><h1>The festival ends.<br/><em>The flavours stay.</em></h1><p className="post-event-marathi" lang="mr">कणगीला दिलेल्या भरभरून प्रतिसादाबद्दल मनःपूर्वक धन्यवाद!</p><p>Thank you for celebrating Maharashtra’s flavours, people, and traditions with us. You made KANAGEE special.</p><a className="button" href="/feedback/">Share your experience <ArrowUpRight size={18}/></a><span className="post-event-caption">Your feedback helps shape what comes next.</span></div><figure className="post-event-visual"><img src="/heritage-thali-cutout-640w.webp" width="640" height="640" alt="A Maharashtrian thali celebrating regional flavours" fetchPriority="high"/><figcaption>36 districts. So many memories.</figcaption></figure></section>
  <section className="post-event-feedback"><div><MessageSquare size={27} aria-hidden="true"/><span className="eyebrow">WE’RE LISTENING</span><h2>Every experience matters.</h2><p>From the food to the facilities, tell us what worked and what we can improve. Share your views and suggestions for each department.</p></div><a className="button" href="/feedback/">Give feedback <ArrowUpRight size={17}/></a></section>
  </main><footer className="post-event-footer"><span><Heart size={15} aria-hidden="true"/> Made memorable by you.</span><nav aria-label="Information"><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href={'tel:'+event.contact.tel}>{event.contact.telephone}</a></nav></footer>
 <dialog ref={popup} className="feedback-invite-dialog" aria-labelledby="feedback-invite-title" aria-describedby="feedback-invite-description" onClick={closeOutside}>
   <button className="feedback-invite-close" type="button" aria-label="Close feedback popup" onClick={()=>popup.current?.close()}><X size={20}/></button>
   <span className="feedback-invite-icon"><MessageSquare size={26} aria-hidden="true"/></span><span className="eyebrow">YOU MADE KANAGEE SPECIAL</span>
   <h2 id="feedback-invite-title">Your voice shapes<br/><em>what comes next.</em></h2>
   <p id="feedback-invite-description">What should we change at KANAGEE? Tell us in your own words about the food, service, facilities, and events.</p>
   <a className="button" href="/feedback/" autoFocus>Share your feedback <ArrowUpRight size={18}/></a>
   <button className="feedback-invite-later" type="button" onClick={()=>popup.current?.close()}>Maybe later</button><small>About 4 minutes · Name and phone are optional</small>
  </dialog></div>;
}
