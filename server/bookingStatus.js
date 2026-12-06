// One persistent setting shared by all app workers and preserved across deploys.
export function createBookingStatusStore({pool,cacheMs=5000}){
 let initialized=false,cache=null,expires=0,readFailure=null,queue=Promise.resolve();
 const serial=operation=>{const pending=queue.then(operation,operation);queue=pending.catch(()=>{});return pending};
 async function ready(){
  if(!pool)throw new Error('Database is not configured.');
  if(!initialized){
   await pool.execute('CREATE TABLE IF NOT EXISTS kanagee_site_settings (setting_key VARCHAR(64) PRIMARY KEY, setting_value VARCHAR(16) NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)');
   initialized=true;
  }
 }
 return {
  get({fresh=false}={}){return serial(async()=>{
   if(!fresh&&Date.now()<expires){if(readFailure)throw readFailure;return cache}
   try{
    await ready();
    const [rows]=await pool.execute('SELECT setting_value,updated_at FROM kanagee_site_settings WHERE setting_key = ?',['housefull']);
    const row=rows[0];
    if(row&&!['true','false'].includes(row.setting_value))throw new Error('Invalid stored booking status.');
    cache=row?{housefull:row.setting_value==='true',updatedAt:row.updated_at}:null;readFailure=null;
    expires=Date.now()+cacheMs;return cache;
   }catch(error){readFailure=error;expires=Date.now()+cacheMs;throw error}
  })},
  set(housefull){return serial(async()=>{
   if(typeof housefull!=='boolean')throw new Error('Housefull must be a boolean.');
   await ready();
   await pool.execute('INSERT INTO kanagee_site_settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = CURRENT_TIMESTAMP',['housefull',String(housefull)]);
   cache={housefull,updatedAt:new Date().toISOString()};readFailure=null;expires=Date.now()+cacheMs;return cache;
  })},
 };
}
