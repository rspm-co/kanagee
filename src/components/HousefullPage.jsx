import React from 'react';
import {event} from '../config/event';

export default function HousefullPage(){
 return <main className="housefull-page" aria-labelledby="housefull-title">
  <div className="housefull-frame" aria-hidden="true"/>
  <div className="housefull-content">
   <img className="housefull-logo" src="/kanagee-logo-transparent-256w.webp" width="128" height="139" alt="कणगी — KANAGEE" fetchPriority="high"/>
   <p className="housefull-kicker">MAHARASHTRA’S BIGGEST FOOD FESTIVAL</p>
   <div className="housefull-status"><span aria-hidden="true"/> TODAY’S BOOKINGS ARE FULL</div>
   <h1 id="housefull-title"><span>KANAGEE is</span><strong>HOUSEFULL</strong></h1>
   <p className="housefull-thanks" lang="mr">आपल्या उदंड प्रतिसादाबद्दल मनःपूर्वक धन्यवाद!</p>
   <p className="housefull-message">All tickets for today, 5th December 2026, are booked.<br/>Thank you for the overwhelming response!</p>
   <section className="housefull-reopening" aria-labelledby="reopening-title">
    <span className="housefull-reopening-label">YOUR NEXT CHANCE TO JOIN US</span>
    <h2 id="reopening-title">Bookings for tomorrow</h2>
    <strong>6th December 2026</strong>
    <p>Open after <time dateTime="2026-12-06T00:00:00+05:30">12:00 AM (midnight)</time> · IST</p>
   </section>
   <section className="housefull-ticket-holder" aria-labelledby="ticket-holder-title">
    <h2 id="ticket-holder-title">Already booked your ticket?</h2>
    <p>Your confirmed booking remains valid for the date on your ticket. View your ticket below and carry it for entry.</p>
    {event.ticketLookupUrl?<a className="housefull-view-ticket" href={event.ticketLookupUrl}>View Your Ticket <span aria-hidden="true">↗</span></a>:<><button className="housefull-view-ticket" type="button" disabled>View Your Ticket</button><small>Ticket link will be available here soon.</small></>}
   </section>
   <div className="housefull-divider" aria-hidden="true"><span/>✳<span/></div>
   <p className="housefull-note">Thank you for making KANAGEE a celebration to remember.</p>
   <p className="housefull-details">{event.dates}<span aria-hidden="true"> · </span><span>{event.venue}, {event.city}</span></p>
  </div>
 </main>;
}
