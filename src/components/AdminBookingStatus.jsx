import React,{useEffect,useState} from 'react';

export default function AdminBookingStatus({request,onSessionExpired}){
 const [housefull,setHousefull]=useState(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{
  const controller=new AbortController();
  request('/booking-status',{signal:controller.signal}).then(data=>setHousefull(data.housefull)).catch(e=>{if(!controller.signal.aborted){setError(e.message);if(e.status===401)onSessionExpired()}});
  return()=>controller.abort();
 },[request]);
 async function toggle(){
  setBusy(true);setError('');setMessage('');
  try{
   const result=await request('/booking-status',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({housefull:!housefull})});
   setHousefull(result.housefull);
   setMessage(result.housefull?'Housefull page is now active.':'The regular website and booking buttons are now active.');
  }catch(e){setError(e.message);if(e.status===401)onSessionExpired()}
  finally{setBusy(false)}
 }
 return <section className="admin-booking-control" aria-labelledby="admin-booking-title" aria-busy={busy}>
  <div><span className="eyebrow">PUBLIC WEBSITE</span><h2 id="admin-booking-title">Housefull mode</h2><p>{housefull===null?'Loading the current website status…':housefull?'The Housefull page is shown. Existing visitors can view their tickets.':'The regular website is shown with ticket booking enabled.'}</p><small>Changes are saved and appear when visitors load or refresh the website.</small></div>
  <div className="admin-booking-actions"><button type="button" className="admin-housefull-switch" role="switch" aria-checked={housefull===true} aria-label="Housefull mode" disabled={housefull===null||busy} onClick={toggle}><span aria-hidden="true" className="admin-switch-track"><span/></span>{busy?'Saving…':housefull===null?'Loading…':housefull?'On · Housefull':'Off · Bookings open'}</button><a href="/" target="_blank" rel="noopener noreferrer">Preview website ↗</a></div>
  {error&&<p className="admin-error" role="alert">{error}</p>}{message&&<p className="admin-booking-success" role="status">{message}</p>}
 </section>;
}
