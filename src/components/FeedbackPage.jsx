import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowUpRight,CheckCircle2,Send} from 'lucide-react';
import {feedbackDepartments,feedbackScale,feedbackVisitDates,validateFeedback} from '../../shared/feedback';

function Rating({name,value,onChange,allowNA=false}){
 return <div className={'feedback-rating'+(allowNA?' feedback-rating-department':'')}>
  {feedbackScale.map((label,i)=><label key={label} className={value===i+1?'selected':''}><input type="radio" name={name} value={i+1} checked={value===i+1} onChange={()=>onChange(i+1)}/><strong>{i+1}</strong><span>{label}</span></label>)}
  {allowNA&&<label className={value==null?'selected feedback-na':'feedback-na'}><input type="radio" name={name} value="na" checked={value==null} onChange={()=>onChange(null)}/><strong>—</strong><span>Not experienced</span></label>}
 </div>;
}
export default function FeedbackPage(){
 const [submissionId]=useState(()=>globalThis.crypto?.randomUUID()||'');
 const [visitDates,setVisitDates]=useState([]),[overall,setOverall]=useState(null);
 const [ratings,setRatings]=useState(()=>Object.fromEntries(feedbackDepartments.map(d=>[d.id,null])));
 const [departmentNotes,setDepartmentNotes]=useState({});
 const [name,setName]=useState(''),[mobile,setMobile]=useState(''),[contactConsent,setContactConsent]=useState(false),[consent,setConsent]=useState(false);
 const [highlights,setHighlights]=useState(''),[improvements,setImprovements]=useState(''),[recommendation,setRecommendation]=useState(''),[website,setWebsite]=useState('');
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');const notice=useRef(null);
 useEffect(()=>{if(error||done)notice.current?.focus()},[error,done]);
 async function submit(e){
  e.preventDefault();if(busy)return;setError('');
  const input={submissionId,visitDates,overall,ratings,departmentNotes,name,mobile,contactConsent,consent,highlights,improvements,recommendation,website};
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
   <section className="feedback-intro"><span className="eyebrow">THE FESTIVAL ENDS. THE CONVERSATION CONTINUES.</span><h1>How was your<br/><em>KANAGEE experience?</em></h1><p>Tell us what you loved and where we can do better. Rate the departments you experienced, and leave the rest as “Not experienced”.</p><span className="feedback-time">About 4 minutes · Name and phone are optional</span></section>
   <form className="feedback-form" onSubmit={submit} noValidate data-clarity-mask="true">
    {error&&<div className="feedback-error" role="alert" ref={notice} tabIndex={-1}>{error}</div>}
    <fieldset className="feedback-form-fields" disabled={busy}><legend className="sr-only">KANAGEE festival feedback</legend>
    <section className="feedback-section"><span className="eyebrow">01 / YOUR VISIT</span><h2>Start with your experience</h2>
     <fieldset className="feedback-question"><legend>Which days did you visit? <span>Choose all that apply.</span></legend><div className="feedback-days">{feedbackVisitDates.map(date=><label key={date} className={visitDates.includes(date)?'selected':''}><input type="checkbox" checked={visitDates.includes(date)} onChange={e=>setVisitDates(v=>e.target.checked?[...v,date]:v.filter(d=>d!==date))}/>{Number(date.slice(-2))} December</label>)}</div></fieldset>
     <fieldset className="feedback-question"><legend>How would you rate KANAGEE overall?</legend><Rating name="overall" value={overall} onChange={setOverall}/></fieldset>
    </section>
    {[...new Set(feedbackDepartments.map(d=>d.group))].map((group,index)=><section className="feedback-section" key={group}><span className="eyebrow">0{index+2} / DEPARTMENT FEEDBACK</span><h2>{group}</h2>{feedbackDepartments.filter(d=>d.group===group).map(d=><fieldset className="feedback-question feedback-department" key={d.id}><legend>{d.name}</legend><p>{d.description}</p><Rating name={d.id} value={ratings[d.id]} onChange={value=>setRatings(v=>({...v,[d.id]:value}))} allowNA/><details className="feedback-department-note"><summary>Add a comment <span>Optional</span></summary><label htmlFor={'note-'+d.id} className="sr-only">{d.name} comment</label><textarea id={'note-'+d.id} maxLength={300} rows={2} value={departmentNotes[d.id]||''} onChange={e=>setDepartmentNotes(v=>({...v,[d.id]:e.target.value}))} placeholder="What worked well, or what could be better?"/></details></fieldset>)}</section>)}
    <section className="feedback-section"><span className="eyebrow">05 / YOUR SUGGESTIONS</span><h2>Help us make the next one better</h2>
     <label className="feedback-text-label" htmlFor="feedback-highlights">What did you enjoy most? <span>Optional</span></label><textarea id="feedback-highlights" rows={3} maxLength={1200} value={highlights} onChange={e=>setHighlights(e.target.value)} placeholder="A favourite dish, a memorable moment, or a team member who helped…"/>
     <label className="feedback-text-label" htmlFor="feedback-improvements">What should we improve? <span>Optional</span></label><textarea id="feedback-improvements" rows={3} maxLength={1200} value={improvements} onChange={e=>setImprovements(e.target.value)} placeholder="Your suggestions for food, facilities, organisation, or anything else…"/>
     <fieldset className="feedback-question"><legend>Would you recommend KANAGEE to others? <span>Optional</span></legend><div className="feedback-recommend">{[['yes','Yes'],['maybe','Maybe'],['no','No']].map(([value,label])=><label key={value} className={recommendation===value?'selected':''}><input type="radio" name="recommendation" value={value} checked={recommendation===value} onChange={()=>setRecommendation(value)}/>{label}</label>)}</div></fieldset>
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
