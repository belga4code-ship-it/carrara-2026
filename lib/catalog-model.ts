export type ProductStatus = 'visible' | 'hidden' | 'deferred';
export type CatalogEntry = { id: string | number; name?: string; image?: string; images?: string[]; [key: string]: unknown };
export type CatalogProduct = CatalogEntry & { id: string; code: string; name: string; category: string; image: string; images: string[]; status: ProductStatus; order: number; uses: string[] };
export type CatalogCategory = { id: string; name: string; section: string; order: number };
export type CatalogDocument = { products: CatalogProduct[]; categories: CatalogCategory[]; branches: CatalogEntry[]; workProjects: CatalogEntry[]; showcase: CatalogEntry[]; stairFinishes: CatalogEntry[]; logo: string; warehouse: string[]; reviewLists: {id:string;name:string;productIds:string[];codes:string[];note:string}[]; [key: string]: unknown };
export const STATUS_LABELS: Record<ProductStatus,string> = {visible:'ظاهر',hidden:'مخفي',deferred:'مؤجل'};

export function publicCatalog(document: CatalogDocument): CatalogDocument {
 const d=structuredClone(document);
 d.products=d.products.filter(p=>p.status!=='hidden').sort((a,b)=>Number(a.status==='deferred')-Number(b.status==='deferred')||(a.order??0)-(b.order??0));
 delete (d as Partial<CatalogDocument>).reviewLists; delete d.schemaVersion;
 for(const p of d.products){delete p.internalNotes;delete p.archivedImages;}
 return d;
}

const validId=(x:unknown)=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x);
function asset(value:unknown): boolean {
 if(typeof value!=='string'||value.length>2000)return false;
 if(/^\/catalog-assets\/[a-zA-Z0-9_./-]+$/.test(value)&&!value.includes('..'))return true;
 try {const u=new URL(value);return u.protocol==='https:'&&u.hostname.endsWith('.supabase.co')&&u.pathname.startsWith('/storage/v1/object/public/catalog-media/');}catch{return false;}
}
export function validateCatalog(next: CatalogDocument, previous?: CatalogDocument): string[] {
 const errors:string[]=[];
 if(!next||typeof next!=='object')return ['بيانات الكتالوج غير صالحة'];
 for(const key of ['products','categories','branches','workProjects','showcase','stairFinishes','reviewLists'])if(!Array.isArray(next[key]))errors.push('قائمة ناقصة: '+key);
 if(errors.length)return errors;
 if(next.products.length>5000||JSON.stringify(next).length>4000000)return ['حجم الكتالوج أكبر من الحد المسموح'];
 const walk=(value:unknown):void=>{if(typeof value==='string'&&(/[<>\u0000]/.test(value)||value.length>12000))errors.push('النصوص لا تقبل وسوم HTML أو نصًا طويلًا جدًا');else if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')Object.values(value).forEach(walk);};walk(next);
 for(const key of ['products','categories','branches','workProjects','showcase','stairFinishes'] as const){
  const rows=next[key] as CatalogEntry[];const ids=rows.map(p=>String(p.id));
  if(ids.length!==new Set(ids).size)errors.push('معرّفات مكررة: '+key);
  for(const row of rows)if(!validId(String(row.id))||!row.name?.trim())errors.push('كل عنصر يحتاج معرّفًا واسمًا: '+key);
  if(previous)for(const old of previous[key] as CatalogEntry[])if(!ids.includes(String(old.id)))errors.push('لا يمكن حذف عناصر محفوظة: '+key+' / '+old.id);
 }
 const codes=new Set<string>();const categories=new Set(next.categories.map(c=>c.id));
 for(const c of next.categories)if(!['collection','flooring','stairs'].includes(c.section)||!Number.isFinite(c.order))errors.push('قسم التصنيف أو ترتيبه غير صالح');
 for(const p of next.products){
  if(!/^[A-Z0-9][A-Z0-9_-]{0,49}$/.test(p.code||'')||codes.has(p.code))errors.push('كود ناقص أو مكرر: '+p.code);codes.add(p.code);
  if(!categories.has(p.category)||!['visible','hidden','deferred'].includes(p.status)||!Number.isFinite(p.order))errors.push('تصنيف أو حالة أو ترتيب غير صالح: '+p.code);
  if(!asset(p.image)||!Array.isArray(p.images)||!p.images.length||p.images.some(x=>!asset(x)))errors.push('صور غير صالحة: '+p.code);
  if(!Array.isArray(p.uses))errors.push('استخدامات غير صالحة: '+p.code);
 }
 for(const branch of next.branches){
  if(!Array.isArray(branch.images)||!branch.images.length||branch.images.some(x=>!asset(x)))errors.push('صور الفرع ناقصة أو غير صالحة');
  if(!Number.isInteger(branch.hero)||Number(branch.hero)<0||Number(branch.hero)>=(branch.images?.length||0))errors.push('الصورة الرئيسية للفرع غير صالحة');
  if(!Array.isArray(branch.contacts))errors.push('بيانات اتصال الفرع غير صالحة');
  for(const key of ['map','facebook'])if(branch[key])try{if(new URL(String(branch[key])).protocol!=='https:')throw Error();}catch{errors.push('رابط الفرع يجب أن يبدأ بـ https');}
 }
 for(const project of next.workProjects){
  if(!asset(project.cover)||!Array.isArray(project.items))errors.push('صور المشروع ناقصة');
  else {for(const item of project.items as CatalogEntry[])if(!validId(item.id)||!item.name||!item.images?.length||item.images.some(x=>!asset(x)))errors.push('ألبوم المشروع غير صالح');
   const old=previous?.workProjects.find(x=>x.id===project.id);if(old)for(const item of old.items as CatalogEntry[])if(!(project.items as CatalogEntry[]).some(x=>x.id===item.id))errors.push('لا يمكن حذف ألبوم مشروع محفوظ');}
 }
 // Check every image-like field, including nested showroom and inspiration media.
 const images=(v:unknown,key=''):void=>{if(typeof v==='string'&&['image','cover','thumb','logo'].includes(key)&&!asset(v))errors.push('رابط صورة غير صالح');else if(Array.isArray(v)){if(['images','warehouse'].includes(key))v.forEach(x=>{if(!asset(x))errors.push('رابط صورة غير صالح');});else v.forEach(x=>images(x));}else if(v&&typeof v==='object')for(const [k,x]of Object.entries(v))images(x,k);};images(next);
 return [...new Set(errors)].slice(0,25);
}
