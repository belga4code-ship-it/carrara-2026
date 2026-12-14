import {type NextRequest} from 'next/server';
import {requireCatalogActor,catalogState,catalogSeed,catalogResponseError,CatalogError} from '@/lib/catalog-server';
import {catalogExportFilename} from '@/lib/catalog-export-name';
import {publicCatalog} from '@/lib/catalog-model';

export const dynamic='force-dynamic';
const site='https://qararah-catalog.onrender.com/catalog';
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function whatsapp(phone:unknown){const n=String(phone||'').replace(/\D/g,'');return 'https://wa.me/'+(n.startsWith('218')?n:'218'+n.replace(/^0/,''));}
export async function GET(r:NextRequest){try{
 await requireCatalogActor(r);
 const state=await catalogState();
 const document=publicCatalog(state?.draft||catalogSeed),q=r.nextUrl.searchParams;
 const theme=q.get('theme')||'white';if(theme!=='white'&&theme!=='black')throw new CatalogError('اختر النسخة البيضاء أو السوداء');
 if(q.has('version')&&Number(q.get('version'))!==(state?.version||0))throw new CatalogError('توجد نسخة أحدث. حدّث لوحة الإدارة ثم أعد التصدير.',409);
 const scope=q.get('scope')||'all';if(!['all','category','results','selected'].includes(scope))throw new CatalogError('نوع التصدير غير صالح');
 let products=document.products,title='كتالوج الخامات';
 if(scope==='category'){const category=document.categories.find(c=>c.id===q.get('category'));if(!category)throw new CatalogError('اختر التصنيف المطلوب');products=products.filter(p=>p.category===category.id);title=category.name;}
 if(scope==='results'||scope==='selected'){const input=q.get('codes')||'';if(input.length>20000)throw new CatalogError('عدد الاختيارات كبير');const codes=new Set(input.split(','));products=products.filter(p=>codes.has(p.code));title=scope==='selected'?'خامات مختارة':'مجموعة الخامات';}
 if(!products.length)throw new CatalogError('لا توجد أصناف ظاهرة للتصدير. الأصناف المخفية مستبعدة تلقائيًا.');
 const branchId=q.get('branch');
 const branch=branchId&&branchId!=='all'?document.branches.find(b=>String(b.id)===branchId):null;
 if(branchId&&branchId!=='all'&&!branch)throw new CatalogError('الفرع غير موجود');
 const date=new Intl.DateTimeFormat('ar-LY',{timeZone:'Africa/Tripoli',year:'numeric',month:'long',day:'numeric'}).format(new Date());
 const filename=catalogExportFilename({branch:branch?.name,title,theme});
 const groups=[];const count=Math.ceil(products.length/6);let offset=0;
 for(let i=0;i<count;i++){const size=Math.floor(products.length/count)+(i<products.length%count?1:0);groups.push(products.slice(offset,offset+size));offset+=size;}
 const pages=groups.length+2;
 const footer=(n:number)=>`<footer><span>قرارة هو المرجع · ${esc(date)}</span><span dir="ltr">${n} / ${pages}</span></footer>`;
 const cards=groups.map((group,index)=>`<section class="page materials"><header><h2>${esc(title)}</h2><span>قرارة للرخام والجرانيت</span></header><div class="products count-${group.length}">${group.map(p=>`<a class="product" href="${site}?product=${encodeURIComponent(p.code)}"><img data-optimize src="${esc(p.image)}" alt="${esc(p.name)}"><div class="copy"><h3>${esc(p.name)}</h3>${p.english?`<p lang="en" dir="ltr">${esc(p.english)}</p>`:''}<b dir="ltr">${esc(p.code)}</b></div></a>`).join('')}</div><p class="note">الصور مرجع بصري؛ تُؤكّد الخامة والمقاسات والتشطيب مع الفرع.</p>${footer(index+2)}</section>`).join('');
 const contacts=(branch?[branch]:document.branches).map(b=>`<article class="branch"><h3>${esc(b.name)}</h3>${(b.contacts as {label:string;phone:string}[]||[]).filter(c=>c.phone).map(c=>`<a href="${whatsapp(c.phone)}"><span>${esc(c.label)}</span><b dir="ltr">${esc(c.phone)}</b></a>`).join('')||`<a href="${site}#branches">التواصل ومعلومات الفرع عبر الموقع ↗</a>`}</article>`).join('');
 const branchPhoto=branch?.images?.[Number(branch.hero)||0]||branch?.images?.[0];
 const selectedClosing=branch?`<section class="page closing branch-closing"><article class="selected-branch">${branchPhoto?`<img class="branch-photo" data-optimize data-rotate="false" src="${esc(branchPhoto)}" alt="صورة فرع ${esc(branch.name)}">`:''}<div class="branch-info"><h1>${esc(branch.name)}</h1><p class="branch-address">${esc(branch.address)}</p><div class="branch-contacts">${(branch.contacts as {label:string;phone:string}[]||[]).filter(c=>c.phone).map(c=>`<div class="branch-contact"><span>${esc(c.label)}</span><a href="${whatsapp(c.phone)}"><b dir="ltr">${esc(c.phone)}</b><small>واتساب</small></a></div>`).join('')||`<a href="${site}#branches">معلومات التواصل عبر الموقع ↗</a>`}</div><div class="branch-links">${branch.map?`<a href="${esc(branch.map)}">موقع الفرع على الخريطة ↗</a>`:''}${branch.facebook?`<a href="${esc(branch.facebook)}">صفحة الفرع على فيسبوك ↗</a>`:''}</div></div></article><a class="qr" href="${site}"><img src="/catalog-assets/catalog-export-qr.svg" alt="QR الكتالوج الإلكتروني"><span>تصفّح الكتالوج الإلكتروني</span></a>${footer(pages)}</section>`:'';
 const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(filename.replace(/\.pdf$/,''))}</title><link rel="stylesheet" href="/catalog-export.css?v=2"><script src="/catalog-export.js?v=2" defer></script></head><body data-theme="${theme}" data-export-filename="${esc(filename)}"><aside class="export-toolbar"><div><strong>${esc(title)}</strong><p id="export-status" role="status">جارٍ تجهيز الصور…</p><p class="export-filename">اسم الملف المقترح: ${esc(filename)}</p></div><button id="save-pdf" disabled>حفظ PDF / طباعة</button><button onclick="location.reload()" id="retry" hidden>إعادة المحاولة</button><span>في نافذة الطباعة اختر «حفظ بتنسيق PDF» · A4 · بدون رؤوس وتذييلات المتصفح.</span></aside><main id="pdf-pages"><section class="page cover"><img src="/catalog-assets/catalog-approved-cover.jpg" alt="غلاف قرارة المعتمد"><strong>قرارة هو المرجع</strong></section>${cards}${selectedClosing||`<section class="page closing"><img class="logo" src="${esc(document.logo)}" alt="قرارة"><h1>اختيارك يبدأ هنا</h1><p class="steps">اختَر الخامة ← احتفظ بالكود ← تواصل مع الفرع</p><p class="edition">${esc(title)} · ${products.length} صنفًا · ${esc(date)}</p><div class="contacts">${contacts}</div><a class="qr" href="${site}"><img src="/catalog-assets/catalog-export-qr.svg" alt="QR الكتالوج الإلكتروني"><span>امسح الرمز لتصفح الكتالوج الإلكتروني</span></a><p class="address" dir="ltr">qararah-catalog.onrender.com/catalog</p>${footer(pages)}</section>`}</main></body></html>`;
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex,nofollow','X-Export-Products':String(products.length),'X-Export-Filename':encodeURIComponent(filename)}});
}catch(e){return catalogResponseError(e);}}
