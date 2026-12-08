import ExcelJS from 'exceljs';
import {feedbackDepartments,validateFeedback} from '../shared/feedback.js';

const ratingColumns=feedbackDepartments.map(d=>d.id);
const selectColumns='id,name,mobile,contact_consent,visit_dates,overall_rating,'+ratingColumns.join(',')+',department_notes,recommendation,highlights,improvements,created_at';
const json=value=>typeof value==='string'?JSON.parse(value):value;
function rowData(row){return {id:row.id,name:row.name,mobile:row.mobile,contactConsent:Boolean(row.contact_consent),visitDates:json(row.visit_dates),overall:Number(row.overall_rating)>0?Number(row.overall_rating):null,ratings:Object.fromEntries(ratingColumns.map(id=>[id,row[id]==null?null:Number(row[id])])),departmentNotes:json(row.department_notes),recommendation:row.recommendation,highlights:row.highlights,improvements:row.improvements,createdAt:row.created_at}}
export function createFeedbackService({pool}){
 let initialization;
 async function ready(){
  if(!pool)throw Error('Database is not configured.');
  if(!initialization)initialization=pool.execute('CREATE TABLE IF NOT EXISTS kanagee_feedback_2026 (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, submission_id CHAR(36) NOT NULL UNIQUE, name VARCHAR(100) NULL, mobile VARCHAR(16) NULL, contact_consent TINYINT NOT NULL DEFAULT 0, visit_dates VARCHAR(80) NOT NULL, overall_rating TINYINT UNSIGNED NOT NULL, '+ratingColumns.map(id=>id+' TINYINT UNSIGNED NULL').join(',')+', department_notes TEXT NOT NULL, recommendation VARCHAR(5) NULL, highlights TEXT NOT NULL, improvements TEXT NOT NULL, consent_at DATETIME NOT NULL, created_at DATETIME NOT NULL, INDEX feedback_created (created_at,id)) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci').catch(e=>{initialization=null;throw e});
  await initialization;
 }
 return {
  async submit(input){
   const validation=validateFeedback(input);if(!validation.ok)return validation;
   await ready();const data=validation.value;
   // Zero marks a written-only response in the existing non-null legacy score column.
   const values=[data.submissionId,data.name,data.mobile,Number(data.contactConsent),JSON.stringify(data.visitDates),data.overall??0,...ratingColumns.map(id=>data.ratings[id]),JSON.stringify(data.departmentNotes),data.recommendation,data.highlights,data.improvements];
   await pool.execute('INSERT INTO kanagee_feedback_2026 (submission_id,name,mobile,contact_consent,visit_dates,overall_rating,'+ratingColumns.join(',')+',department_notes,recommendation,highlights,improvements,consent_at,created_at) VALUES ('+values.map(()=>'?').join(',')+',UTC_TIMESTAMP(),UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE submission_id = submission_id',values);
   return {ok:true};
  },
  async list(page){
   await ready();
   const [summaryRows]=await pool.execute('SELECT COUNT(*) AS total,AVG(NULLIF(overall_rating,0)) AS overall_average,'+ratingColumns.map(id=>'AVG('+id+') AS '+id+'_average,COUNT('+id+') AS '+id+'_count').join(',')+' FROM kanagee_feedback_2026');
   const [rows]=await pool.execute('SELECT '+selectColumns+' FROM kanagee_feedback_2026 ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET '+((page-1)*20));
   const summary=summaryRows[0];
   return {ok:true,total:Number(summary.total),page,pageSize:20,summary:{overallAverage:summary.overall_average==null?null:Number(summary.overall_average),departments:feedbackDepartments.map(d=>({id:d.id,name:d.name,average:summary[d.id+'_average']==null?null:Number(summary[d.id+'_average']),responses:Number(summary[d.id+'_count'])}))},rows:rows.map(rowData)};
  },
  async export(stream){
   await ready();
   // Read before starting a download so a failed query can return a useful error.
   const batch=async cursor=>(await pool.execute('SELECT '+selectColumns+' FROM kanagee_feedback_2026'+(cursor?' WHERE id < ?':'')+' ORDER BY id DESC LIMIT 500',cursor?[cursor]:[]))[0];
   let rows=await batch();
   const workbook=new ExcelJS.stream.xlsx.WorkbookWriter({stream,useStyles:true,useSharedStrings:false});workbook.creator='KANAGEE';
   const sheet=workbook.addWorksheet('Festival feedback',{views:[{state:'frozen',ySplit:1}]});
   const headers=['Submitted (IST)','Name','Mobile','Follow-up permission','Visited dates','Suggested changes','What they enjoyed',...feedbackDepartments.map(d=>d.name+' response'),'Earlier overall rating',...feedbackDepartments.map(d=>d.name+' earlier rating'),'Earlier recommendation'];
   sheet.columns=headers.map((header,i)=>({header,width:i===1?22:i===2?20:i>=16?38:26}));
   sheet.getRow(1).height=32;sheet.getRow(1).eachCell(cell=>{cell.font={bold:true,color:{argb:'FFFFFFFF'}};cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF94271F'}}});sheet.getRow(1).commit();
   let count=0;
   while(rows.length){for(const raw of rows){const row=rowData(raw);if(++count>1048575)throw Error('Excel row limit reached');const date=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(row.createdAt));
     const record=sheet.addRow([date,row.name||'',row.mobile||'',row.contactConsent?'Yes':'No',row.visitDates.join(', '),row.improvements,row.highlights,...ratingColumns.map(id=>row.departmentNotes[id]||''),row.overall??'',...ratingColumns.map(id=>row.ratings[id]??''),row.recommendation||'']);record.getCell(3).numFmt='@';record.commit();}
    if(rows.length<500)break;rows=await batch(rows[rows.length-1].id);
   }
   sheet.commit();await workbook.commit();
  },
 };
}
