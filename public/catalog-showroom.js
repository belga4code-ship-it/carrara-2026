'use strict';
function showroomSection(branch){
 const room=branch.showroom;if(!room)return '';
 return `<section class="branch-showroom" id="branchShowroom" aria-labelledby="showroomTitle"><div class="showroom-heading"><div><span class="eyebrow">جولة داخل المعرض</span><h3 id="showroomTitle">${esc(room.title)}</h3></div><span>${room.photos.length} صورة</span></div><p>${esc(room.note)}</p><div class="showroom-grid">${room.photos.map((p,i)=>`<button class="showroom-photo" data-showroom-image="${p.id}" data-showroom-branch="${branch.id}" ${i>=room.previewCount?'hidden':''} aria-label="تكبير ${esc(p.name)}"><img src="${p.thumb}" alt="${esc(p.name)}" loading="lazy" width="360" height="300"><span>${esc(p.name)}<small>عرض الصورة كاملة ⤢</small></span></button>`).join('')}</div><button class="btn outline showroom-more" data-showroom-more aria-expanded="false">عرض كل صور الصالة · ${room.photos.length} صورة</button></section>`;
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;
 if(button.hasAttribute('data-showroom-more')){
  const section=button.closest('.branch-showroom');section.querySelectorAll('.showroom-photo[hidden]').forEach(p=>p.hidden=false);button.hidden=true;
 }else if(button.dataset.showroomImage){
  const branch=DATA.branches.find(b=>b.id===Number(button.dataset.showroomBranch));const photo=branch?.showroom?.photos.find(p=>p.id===button.dataset.showroomImage);if(photo)zoomImage(photo.image,photo.name+' · '+branch.showroom.title);
 }else if(button.hasAttribute('data-showroom-scroll')){
  document.getElementById('branchShowroom')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
});
