'use client';
/* eslint-disable @next/next/no-img-element -- Preview the exact original and compressed candidate without server transforms. */
import {useEffect,useRef,useState} from 'react';
import {compressImage} from '@/lib/catalog-image-compression';

export type ProductImageCandidate={file:File;preview:string;originalBytes:number};
type Props={values:string[];baseline?:string;candidates:ProductImageCandidate[];busy:boolean;onCandidates:(images:ProductImageCandidate[])=>void;onBusy:(busy:boolean)=>void;onChange:(values:string[])=>void;report:(message:string)=>void;thumbnail:(src:string)=>string};
export default function ProductImageReview({values,baseline,candidates,busy,onCandidates,onBusy,onChange,report,thumbnail}:Props){
 const [index,setIndex]=useState(0),input=useRef<HTMLInputElement>(null),alive=useRef(true),request=useRef<AbortController|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;request.current?.abort();onBusy(false);};},[onBusy]);
 const selected=candidates[Math.min(index,Math.max(0,candidates.length-1))];
 const changedMain=baseline&&values[0]&&values[0]!==baseline;
 const newImage=selected?.preview||(changedMain?values[0]:null);
 async function choose(files:FileList|null){
  if(!files?.length)return;onBusy(true);const next:ProductImageCandidate[]=[];
  try{for(const original of Array.from(files)){const file=await compressImage(original);if(!alive.current)return;next.push({file,preview:URL.createObjectURL(file),originalBytes:original.size});}
   if(alive.current){onCandidates(next);setIndex(0);report('راجع الصورة القديمة والجديدة. لم تُرفع الصور بعد.');}
  }catch(e){for(const image of next)URL.revokeObjectURL(image.preview);if(alive.current)report((e as Error).message);}
  finally{if(alive.current){onBusy(false);if(input.current)input.current.value='';}else for(const image of next)URL.revokeObjectURL(image.preview);}
 }
 async function approve(){
  if(!selected)return;onBusy(true);request.current=new AbortController();
  let result=[...values];const ordered=[selected,...candidates.filter(image=>image!==selected)];
  try{for(let i=0;i<ordered.length;i++){
   const body=new FormData();body.set('file',ordered[i].file);
   const response=await fetch('/api/catalog/media',{method:'POST',body,signal:request.current.signal});const data=await response.json();
   if(!response.ok){if(response.status===401)window.dispatchEvent(new Event('catalog-session-expired'));throw Error(data.error||'تعذر رفع الصورة');}
   if(!alive.current)return;
   result=i===0?[data.url,...result.filter(url=>url!==data.url)]:[...new Set([...result,data.url])];onChange(result);
  }
  if(alive.current){onCandidates([]);setIndex(0);report('اعتُمدت الصورة الجديدة كرئيسية داخل العنصر. اضغط تطبيق على المسودة ثم احفظها؛ الصورة القديمة محفوظة في المعرض.');}
  }catch(e){if(alive.current)report((e as Error).message);}
  finally{if(alive.current)onBusy(false);}
 }
 return <div className="cms-images cms-product-images">
  {newImage&&<section className="cms-photo-comparison" aria-label="مقارنة الصورة القديمة والجديدة"><div className="cms-comparison-heading"><strong>راجع الصورة قبل الاستبدال</strong><span>{selected?'معاينة على جهازك — لم تُرفع بعد':'الصورة الجديدة في مسودة العنصر، ولم تُنشر'}</span></div><div className="cms-comparison-grid"><figure><figcaption>الصورة الحالية قبل التعديل</figcaption>{baseline?<><img src={baseline} alt="الصورة الحالية قبل التعديل"/><a href={baseline} target="_blank" rel="noopener noreferrer">عرض بالحجم الكامل ↗</a></>:<p className="cms-no-photo">لا توجد صورة سابقة لهذا الصنف</p>}</figure><figure className="cms-new-photo"><figcaption>الصورة الجديدة للمراجعة</figcaption><img src={newImage} alt="الصورة الجديدة للمراجعة"/><a href={newImage} target="_blank" rel="noopener noreferrer">عرض بالحجم الكامل ↗</a></figure></div>
   {selected&&<div className="cms-image-approval">{candidates.length>1&&<label className="cms-field">الصورة التي ستصبح رئيسية<select aria-label="الصورة الجديدة للمراجعة" value={Math.min(index,candidates.length-1)} onChange={e=>setIndex(Number(e.target.value))} disabled={busy}>{candidates.map((_,i)=><option key={i} value={i}>الصورة {i+1} من {candidates.length}</option>)}</select></label>}<small>حجم الصورة المعروضة: {(selected.originalBytes/1024).toFixed(0)} ← {(selected.file.size/1024).toFixed(0)} كيلوبايت بعد الضغط</small><div className="cms-row"><button type="button" className="cms-primary" disabled={busy} onClick={approve}>{busy?'جارٍ تجهيز الصور…':candidates.length>1?'اعتماد المعروضة كرئيسية ورفع بقية الصور':'اعتماد ورفع الصورة الجديدة'}</button><button type="button" disabled={busy} onClick={()=>{onCandidates([]);setIndex(0);report('أُلغي اختيار الصورة الجديدة؛ لم تُرفع ولم تتغير الصورة الحالية.');}}>إلغاء الصور الجديدة</button></div></div>}
  </section>}
  <div className="cms-image-grid">{values.map((url,i)=><figure key={url+'-'+i}><img src={thumbnail(url)} alt={'صورة الصنف '+(i+1)} loading="lazy" decoding="async"/><figcaption>{i===0?'الصورة الرئيسية':'صورة '+(i+1)}</figcaption><div className="cms-row"><button type="button" disabled={busy||i===0} onClick={()=>onChange([url,...values.filter((_,n)=>n!==i)])}>استخدم كرئيسية</button><button type="button" disabled={busy||values.length<2} onClick={()=>onChange(values.filter((_,n)=>n!==i))}>أرشفة من العرض</button></div></figure>)}</div>
  <label className="cms-upload">{busy?'جارٍ تجهيز الصور…':'اختر صورًا جديدة للمراجعة قبل الرفع'}<input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>choose(e.target.files)}/></label><small>تُضغط الصور على جهازك، ولا تُرفع إلا بعد اعتمادك. الأصل القديم يبقى محفوظًا، والتغيير لا يصل للزبائن إلا بعد حفظ المسودة واعتماد النشر.</small>
 </div>;
}
