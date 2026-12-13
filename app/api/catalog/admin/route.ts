import {type NextRequest} from 'next/server';
import {catalogClient,catalogSeed,catalogState,checkedDocument,commitCatalog,requireCatalogActor,requireOrigin,CatalogError,catalogResponseError} from '@/lib/catalog-server';
import type {CatalogDocument} from '@/lib/catalog-model';
import {catalogChanges,productIssues} from '@/lib/catalog-review';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){try{
 const actor=await requireCatalogActor(request);
 const section=request.nextUrl.searchParams.get('section');
 if(section==='review'){
  if(actor.role==='editor')throw new CatalogError('اعتماد النشر متاح للمدير والناشر فقط',403);
  const saved=await catalogState();if(!saved)throw new CatalogError('الكتالوج غير مهيأ',503);
  return Response.json({version:saved.version,publishedVersion:saved.published_version,summary:catalogChanges(saved.published,saved.draft),issues:productIssues(saved.draft.products)},{headers:{'Cache-Control':'no-store'}});
 }
 const allowed=['products','categories','branches','workProjects','showcase','history'];
 if(section&&!allowed.includes(section))throw new CatalogError('قسم غير معروف');
 const keys=section==='products'?['products','categories','reviewLists','logo']:section==='history'?[]:section?[section]:[];
 const selection=section?'version,published_version'+keys.map(key=>`,${key}:draft->${key}`).join(''):'draft,version,published_version';
 const {data,error}=await catalogClient().from('catalog_state').select(selection).eq('id','main').maybeSingle();
 if(error&&!['PGRST205','42P01'].includes(error.code))throw new CatalogError('تعذر قراءة مسودة الكتالوج',503);
 const state=data as unknown as {draft:CatalogDocument;version:number;published_version:number;[key:string]:unknown}|null;
 const document=state?(section?Object.fromEntries(keys.map(key=>[key,state[key]])):state.draft):(section?Object.fromEntries(keys.map(key=>[key,catalogSeed[key]])):catalogSeed);
 const {data:history}=state&&section==='history'?await catalogClient().from('catalog_revisions').select('id,version,action,actor_name,summary,created_at').order('version',{ascending:false}).limit(100):{data:[]};
 return Response.json({actor,ready:!!state,document,version:state?.version||0,publishedVersion:state?.published_version||0,history:history||[]},{headers:{'Cache-Control':'no-store'}});
}catch(e){return catalogResponseError(e);}}
export async function POST(request:NextRequest){try{
 requireOrigin(request);const actor=await requireCatalogActor(request);
 if(Number(request.headers.get('content-length'))>4500000)throw new CatalogError('حجم الطلب كبير',413);
 const body=await request.json();const state=await catalogState();
 if(body.action==='initialize'){
  if(actor.role!=='admin')throw new CatalogError('التهيئة للمدير فقط',403);
  if(state)throw new CatalogError('الكتالوج مهيأ مسبقًا',409);
  const result=await commitCatalog('initialize',0,checkedDocument(catalogSeed),actor,'استيراد كامل للكتالوج الأصلي دون إخفاء أي صنف');return Response.json(result);
 }
 if(!state)throw new CatalogError('شغّل تهيئة قاعدة البيانات أولًا',503);
 if(!Number.isInteger(body.version)||body.version!==state.version)throw new CatalogError('يوجد تعديل أحدث؛ حدّث بيانات اللوحة قبل الحفظ',409);
 if(body.action==='publish'){
  await requireCatalogActor(request,true);checkedDocument(state.draft,state.published);
  return Response.json(await commitCatalog('publish',body.version,state.draft,actor,'اعتماد ونشر المسودة'));
 }
 if(body.action==='restore'){
  if(actor.role!=='admin')throw new CatalogError('استرجاع الإصدارات للمدير فقط',403);
  const {data}=await catalogClient().from('catalog_revisions').select('document,version').eq('version',body.targetVersion).maybeSingle();
  if(!data)throw new CatalogError('الإصدار غير موجود',404);
  // Restore old values but retain newer entries so rollback never deletes additions.
  const restored=structuredClone(state.draft);
  for(const key of ['products','categories','branches','workProjects','showcase','stairFinishes'] as const){const before=data.document[key] as {id:string|number}[];restored[key]=restored[key].map(item=>({...item,...before.find(x=>x.id===item.id)})) as never;}
  return Response.json(await commitCatalog('restore',body.version,checkedDocument(restored,state.draft),actor,'استرجاع قيم الإصدار '+body.targetVersion+' إلى المسودة؛ لم يُنشر بعد'));
 }
 if(body.action!=='save')throw new CatalogError('عملية غير معروفة');
 // Section payloads merge with the current database document, preserving unloaded sections.
 if(!body.document||typeof body.document!=='object'||Array.isArray(body.document))throw new CatalogError('بيانات المسودة غير صالحة');
 const document=checkedDocument({...state.draft,...body.document},state.draft);
 return Response.json(await commitCatalog('save',body.version,document,actor,String(body.summary||'حفظ تعديلات المسودة')));
}catch(e){return catalogResponseError(e);}}
