import React from 'react';
import {event} from '../config/event';

export default function HousefullPage(){
 return <main className="housefull-page" aria-labelledby="housefull-title">
  <div className="housefull-frame" aria-hidden="true"/>
  <div className="housefull-content">
   <img className="housefull-logo" src="/kanagee-logo-transparent-256w.webp" width="128" height="139" alt="कणगी — KANAGEE" fetchPriority="high"/>
   <p className="housefull-kicker">MAHARASHTRA’S BIGGEST FOOD FESTIVAL</p>
   <div className="housefull-status"><span aria-hidden="true"/> ALL TICKETS BOOKED</div>
   <h1 id="housefull-title"><span>KANAGEE is</span><strong>HOUSEFULL</strong></h1>
   <p className="housefull-thanks" lang="mr">आपल्या उदंड प्रतिसादाबद्दल मनःपूर्वक धन्यवाद!</p>
   <p className="housefull-message">Every ticket is booked, and our hearts are full.<br/>We’re unable to accept any further bookings.</p>
   <section className="housefull-ticket-holder" aria-labelledby="ticket-holder-title">
    <h2 id="ticket-holder-title">Already booked your ticket?</h2>
    <p>If you have already booked your ticket, your booking remains valid. Please carry your ticket for entry.</p>
    {event.ticketLookupUrl?<a className="housefull-view-ticket" href={event.ticketLookupUrl}>View Your Ticket <span aria-hidden="true">↗</span></a>:<><button className="housefull-view-ticket" type="button" disabled>View Your Ticket</button><small>Ticket link will be available here soon.</small></>}
   </section>
   <div className="housefull-divider" aria-hidden="true"><span/>✳<span/></div>
   <p className="housefull-note">Thank you for making KANAGEE a celebration to remember.</p>
   <p className="housefull-details">{event.dates}<span aria-hidden="true"> · </span><span>{event.venue}, {event.city}</span></p>
  </div>
 </main>;
}
