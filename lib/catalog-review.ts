import type {CatalogDocument,CatalogEntry} from './catalog-model';

export type DataIssue={id:string;code:string;name:string;messages:string[]};
export function productIssues(products:CatalogEntry[],failedImages:ReadonlySet<string>=new Set()):DataIssue[]{
 const counts=new Map<string,number>();
 for(const p of products){const code=String(p.code||'').trim().toUpperCase();if(code)counts.set(code,(counts.get(code)||0)+1);}
 return products.flatMap(p=>{
  const code=String(p.code||'').trim(),messages:string[]=[];
  if(!String(p.name||'').trim())messages.push('اسم الصنف غير مكتمل');
  if(!code)messages.push('كود الصنف ناقص');else if((counts.get(code.toUpperCase())||0)>1)messages.push('الكود مكرر مع صنف آخر');
  if(!String(p.image||'').trim()||!Array.isArray(p.images)||!p.images.some(x=>typeof x==='string'&&x.trim()))messages.push('الصورة الرئيسية ناقصة');
  else if(failedImages.has(String(p.id)))messages.push('تعذر عرض الصورة؛ راجع رابطها');
  return messages.length?[{id:String(p.id),code,name:String(p.name||'صنف بدون اسم'),messages}]:[];
 });
}

export type ChangeGroup={key:string;label:string;count:number;items:string[]};
export type CatalogChangeSummary={groups:ChangeGroup[];total:number};
function canonical(value:unknown):string{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}';
 return JSON.stringify(value)??'null';
}
function omit(entry:CatalogEntry,keys:string[]){return Object.fromEntries(Object.entries(entry).filter(([k])=>!keys.includes(k)));}
export function catalogChanges(before:CatalogDocument,after:CatalogDocument):CatalogChangeSummary{
 const groups:ChangeGroup[]=[];
 const add=(key:string,label:string,items:string[])=>{if(items.length)groups.push({key,label,count:items.length,items});};
 const oldProducts=new Map(before.products.map(p=>[p.id,p]));
 const added:string[]=[],names:string[]=[],codes:string[]=[],images:string[]=[],hidden:string[]=[],visible:string[]=[],deferred:string[]=[],specs:string[]=[],orders:string[]=[],notes:string[]=[];
 for(const p of after.products){const old=oldProducts.get(p.id),label=p.code+' · '+p.name;if(!old){added.push(label);continue;}
  if(p.name!==old.name||p.english!==old.english)names.push(label);
  if(p.code!==old.code)codes.push(old.code+' ← '+p.code+' · '+p.name);
  if(canonical([p.image,p.images])!==canonical([old.image,old.images]))images.push(label);
  if(p.status!==old.status)({hidden,visible,deferred}[p.status]).push(label);
  if(p.order!==old.order)orders.push(label);
  if(canonical(p.internalNotes||'')!==canonical(old.internalNotes||''))notes.push(label);
  const ignored=['id','name','english','code','image','images','status','order','archivedImages','internalNotes'];
  if(canonical(omit(p,ignored))!==canonical(omit(old,ignored)))specs.push(label);
 }
 add('added','أصناف جديدة',added);add('hidden','أصناف ستُخفى',hidden);add('visible','أصناف ستظهر',visible);add('deferred','أصناف ستؤجل لنهاية القسم',deferred);add('images','صور أصناف تغيّرت',images);add('names','أسماء أصناف تغيّرت',names);add('codes','أكواد تغيّرت',codes);add('specs','مواصفات أو تصنيفات تغيّرت',specs);add('order','أصناف تغيّر ترتيبها',orders);add('notes','ملاحظات داخلية تغيّرت',notes);
 const phones:string[]=[];
 for(const b of after.branches){const old=before.branches.find(x=>x.id===b.id);const current=(b.contacts||[]) as {phone?:string}[],previous=(old?.contacts||[]) as {phone?:string}[];
  for(let i=0;i<Math.max(current.length,previous.length);i++)if((current[i]?.phone||'')!==(previous[i]?.phone||''))phones.push(String(b.name)+' · جهة التواصل '+(i+1));
 }
 add('phones','أرقام تواصل تغيّرت',phones);
 for(const [key,label]of [['branches','بيانات أو صور فروع تغيّرت'],['categories','تصنيفات تغيّرت'],['workProjects','مشاريع تغيّرت'],['showcase','صور إلهام تغيّرت'],['stairFinishes','تفاصيل دروج تغيّرت']] as const){
  const old=new Map((before[key] as CatalogEntry[]).map(p=>[String(p.id),p]));
  add(key,label,(after[key] as CatalogEntry[]).filter(p=>canonical(p)!==canonical(old.get(String(p.id)))).map(p=>String(p.name||p.id)));
 }
 const collections=new Set(['products','branches','categories','workProjects','showcase','stairFinishes']);
 const settings:Record<string,string>={logo:'شعار الشركة',warehouse:'صور المخزن',reviewLists:'قوائم المراجعة',schemaVersion:'إصدار هيكل البيانات'};
 add('settings','إعدادات كتالوج تغيّرت',[...new Set([...Object.keys(before),...Object.keys(after)])].filter(key=>!collections.has(key)&&canonical(before[key])!==canonical(after[key])).map(key=>settings[key]||key));
 return {groups,total:groups.reduce((sum,g)=>sum+g.count,0)};
}
