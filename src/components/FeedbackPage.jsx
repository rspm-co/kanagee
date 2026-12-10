import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowUpRight,CheckCircle2,Send} from 'lucide-react';
import {feedbackDepartments,feedbackVisitDates,validateFeedback} from '../../shared/feedback';

export default function FeedbackPage(){
 const [submissionId]=useState(()=>globalThis.crypto?.randomUUID()||'');
 const [visitDates,setVisitDates]=useState([]);
 const [departmentNotes,setDepartmentNotes]=useState({});
 const [name,setName]=useState(''),[mobile,setMobile]=useState(''),[contactConsent,setContactConsent]=useState(false),[consent,setConsent]=useState(false);
 const [highlights,setHighlights]=useState(''),[improvements,setImprovements]=useState(''),[website,setWebsite]=useState('');
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');const notice=useRef(null);
 useEffect(()=>{if(error||done)notice.current?.focus()},[error,done]);
 async function submit(e){
  e.preventDefault();if(busy)return;setError('');
  const input={submissionId,visitDates,departmentNotes,name,mobile,contactConsent,consent,highlights,improvements,website};
  const result=validateFeedback(input);if(!result.ok){setError(result.message);return}
  setBusy(true);
  try{
   const response=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(result.value)});
   let data;try{data=await response.json()}catch{throw Error('The feedback service is temporarily unavailable. Please try again.')}
   if(!response.ok||data.ok!==true)throw Error(data.message||'Your feedback was not saved. Please try again.');
   setDone(true);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <div className="feedback-page"><header className="feedback-header"><a href="/" aria-label="KANAGEE home"><img src="/kanagee-logo-transparent-128w.webp" width="55" height="60" alt="कणगी — KANAGEE"/><span>KANAGEE<small>FOOD, PEOPLE & MEMORIES</small></span></a><span>2026 · Your voice matters</span></header>
 <main className="feedback-main">
  {done?<section className="feedback-success" ref={notice} tabIndex={-1}><CheckCircle2 size={46} aria-hidden="true"/><span className="eyebrow">FEEDBACK RECEIVED</span><h1>Thank you for sharing.</h1><p>Your feedback has been saved. It helps us understand what worked and how we can make the next KANAGEE experience better.</p><p lang="mr">तुमच्या अभिप्रायाबद्दल मनःपूर्वक धन्यवाद!</p><a className="button" href="/">Back to KANAGEE <ArrowUpRight size={17}/></a></section>:<>
   <section className="feedback-intro"><span className="eyebrow">THE FESTIVAL ENDS. THE CONVERSATION CONTINUES.</span><h1>How was your<br/><em>KANAGEE experience?</em></h1><p>Tell us in your own words what should change at KANAGEE. Share your suggestions for each department, and skip any section you did not experience.</p><span className="feedback-time">About 4 minutes · Name and phone are optional</span></section>
   <form className="feedback-form" onSubmit={submit} noValidate data-clarity-mask="true">
    {error&&<div className="feedback-error" role="alert" ref={notice} tabIndex={-1}>{error}</div>}
    <fieldset className="feedback-form-fields" disabled={busy}><legend className="sr-only">KANAGEE festival feedback</legend>
    <section className="feedback-section"><span className="eyebrow">01 / YOUR VISIT</span><h2>Your visit and suggestions</h2>
     <fieldset className="feedback-question"><legend>Which days did you visit? <span>Choose all that apply.</span></legend><div className="feedback-days">{feedbackVisitDates.map(date=><label key={date} className={visitDates.includes(date)?'selected':''}><input type="checkbox" checked={visitDates.includes(date)} onChange={e=>setVisitDates(v=>e.target.checked?[...v,date]:v.filter(d=>d!==date))}/>{Number(date.slice(-2))} December</label>)}</div></fieldset>
     <label className="feedback-text-label" htmlFor="feedback-improvements">What changes would you like to see at KANAGEE? <span>Required</span></label><textarea id="feedback-improvements" rows={3} maxLength={1200} value={improvements} onChange={e=>setImprovements(e.target.value)} placeholder="Tell us what should change, why it matters, and what you suggest for the next KANAGEE."/><p className="feedback-answer-hint">Please write at least 10 characters. You can also tell us what you think we should keep doing.</p>
    </section>
    {[...new Set(feedbackDepartments.map(d=>d.group))].map((group,index)=><section className="feedback-section feedback-department-group" key={group}><span className="eyebrow">0{index+2} / DEPARTMENT FEEDBACK</span><h2>{group}</h2><p className="feedback-group-hint">Optional · Answer only the departments you experienced.</p><div className="feedback-department-grid">{feedbackDepartments.filter(d=>d.group===group).map(d=><fieldset className="feedback-question feedback-department" key={d.id}><legend>{d.name}</legend><p>{d.question}</p><label htmlFor={'note-'+d.id} className="sr-only">{d.name} response</label><textarea id={'note-'+d.id} maxLength={300} rows={2} value={departmentNotes[d.id]||''} onChange={e=>setDepartmentNotes(v=>({...v,[d.id]:e.target.value}))} placeholder="Share your experience and the changes you would suggest…"/></fieldset>)}</div></section>)}
    <section className="feedback-section"><span className="eyebrow">05 / YOUR SUGGESTIONS</span><h2>Help us make the next one better</h2>
     <label className="feedback-text-label" htmlFor="feedback-highlights">What did you enjoy most? <span>Optional</span></label><textarea id="feedback-highlights" rows={2} maxLength={1200} value={highlights} onChange={e=>setHighlights(e.target.value)} placeholder="A favourite dish, a memorable moment, or a team member who helped…"/>
    </section>
    <section className="feedback-section"><span className="eyebrow">06 / BEFORE YOU SEND</span><h2>A little about you</h2><label className="feedback-text-label" htmlFor="feedback-name">Your name <span>Optional</span></label><input id="feedback-name" autoComplete="name" maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="You can also leave this blank"/>
     <label className="feedback-consent"><input type="checkbox" checked={contactConsent} onChange={e=>setContactConsent(e.target.checked)}/><span>The KANAGEE team may contact me about this feedback. <small>Optional. Your number will be saved only with this permission.</small></span></label>
     {contactConsent&&<><label className="feedback-text-label" htmlFor="feedback-mobile">Mobile number</label><input id="feedback-mobile" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={mobile} onChange={e=>setMobile(e.target.value)} placeholder="10-digit Indian mobile number"/></>}
     <div className="feedback-trap" aria-hidden="true"><label htmlFor="feedback-website">Website</label><input id="feedback-website" tabIndex={-1} value={website} onChange={e=>setWebsite(e.target.value)} autoComplete="off"/></div>
     <label className="feedback-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I agree to share my feedback with the KANAGEE team to help improve future events. <a href="/privacy/" target="_blank" rel="noopener noreferrer">Privacy information</a></span></label>
     <button className="button feedback-submit" type="submit" disabled={busy}>{busy?'Saving your feedback…':'Send feedback'}<Send size={17}/></button><p className="feedback-private-note">Your answers are shared with the KANAGEE team, not published on the website.</p>
    </section></fieldset>
   </form>
  </>}
  <a href="/" className="feedback-back"><ArrowLeft size={15}/> Back to KANAGEE</a>
 </main><footer className="feedback-footer"><p>KANAGEE · A celebration of Maharashtra’s flavours.</p><nav aria-label="Information"><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="tel:18002103696">1800 210 3696</a></nav></footer></div>;
}
