'use strict';
if(contextBranch){
 const b=contextBranch;
 document.title=`قرارة - ${b.name} | الكتالوج الإلكتروني`;
 document.documentElement.dataset.catalogBranch=contextBranchSlug;
 const sales=b.contacts.find(c=>c.label.includes('المبيعات'))||b.contacts[0];
 const whatsapp=sales&&/^09[1245]\d{7}$/.test(sales.phone)?`https://wa.me/218${sales.phone.slice(1)}`:'';
 const image=b.showroom?.cover||b.images[b.hero];
 const intro=document.querySelector('.intro');intro.id='branch-intro';intro.classList.add('branch-context-intro');
 intro.innerHTML=`<div class="hero-copy branch-context-copy"><span class="eyebrow">مرحبًا بك في قرارة</span><h2>فرع ${esc(b.name)}</h2><p class="hero-desc">${b.showroom?esc(b.showroom.intro||'خامات تشوفها، تطبيقات تلهمك، وفريق يساعدك تختار.'):'اكتشف خامات قرارة وتواصل مع فريق الفرع لمناقشة اختياراتك ومقاسات مشروعك.'}</p><p class="context-address">${esc(b.address)}</p><div class="hero-actions"><a class="btn" href="#collection">تصفّح الخامات ↙</a><button class="btn outline" data-branch="${b.id}">${b.showroom?'شوف الصالة والتواصل':'صور الفرع والتواصل'} ↙</button></div><div class="context-contact-links">${whatsapp?`<a href="${whatsapp}" target="_blank" rel="noopener noreferrer">واتساب المبيعات ↗</a>`:''}${b.map?`<a href="${esc(b.map)}" target="_blank" rel="noopener noreferrer">موقع الفرع ↗</a>`:''}<a href="/catalog">كتالوج الشركة العام ↗</a></div><p class="context-note">كل خامات الكتالوج متاحة للتصفح. التوفر والخدمات تُؤكّد مع الفرع.</p></div><button class="context-branch-photo" data-branch="${b.id}" aria-label="عرض صور ${esc(b.name)}"><img src="${image}" alt="${b.showroom?esc(b.showroom.title):'واجهة فرع '+esc(b.name)}"><span>${b.showroom?'جولة '+esc(b.showroom.title):'اكتشف فرع '+esc(b.name)} ↙</span></button>`;
 const card=document.querySelector(`#branchGrid [data-branch="${b.id}"]`);
 if(card){card.classList.add('context-selected-branch');card.querySelector('.branch-card-copy span').textContent='الفرع المحدد في رابطك · الصور والتواصل ↙';card.parentElement.prepend(card);}
 const info=document.createElement('p');info.className='context-branch-hint';info.textContent=`أنت تتصفح عبر رابط ${b.name}. يمكنك زيارة معلومات أي فرع أو تغيير جهة الاستفسار.`;
 document.querySelector('#branchGrid').before(info);
 // Keep all inspiration images, with this branch's real applications first.
 DATA.showcase.sort((a,c)=>Number(c.branchId===b.id)-Number(a.branchId===b.id));renderShowcase();
}
