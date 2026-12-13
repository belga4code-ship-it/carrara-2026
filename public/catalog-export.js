(() => {
 const button=document.querySelector('#save-pdf'),status=document.querySelector('#export-status');
 const images=[...document.querySelectorAll('img[data-optimize]')];
 const scale=()=>document.querySelectorAll('.page').forEach(p=>p.style.zoom=String(Math.min(1,(innerWidth-24)/794)));
 scale();addEventListener('resize',scale);
 button.addEventListener('click',()=>window.print());
 async function optimize(img){
  const response=await fetch(img.src,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('image');
  const bitmap=await createImageBitmap(await response.blob()),portrait=img.dataset.rotate!=='false'&&bitmap.height>bitmap.width;
  const ratio=Math.min(1,900/(portrait?bitmap.height:bitmap.width),650/(portrait?bitmap.width:bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round((portrait?bitmap.height:bitmap.width)*ratio);canvas.height=Math.round((portrait?bitmap.width:bitmap.height)*ratio);
  const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);
  if(portrait){c.translate(canvas.width,0);c.rotate(Math.PI/2);}c.drawImage(bitmap,0,0,bitmap.width*ratio,bitmap.height*ratio);bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8));canvas.width=canvas.height=0;if(!blob)throw Error('encode');img.src=URL.createObjectURL(blob);await img.decode();
 }
 (async()=>{try{let done=0;const queue=[...images];await Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{while(queue.length){const img=queue.shift();await optimize(img);status.textContent=`تجهيز الصور: ${++done} / ${images.length}`;}}));
  await Promise.all([...document.images].map(img=>img.decode()));await document.fonts.ready;button.disabled=false;document.documentElement.dataset.exportReady='true';status.textContent=`جاهز · ${document.querySelectorAll('.product').length} صنفًا · الأصناف المخفية مستبعدة`;
 }catch{status.textContent='تعذر تجهيز إحدى الصور. أعد المحاولة قبل حفظ PDF.';document.querySelector('#retry').hidden=false;}})();
})();
