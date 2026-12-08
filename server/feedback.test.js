import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {createApp} from './app.js';
import {feedbackDepartments,validateFeedback} from '../shared/feedback.js';

const origin='https://kanagee.test';
const admin={username:'admin',password:'test-feedback-password-long',secret:'test-feedback-session-secret-over-32-characters'};
const input=overrides=>({submissionId:'c9b6125a-2849-4af9-870b-7131ef565745',visitDates:['2026-12-06'],overall:4,ratings:{food_quality:5,stall_service:3},departmentNotes:{food_quality:'Loved the flavours.'},name:'',mobile:'',contactConsent:false,consent:true,highlights:'Regional food',improvements:'More seating',recommendation:'yes',...overrides});
function memoryDatabase(){const rows=[];const calls=[];return {rows,calls,execute:async(sql,values=[])=>{
 calls.push({sql,values});if(sql.startsWith('CREATE TABLE'))return [[]];
 if(sql.startsWith('INSERT INTO kanagee_feedback_2026')){
  assert.match(sql,/ON DUPLICATE KEY UPDATE/);if(rows.some(r=>r.submission_id===values[0]))return [{affectedRows:0}];
  const fields=['submission_id','name','mobile','contact_consent','visit_dates','overall_rating',...feedbackDepartments.map(d=>d.id),'department_notes','recommendation','highlights','improvements'];
  rows.push({...Object.fromEntries(fields.map((key,i)=>[key,values[i]])),id:rows.length+1,created_at:'2026-12-08T08:00:00Z'});return [{affectedRows:1}];
 }
 if(sql.startsWith('SELECT COUNT(*) AS total,AVG')){const data={total:rows.length,overall_average:rows.filter(r=>r.overall_rating>0).length?rows.filter(r=>r.overall_rating>0).reduce((n,r)=>n+r.overall_rating,0)/rows.filter(r=>r.overall_rating>0).length:null};for(const d of feedbackDepartments){const rated=rows.filter(r=>r[d.id]!=null);data[d.id+'_count']=rated.length;data[d.id+'_average']=rated.length?rated.reduce((n,r)=>n+r[d.id],0)/rated.length:null}return [[data]]}
 if(sql.startsWith('SELECT id,name,mobile')){const filtered=rows.filter(r=>!sql.includes('WHERE id < ?')||r.id<values[0]).slice().reverse();if(sql.includes('LIMIT 500'))return [filtered.slice(0,500)];const offset=Number(sql.match(/OFFSET (\d+)/)?.[1]||0);return [filtered.slice(offset,offset+20)]}
 throw Error('Unexpected query');
 }};}
async function run(options,callback){const app=createApp({origin,admin,staticDirectory:process.cwd()+'/dist/client',...options});const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));try{await callback('http://127.0.0.1:'+server.address().port)}finally{await new Promise(r=>server.close(r))}}
const submit=(base,body,requestOrigin=origin)=>fetch(base+'/api/feedback',{method:'POST',headers:{Origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify(body)});
async function login(base){const response=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({username:admin.username,password:admin.password})});assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0]}

test('feedback supports anonymous responses and excludes phone without follow-up permission',()=>{
 const anonymous=validateFeedback(input({name:'',mobile:'9876543210'}));assert.equal(anonymous.ok,true);assert.equal(anonymous.value.mobile,null);assert.equal(anonymous.value.ratings.restrooms_cleanliness,null);
 const followup=validateFeedback(input({name:'  अभिप्राय  ',mobile:'98765 43210',contactConsent:true}));assert.equal(followup.value.mobile,'+919876543210');assert.equal(followup.value.name,'अभिप्राय');
 for(const invalid of [{overall:6},{consent:false},{visitDates:[]},{visitDates:['2026-12-09']},{ratings:{food_quality:0}},{ratings:{unknown:5}},{departmentNotes:{food_quality:'x'.repeat(301)}},{contactConsent:true,mobile:''},{submissionId:'unsafe'},{website:'spam'}])assert.equal(validateFeedback(input(invalid)).ok,false,JSON.stringify(invalid));
});

