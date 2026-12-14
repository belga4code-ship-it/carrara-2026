export function catalogExportFilename({branch,title,theme,at=new Date()}:{branch?:string;title:string;theme:'white'|'black';at?:Date}){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tripoli',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(at);
 const date=['year','month','day'].map(type=>parts.find(part=>part.type===type)?.value).join('-');
 const clean=(value:string)=>value.replace(/[<>:"/\\|?*\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,80);
 return ['قرارة',branch||'جميع الفروع',title,theme==='black'?'أسود':'أبيض',date].map(clean).filter(Boolean).join(' — ')+'.pdf';
}
