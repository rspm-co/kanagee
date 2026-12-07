import React from 'react';
import {ArrowUpRight,Heart,MessageSquare} from 'lucide-react';
import {event} from '../config/event';

export default function PostEventPage(){
 return <div className="post-event-page"><header className="feedback-header"><a href="/" aria-label="KANAGEE home"><img src="/kanagee-logo-transparent-128w.webp" width="55" height="60" alt="कणगी — KANAGEE"/><span>KANAGEE<small>FOOD, PEOPLE & MEMORIES</small></span></a><a className="post-event-header-link" href="/feedback/">Share feedback <ArrowUpRight size={16}/></a></header>
  <main><section className="post-event-hero"><div className="post-event-copy"><span className="eyebrow">{event.dates} · THANK YOU, PUNE</span><h1>The festival ends.<br/><em>The flavours stay.</em></h1><p className="post-event-marathi" lang="mr">कणगीला दिलेल्या भरभरून प्रतिसादाबद्दल मनःपूर्वक धन्यवाद!</p><p>Thank you for celebrating Maharashtra’s flavours, people, and traditions with us. You made KANAGEE special.</p><a className="button" href="/feedback/">Share your experience <ArrowUpRight size={18}/></a><span className="post-event-caption">Your feedback helps shape what comes next.</span></div><figure className="post-event-visual"><img src="/heritage-thali-cutout-640w.webp" width="640" height="640" alt="A Maharashtrian thali celebrating regional flavours" fetchPriority="high"/><figcaption>36 districts. So many memories.</figcaption></figure></section>
  <section className="post-event-feedback"><div><MessageSquare size={27} aria-hidden="true"/><span className="eyebrow">WE’RE LISTENING</span><h2>Every experience matters.</h2><p>From the food to the facilities, tell us what worked and what we can improve. Share department-wise ratings, highlights, and suggestions.</p></div><a className="button" href="/feedback/">Give feedback <ArrowUpRight size={17}/></a></section>
  </main><footer className="post-event-footer"><span><Heart size={15} aria-hidden="true"/> Made memorable by you.</span><nav aria-label="Information"><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href={'tel:'+event.contact.tel}>{event.contact.telephone}</a></nav></footer>
 </div>;
}
