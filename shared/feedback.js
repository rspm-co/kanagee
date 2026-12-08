export const feedbackDepartments=[
 {id:'food_quality',name:'Food taste & quality',description:'Taste, freshness, and the quality of the food you tried.',group:'Food & stalls'},
 {id:'food_variety',name:'Regional food variety',description:'The range of dishes and regional flavours on offer.',group:'Food & stalls'},
 {id:'food_hygiene',name:'Food hygiene',description:'Food handling and hygiene at the stalls you visited.',group:'Food & stalls'},
 {id:'stall_service',name:'Stall service',description:'Courtesy, order accuracy, and service at food stalls.',group:'Food & stalls'},
 {id:'ticketing_entry',name:'Ticketing & entry',description:'Online booking, ticket checks, and entering the venue.',group:'Venue & management'},
 {id:'crowd_management',name:'Crowd & queue management',description:'Moving around the venue and waiting in queues.',group:'Venue & management'},
 {id:'seating_water',name:'Seating & drinking water',description:'Availability and convenience of seating and drinking water.',group:'Venue & management'},
 {id:'restrooms_cleanliness',name:'Cleanliness & washrooms',description:'Cleanliness of common areas, bins, and washrooms.',group:'Venue & management'},
 {id:'parking_navigation',name:'Parking & directions',description:'Reaching the venue, parking, and finding your way around.',group:'Venue & management'},
 {id:'entertainment',name:'Events & entertainment',description:'The performances, talks, and activities you experienced.',group:'Events & overall experience'},
];
for(const department of feedbackDepartments)department.question=({"food_quality":"What should we change about the taste, freshness, or quality of the food?","food_variety":"Which regional dishes would you like us to add, keep, or change?","food_hygiene":"What did you notice about food hygiene, and what should we improve?","stall_service":"How could stall staff, order handling, or service be improved?","ticketing_entry":"What should change in online booking, ticket checks, or the entry process?","crowd_management":"How should we improve queues and movement around the venue?","seating_water":"What changes are needed in seating and drinking-water facilities?","restrooms_cleanliness":"What should we improve about cleanliness, bins, and washrooms?","parking_navigation":"How could we improve parking, venue access, or directions?","entertainment":"Which events or activities should we keep, improve, or add next time?"})[department.id];
export const feedbackVisitDates=['2026-12-03','2026-12-04','2026-12-05','2026-12-06'];
export const feedbackScale=['Poor','Fair','Good','Very good','Excellent'];
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
export function validateFeedback(input){
 const fail=message=>({ok:false,message});
 if(!plain(input))return fail('Please complete the feedback form.');
 if(input.website)return fail('Unable to submit this form. Please try again.');
 if(typeof input.submissionId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.submissionId))return fail('Please refresh the page and try again.');
 if(!Array.isArray(input.visitDates)||!input.visitDates.length||input.visitDates.length>4||input.visitDates.some(d=>!feedbackVisitDates.includes(d))||new Set(input.visitDates).size!==input.visitDates.length)return fail('Please choose the day or days you visited.');
 const overall=input.overall??null;
 if(overall!==null&&(!Number.isInteger(overall)||overall<1||overall>5))return fail('Please check your earlier overall response.');
 const suppliedRatings=input.ratings??{};
 if(!plain(suppliedRatings)||Object.keys(suppliedRatings).some(id=>!feedbackDepartments.some(d=>d.id===id)))return fail('Please check your department ratings.');
 const ratings={};for(const {id} of feedbackDepartments){const n=suppliedRatings[id]??null;if(n!==null&&(!Number.isInteger(n)||n<1||n>5))return fail('Ratings must be between 1 and 5, or Not experienced.');ratings[id]=n}
 const notes=input.departmentNotes??{};
 if(!plain(notes)||Object.keys(notes).some(id=>!feedbackDepartments.some(d=>d.id===id)))return fail('Please check your department comments.');
 const departmentNotes={};for(const {id} of feedbackDepartments){const text=notes[id]??'';if(typeof text!=='string'||text.length>300)return fail('Keep each department comment within 300 characters.');if(text.trim())departmentNotes[id]=text.trim()}
 for(const [field,max] of [['name',100],['highlights',1200],['improvements',1200]])if(input[field]!=null&&(typeof input[field]!=='string'||input[field].length>max))return fail('Please check the length of your name or comments.');
 if(overall===null&&(input.improvements||'').trim().length<10)return fail('Please tell us what should change at KANAGEE in at least 10 characters.');
 if(input.consent!==true)return fail('Please agree to share your feedback with the KANAGEE team.');
 if(input.contactConsent!=null&&typeof input.contactConsent!=='boolean')return fail('Please check your follow-up preference.');
 const contactConsent=input.contactConsent===true;
 if(input.mobile!=null&&typeof input.mobile!=='string')return fail('Please enter a valid Indian mobile number.');
 let mobile=(input.mobile||'').replace(/[\s()-]/g,'');if(/^\d{10}$/.test(mobile))mobile='+91'+mobile;
 if(contactConsent&&mobile&&!/^\+91[6-9]\d{9}$/.test(mobile))return fail('Please enter a valid 10-digit Indian mobile number.');
 if(contactConsent&&!mobile)return fail('Please add your mobile number if you would like us to contact you.');
 const recommendation=input.recommendation||null;if(recommendation!==null&&!['yes','maybe','no'].includes(recommendation))return fail('Please check your recommendation answer.');
 return {ok:true,value:{submissionId:input.submissionId,visitDates:[...input.visitDates].sort(),overall,ratings,departmentNotes,name:(input.name||'').trim()||null,mobile:contactConsent?mobile:null,contactConsent,recommendation,highlights:(input.highlights||'').trim(),improvements:(input.improvements||'').trim(),consent:true}};
}