test('invalid and cross-origin submissions never reach the database; admin responses stay private',async()=>{
 const pool={execute:()=>assert.fail('No database access expected')};
 await run({pool},async base=>{
  assert.equal((await submit(base,input(),'https://other.test')).status,403);
  assert.equal((await submit(base,input({overall:9}))).status,422);
  assert.equal((await fetch(base+'/api/admin/feedback')).status,401);
  assert.equal((await fetch(base+'/api/admin/feedback/export')).status,401);
 });
});

test('feedback saves parameterized ratings and retry keys prevent duplicate responses',async()=>{
 const pool=memoryDatabase();
 await run({pool},async base=>{
  const response=await submit(base,input({name:"A visitor's name",mobile:'9876543210',contactConsent:true}));assert.equal(response.status,201);assert.equal((await response.json()).ok,true);
  assert.equal((await submit(base,input())).status,201);assert.equal(pool.rows.length,1);
  const insert=pool.calls.find(c=>c.sql.startsWith('INSERT'));assert.ok(!insert.sql.includes("visitor's"));assert.ok(insert.values.includes('+919876543210'));
  const Cookie=await login(base);const result=await fetch(base+'/api/admin/feedback',{headers:{Cookie}});assert.equal(result.status,200);const data=await result.json();assert.equal(data.total,1);assert.equal(data.summary.overallAverage,4);assert.equal(data.rows[0].ratings.food_quality,5);assert.equal(data.summary.departments.find(d=>d.id==='restrooms_cleanliness').average,null);assert.equal(data.rows[0].departmentNotes.food_quality,'Loved the flavours.');
 });
});

test('failed database writes do not confirm feedback',async()=>{
 await run({pool:{execute:async()=>{throw Error('Unavailable')}}},async base=>{const response=await submit(base,input());assert.equal(response.status,503);assert.equal((await response.json()).ok,false)});
});

test('Excel feedback export contains ratings, comments, text phone numbers and safe visitor strings',async()=>{
 const pool=memoryDatabase();
 await run({pool},async base=>{
  await submit(base,input({name:'=HYPERLINK("https://example.com")',mobile:'9876543210',contactConsent:true}));const Cookie=await login(base);
  const response=await fetch(base+'/api/admin/feedback/export',{headers:{Cookie}});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/spreadsheetml/);
  const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(Buffer.from(await response.arrayBuffer()));const sheet=workbook.worksheets[0];assert.equal(sheet.getCell('C2').value,'+919876543210');assert.equal(sheet.getCell('C2').numFmt,'@');assert.equal(sheet.getCell('B2').type,ExcelJS.ValueType.String);assert.equal(sheet.getCell('F2').value,'More seating');assert.ok(sheet.getRow(2).values.includes('Loved the flavours.'));assert.ok(sheet.getRow(2).values.includes(5));
 });
});

 test('written responses require suggestions and preserve department comments without scores',async()=>{
 const written=input({overall:undefined,ratings:undefined,recommendation:undefined,improvements:'More seating and clearer queue signs.'});
 assert.equal(validateFeedback(written).ok,true);
 for(const improvements of ['', 'short'])assert.equal(validateFeedback({...written,improvements}).ok,false);
 const pool=memoryDatabase();await run({pool},async base=>{assert.equal((await submit(base,written)).status,201);assert.equal(pool.rows[0].overall_rating,0);const Cookie=await login(base);const result=await (await fetch(base+'/api/admin/feedback',{headers:{Cookie}})).json();assert.equal(result.rows[0].overall,null);assert.equal(result.summary.overallAverage,null);assert.equal(result.rows[0].departmentNotes.food_quality,'Loved the flavours.');assert.equal(result.rows[0].improvements,written.improvements);});
 });
