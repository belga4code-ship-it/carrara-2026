'use strict';
// Progressive refinements: no product deletion, merging, or persistent data writes.
const materialFamilies=[
 {ids:['stairs-mugla-white'],names:['موجلا وايت','موغلا وايت']},
 {ids:['stairs-crema-nova'],names:['كريما نوفا']},
 {ids:['stairs-daino-reale'],names:['داينو رويال','داني رويال']},
 {ids:['stairs-tundra-grey'],names:['تندرا جري','تندرا جراي']},
 {ids:['stairs-galaxy'],names:['جالاكسي','جلاكسي','جالاكسي اسود']},
 {ids:['stairs-viking-white'],names:['فايكن وايت','فايكين وايت']}
];
const materialName=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/[ىي]/g,'ي').replace(/تركي|ايطالي|إيطالي|جرانيت|رخام/g,'').replace(/\s+/g,' ').trim();
function sameMaterial(p,f){return f.ids.includes(p.id)||f.names.some(n=>materialName(p.name)===materialName(n))}
function relatedMaterial(p){const family=materialFamilies.find(f=>sameMaterial(p,f));return family?DATA.products.filter(q=>q.id!==p.id&&sameMaterial(q,family)):[]}
const originalOpenProduct=openProduct;
openProduct=function(id){
 originalOpenProduct(id);const p=DATA.products.find(x=>x.id===id);if(!p)return;
 const copy=document.querySelector('.dialog-copy');if(!copy)return;
 if(!copy.querySelector('.department-specs')){
  const specs=document.createElement('dl');specs.className='department-specs material-specs';
  specs.innerHTML=[['نوع الخامة',TYPES[p.material||p.category]||'يُؤكد مع الفرع'],['المنشأ',p.originStatus==='reference-name-only'?'يُؤكد مع الفرع':p.originReference||'يُؤكد مع الفرع'],['المقاس',p.size||'يُؤكد حسب الطلب'],['التشطيب',p.finish||'يُؤكد مع الفرع'],...(p.productForm?[['شكل المنتج',p.productForm]]:[])].map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  copy.querySelector('.product-code').after(specs);
 }
 const related=relatedMaterial(p);if(related.length){const section=document.createElement('section');section.className='material-related';section.innerHTML=`<h3>${p.department?'شوف الخامة في المجموعة':'شوف استعمال الخامة'}</h3><p>عناصر مرتبطة بالاسم التجاري؛ طابق العينة والمواصفات مع الفرع.</p><div>${related.map(q=>`<button data-product="${esc(q.id)}"><img src="${esc(q.image)}" alt="${esc(q.name)}" loading="lazy"><span>${esc(q.name)}<small>${esc(q.code)} · ${q.department==='stairs'?'دروج':TYPES[q.category]}</small></span></button>`).join('')}</div>`;document.querySelector('#modalBody').append(section)}
};
const originalSyncRecipients=syncRecipients;
syncRecipients=function(){originalSyncRecipients();const form=document.querySelector('#inquiryForm');if(!form)return;let summary=document.querySelector('#inquirySummary');if(!summary){summary=document.createElement('div');summary.id='inquirySummary';summary.className='inquiry-summary';form.prepend(summary)}const b=DATA.branches.find(x=>String(x.id)===form.elements.branch.value);summary.innerHTML=`${b?`<img src="${esc(b.images[b.hero||0])}" alt="${esc(b.name)}" loading="lazy">`:''}<div><strong>${inquiryRows().length} خامات في استفسارك</strong><span>${b?'وجهة الاستفسار: '+esc(b.name):'اختر الفرع وجهة التواصل أدناه'}</span><small>١. راجع الخامات · ٢. اختر الفرع · ٣. راجع الرسالة وأرسلها</small></div>`};
const originalOpenInquiry=openInquiry;
openInquiry=function(...args){originalOpenInquiry(...args);document.querySelectorAll('#inquiryForm .inquiry-item h3').forEach((heading,i)=>{const p=inquiryRows()[i];if(!p)return;const a=document.createElement('a');a.href=productURL(p);a.target='_blank';a.rel='noopener noreferrer';a.className='inquiry-detail-link';a.textContent='تفاصيل الخامة ↗';heading.parentElement.append(a)})};
const incomingCode=new URLSearchParams(location.search).get('product');if(incomingCode){const p=DATA.products.find(x=>x.code===incomingCode);if(p)openProduct(p.id)}
