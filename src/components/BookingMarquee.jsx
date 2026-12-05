import React,{useState} from 'react';
import {Pause,Play} from 'lucide-react';

export default function BookingMarquee({paused=false}){
 const [stopped,setStopped]=useState(false);
 return <aside className="online-booking-marquee" aria-label="Important ticket booking information" data-paused={paused||stopped}>
  <p className="sr-only">6th December 2026: Online bookings only. No offline bookings are available.</p>
  <div className="online-booking-window" aria-hidden="true"><div className="online-booking-track">{[0,1].map(copy=><span className="online-booking-group" key={copy}><strong>6TH DECEMBER 2026</strong><span>✳</span><strong>ONLINE BOOKINGS ONLY</strong><span>✳</span><strong>NO OFFLINE BOOKINGS</strong><span>✳</span></span>)}</div></div>
  <button type="button" onClick={()=>setStopped(v=>!v)} disabled={paused} aria-label={paused?'Website animations are paused':stopped?'Resume booking notice':'Pause booking notice'} aria-pressed={stopped}>{paused||stopped?<Play size={15}/>:<Pause size={15}/>}</button>
 </aside>;
}
