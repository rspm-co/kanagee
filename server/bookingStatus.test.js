import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from './app.js';
import {createBookingStatusStore} from './bookingStatus.js';

const origin='https://kanagee.test';
const admin={username:'admin',password:'a-long-private-test-password',secret:'a-test-session-secret-over-32-characters'};
function database(){let value=null;return {execute:async(sql,values)=>{
 if(sql.startsWith('CREATE TABLE'))return [[]];
 if(sql.startsWith('INSERT INTO kanagee_site_settings')){value=values[1];return [{affectedRows:1}]}
 if(sql.startsWith('SELECT setting_value'))return [value===null?[]:[{setting_value:value,updated_at:'2026-12-06T10:00:00Z'}]];
 throw Error('Unexpected query');
}}}
async function withServer(options,run){
 const app=createApp({origin,admin,staticDirectory:process.cwd()+'/dist/client',...options});
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 try{await run('http://127.0.0.1:'+server.address().port)}finally{await new Promise(r=>server.close(r))}
}
async function signIn(base){const r=await fetch(base+'/api/admin/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({username:admin.username,password:admin.password})});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]}

test('Housefull setting persists across store instances and repeated reads',async()=>{
 const pool=database();const first=createBookingStatusStore({pool});assert.equal(await first.get(),null);
 await first.set(true);assert.equal((await first.get()).housefull,true);
 const restarted=createBookingStatusStore({pool});assert.equal((await restarted.get()).housefull,true);
 await restarted.set(false);assert.equal((await first.get({fresh:true})).housefull,false);
});

test('only authenticated same-origin boolean updates can change Housefull mode',async()=>{
 let writes=0;const store={get:async()=>({housefull:true}),set:async value=>{writes++;return {housefull:value}}};
 await withServer({bookingStatusStore:store},async base=>{
  const url=base+'/api/admin/booking-status';
  assert.equal((await fetch(url)).status,401);
  assert.equal((await fetch(url,{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:'{"housefull":false}'})).status,401);
  const Cookie=await signIn(base);
  assert.equal((await fetch(url,{headers:{Cookie}})).status,200);
  assert.equal((await fetch(url,{method:'PUT',headers:{Cookie,Origin:'https://other.test','Content-Type':'application/json'},body:'{"housefull":false}'})).status,403);
  assert.equal((await fetch(url,{method:'PUT',headers:{Cookie,Origin:origin,'Content-Type':'application/json'},body:'{"housefull":"false"}'})).status,422);
  assert.equal(writes,0);
  const r=await fetch(url,{method:'PUT',headers:{Cookie,Origin:origin,'Content-Type':'application/json'},body:'{"housefull":false}'});
  assert.equal(r.status,200);assert.equal((await r.json()).housefull,false);assert.equal(writes,1);assert.match(r.headers.get('cache-control'),/no-store/);
 });
});

test('saved mode is injected before JavaScript and post-event feedback stays available after restart',async()=>{
 const pool=database();
 await withServer({pool,defaultHousefull:true},async base=>{
  const closed=await fetch(base+'/');const html=await closed.text();
  assert.ok(html.includes('post-event-page'));assert.ok(html.includes('Share your experience'));assert.doesNotMatch(html,/Bookings for tomorrow|5th December/);
  assert.match(html,/__KANAGEE_BOOKING_STATUS__=\{"housefull":true\}/);assert.match(closed.headers.get('cache-control'),/no-store/);
  const Cookie=await signIn(base);await fetch(base+'/api/admin/booking-status',{method:'PUT',headers:{Cookie,Origin:origin,'Content-Type':'application/json'},body:'{"housefull":false}'});
  const open=await(await fetch(base+'/festival/')).text();assert.doesNotMatch(open,/id="housefull-title"/);assert.ok(!open.includes('href="https://booking.kanagee.com/e/kanagee"'));
  assert.match(open,/__KANAGEE_BOOKING_STATUS__=\{"housefull":false\}/);
 });
 await withServer({pool,defaultHousefull:true},async base=>{assert.equal((await(await fetch(base+'/api/booking-status')).json()).housefull,false);assert.doesNotMatch(await(await fetch(base+'/')).text(),/id="housefull-title"/)});
});

test('database failures never report an unsaved toggle as successful',async()=>{
 const failed={get:async()=>{throw Error('offline')},set:async()=>{throw Error('offline')}};
 await withServer({bookingStatusStore:failed,defaultHousefull:true},async base=>{
  assert.equal((await(await fetch(base+'/api/booking-status')).json()).housefull,true);
  const Cookie=await signIn(base);const r=await fetch(base+'/api/admin/booking-status',{method:'PUT',headers:{Cookie,Origin:origin,'Content-Type':'application/json'},body:'{"housefull":false}'});
  assert.equal(r.status,503);assert.equal((await r.json()).ok,false);
  assert.ok((await(await fetch(base+'/')).text()).includes('post-event-page'));
 });
});
