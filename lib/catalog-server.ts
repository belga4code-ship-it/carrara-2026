import { createClient } from '@supabase/supabase-js';
import { type NextRequest } from 'next/server';
import seed from '@/data/catalog-seed.json';
import { ADMIN_SESSION_COOKIE,verifyAdminSession } from '@/lib/admin-auth';
import { type CatalogDocument,validateCatalog } from '@/lib/catalog-model';
import {unstable_cache,revalidateTag} from 'next/cache';

export const catalogSeed=seed as unknown as CatalogDocument;
export const CATALOG_COOKIE='catalog_access';
export const CATALOG_HR_COOKIE='catalog_hr_session';
export type CatalogActor={id:string;name:string;role:'editor'|'publisher'|'admin'};
export class CatalogError extends Error {constructor(message:string,public status=400){super(message);}}
export function catalogClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new CatalogError('إعداد Supabase غير مكتمل على الخادم',503);
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store',signal:AbortSignal.timeout(15000)})}});
}
export function hrClient(token?:string){
 const url=process.env.CATALOG_HR_SUPABASE_URL,key=process.env.CATALOG_HR_SUPABASE_KEY;
 if(!url||!key)throw new CatalogError('ربط حسابات HR غير مهيأ على الخادم',503);
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{...(token?{headers:{Authorization:'Bearer '+token}}:{}),fetch:(input,init)=>fetch(input,{...init,cache:'no-store',signal:AbortSignal.timeout(15000)})}});
}
export async function hrActor(token:string):Promise<CatalogActor|null>{
 const db=hrClient(token);const {data:{user},error}=await db.auth.getUser(token);if(error||!user)return null;
 const [{data:profile,error:profileError},{data:grant,error:grantError}]=await Promise.all([
  db.from('profiles').select('id,full_name,role,user_roles').eq('id',user.id).maybeSingle(),
  catalogClient().from('catalog_hr_access').select('role,active').eq('user_id',user.id).maybeSingle()
 ]);
 if(profileError||!profile)return null;
 if(grantError)throw new CatalogError('تعذر التحقق من صلاحية حساب HR',503);
 if(grant?.active===false)return null;
 const isAdmin=profile.role==='admin'||profile.user_roles?.includes('admin');
 const role=grant?.role||(isAdmin?'admin':null);if(!role)return null;
 return {id:'hr:'+user.id,name:profile.full_name,role};
}
export function requireOrigin(request:NextRequest){
 const origin=request.headers.get('origin');
 // Next may normalize nextUrl to the bind address behind a proxy or in dev.
 // Compare the browser Origin with the actual request Host, never a forwarded host.
 let allowed=false;
 try {const source=new URL(origin||'');allowed=['http:','https:'].includes(source.protocol)&&source.host===(request.headers.get('host')||request.nextUrl.host);}catch{}
 if(!allowed)throw new CatalogError('مصدر الطلب غير مسموح',403);
}
export async function catalogActor(request:NextRequest):Promise<CatalogActor|null>{
 const hrToken=request.cookies.get(CATALOG_HR_COOKIE)?.value;if(hrToken)return hrActor(hrToken);
 // The existing manager account remains available during the migration.
 if(verifyAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value))return {id:'legacy-manager',name:'الإدارة الرئيسية (الحساب الحالي)',role:'admin'};
 const token=request.cookies.get(CATALOG_COOKIE)?.value;if(!token)return null;
 const db=catalogClient();const {data:{user},error}=await db.auth.getUser(token);if(error||!user)return null;
 const {data:role}=await db.from('catalog_admin_users').select('role,display_name,active').eq('user_id',user.id).maybeSingle();
 if(!role?.active||!['editor','publisher','admin'].includes(role.role))return null;
 return {id:user.id,name:role.display_name,role:role.role};
}
export async function requireCatalogActor(request:NextRequest,publish=false){
 const actor=await catalogActor(request);if(!actor)throw new CatalogError('يلزم تسجيل الدخول',401);
 if(publish&&actor.role==='editor')throw new CatalogError('اعتماد النشر متاح للمدير والناشر فقط',403);
 return actor;
}
export async function catalogState(){
 const db=catalogClient();const {data,error}=await db.from('catalog_state').select('*').eq('id','main').maybeSingle();
 if(error){if(error.code==='PGRST205'||error.code==='42P01')return null;throw new CatalogError('تعذر قراءة قاعدة بيانات الكتالوج. حاول مجددًا.',503);}
 return data as {draft:CatalogDocument;published:CatalogDocument;version:number;published_version:number;updated_at:string}|null;
}
// Only published data enters this shared cache. Drafts and permissions never do.
export const publishedCatalog=unstable_cache(async()=>{
 const {data,error}=await catalogClient().from('catalog_state').select('published,published_version').eq('id','main').maybeSingle();
 if(error)throw new CatalogError('تعذر قراءة الكتالوج المنشور',503);
 return data as {published:CatalogDocument;published_version:number}|null;
},['qararah-published-catalog-v1'],{tags:['qararah-catalog'],revalidate:60});
export async function commitCatalog(action:string,version:number,document:CatalogDocument,actor:CatalogActor,summary:string){
 const {data,error}=await catalogClient().rpc('catalog_commit',{p_action:action,p_expected:version,p_document:document,p_actor_id:actor.id,p_actor_name:actor.name,p_summary:summary.slice(0,500)});
 if(error){if(error.message.includes('CONFLICT'))throw new CatalogError('عدّل مستخدم آخر الكتالوج. احتفظ بنسختك ثم حدّث البيانات قبل الحفظ.',409);throw new CatalogError('تعذر حفظ التعديلات في قاعدة البيانات',503);}
 if(action==='publish'||action==='initialize')revalidateTag('qararah-catalog',{expire:0});
 return data;
}
export function checkedDocument(raw:unknown,previous?:CatalogDocument){
 const document=raw as CatalogDocument;const errors=validateCatalog(document,previous);if(errors.length)throw new CatalogError(errors.join('\n'));
 // Preserve prior image references for administrators when the main image changes.
 for(const p of document.products){const old=previous?.products.find(x=>x.id===p.id);if(old)p.archivedImages=[...new Set([...(Array.isArray(old.archivedImages)?old.archivedImages:[]),...old.images.filter(x=>!p.images.includes(x))])];}
 return document;
}
export function catalogResponseError(error:unknown){return Response.json({error:error instanceof CatalogError?error.message:'تعذرت العملية، حاول مجددًا'},{status:error instanceof CatalogError?error.status:500,headers:{'Cache-Control':'no-store'}});}
