import React,{useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,Download,RefreshCw} from 'lucide-react';
import {feedbackDepartments} from '../../shared/feedback';
const date=value=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(value));
const score=value=>value==null?'—':Number(value).toFixed(1);
export default function AdminFeedback({request,onSessionExpired}){
 const [page,setPage]=useState(1),[refresh,setRefresh]=useState(0),[loading,setLoading]=useState(true),[exporting,setExporting]=useState(false),[error,setError]=useState('');
 const [data,setData]=useState({total:0,pageSize:20,rows:[],summary:{overallAverage:null,departments:[]}});
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');request('/feedback?page='+page,{signal:controller.signal}).then(setData).catch(e=>{if(!controller.signal.aborted){setError(e.message);if(e.status===401)onSessionExpired()}}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[page,refresh,request]);
 async function download(){setExporting(true);setError('');try{
  const response=await fetch('/api/admin/feedback/export',{credentials:'same-origin'});
  if(!response.ok){if(response.status===401)onSessionExpired();let message='Unable to download feedback.';try{message=(await response.json()).message||message}catch{}throw Error(message)}
  if(!response.headers.get('content-type')?.includes('spreadsheetml'))throw Error('The server did not return an Excel report. Please try again.');
  const url=URL.createObjectURL(await response.blob());const link=document.createElement('a');link.href=url;link.download='kanagee-festival-feedback.xlsx';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }catch(e){setError(e.message)}finally{setExporting(false)}}
 return <section className="admin-feedback-panel"><div className="admin-heading"><div><span className="eyebrow">LISTEN TO YOUR FESTIVAL COMMUNITY</span><h1>Festival feedback</h1><p>Department ratings, visitor experiences, and suggestions.</p></div><div className="admin-report-actions"><button className="admin-secondary" type="button" disabled={loading} onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={15}/>Refresh</button><button className="button" type="button" disabled={exporting||loading} onClick={download}><Download size={16}/>{exporting?'Preparing Excel…':'Download feedback Excel'}</button></div></div>
  <div className="admin-feedback-totals"><div><span>Total responses</span><strong>{loading?'—':data.total}</strong></div><div><span>Overall experience</span><strong>{loading?'—':score(data.summary.overallAverage)}<small> / 5</small></strong></div><a href="/feedback/" target="_blank" rel="noopener noreferrer">Open public feedback form ↗</a></div>
  {error&&<p className="admin-error" role="alert">{error}</p>}
  <div className="admin-feedback-departments" aria-label="Department rating averages">{data.summary.departments.map(d=><div key={d.id}><span>{d.name}</span><strong>{score(d.average)}<small> / 5</small></strong><small>{d.responses} {d.responses===1?'rating':'ratings'}</small></div>)}</div>
  <div className="admin-feedback-responses" aria-busy={loading}>{loading?<p role="status">Loading feedback…</p>:!data.rows.length?<p className="admin-empty">{error?'Feedback could not be loaded.':'No feedback yet. Share the public form with your visitors.'}</p>:data.rows.map(row=><article className="admin-feedback-response" key={row.id}><div className="admin-feedback-response-heading"><div><h2>{row.name||'Anonymous visitor'}</h2><p>{date(row.createdAt)} · Visited: {row.visitDates.map(d=>Number(d.slice(-2))+' Dec').join(', ')}</p>{row.mobile&&row.contactConsent&&<p><a href={'tel:'+row.mobile}>{row.mobile}</a> · Follow-up permitted</p>}</div><strong>{row.overall} / 5 <small>Overall</small></strong></div>
   <details><summary>Department ratings and comments</summary><dl>{feedbackDepartments.map(d=><div key={d.id}><dt>{d.name}</dt><dd>{row.ratings[d.id]==null?'Not experienced':row.ratings[d.id]+' / 5'}{row.departmentNotes[d.id]&&<p>{row.departmentNotes[d.id]}</p>}</dd></div>)}</dl></details>
   {row.highlights&&<div className="admin-feedback-comment"><h3>What they enjoyed</h3><p>{row.highlights}</p></div>}{row.improvements&&<div className="admin-feedback-comment"><h3>What to improve</h3><p>{row.improvements}</p></div>}{row.recommendation&&<p className="admin-feedback-recommend">Would recommend: <strong>{row.recommendation}</strong></p>}
  </article>)}</div>
  <div className="admin-pagination"><span>Page {page} of {Math.max(1,Math.ceil(data.total/data.pageSize))}</span><div><button className="admin-secondary" disabled={loading||page<=1} onClick={()=>setPage(p=>p-1)}><ArrowLeft size={15}/>Previous</button><button className="admin-secondary" disabled={loading||page*data.pageSize>=data.total} onClick={()=>setPage(p=>p+1)}>Next<ArrowRight size={15}/></button></div></div><p className="admin-note">Averages exclude “Not experienced”. Excel includes all responses, ratings, and department comments.</p>
 </section>;
}
