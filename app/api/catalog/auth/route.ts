import { NextResponse,type NextRequest } from 'next/server';
import {createAdminSessionToken,verifyAdminPassword,ADMIN_SESSION_COOKIE} from '@/lib/admin-auth';
import {CATALOG_COOKIE,CATALOG_HR_COOKIE,hrClient,hrActor,catalogActor,catalogClient,requireOrigin,catalogResponseError,CatalogError} from '@/lib/catalog-server';
const options={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/',maxAge:60*60};
const attempts=new Map<string,{count:number;until:number}>();
export async function GET(r:NextRequest){try{const actor=await catalogActor(r);return Response.json({actor},{status:actor?200:401,headers:{'Cache-Control':'no-store'}});}catch(e){return catalogResponseError(e);}}
export async function POST(r:NextRequest){try{
 requireOrigin(r);const ip=r.headers.get('x-forwarded-for')?.split(',')[0]||'local';const now=Date.now();const attempt=attempts.get(ip);
 if(attempt&&attempt.until>now&&attempt.count>=8)throw new CatalogError('محاولات كثيرة. انتظر عشر دقائق.',429);
 const a=attempt&&attempt.until>now?attempt:{count:0,until:now+600000};a.count++;attempts.set(ip,a);
 if(attempts.size>1000)for(const [key,value]of attempts)if(value.until<now)attempts.delete(key);
 const {email,identifier,password,source,resumeActorId}=await r.json();if(typeof password!=='string'||password.length>300)throw new CatalogError('بيانات الدخول غير صالحة',401);
 const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
 if(source==='hr'){
  const name=String(identifier||email||'').trim().toLowerCase();if(!name||name.length>200)throw new CatalogError('اكتب اسم مستخدم HR أو البريد الإلكتروني',401);
  const {data,error}=await hrClient().auth.signInWithPassword({email:name.includes('@')?name:name+'@qararah.test',password});
  if(error||!data.session)throw new CatalogError('راجع اسم مستخدم HR وكلمة المرور',401);
  const actor=await hrActor(data.session.access_token);
  if(!actor)throw new CatalogError('حساب HR صحيح، لكنه غير مخول لإدارة الكتالوج. تواصل مع الإدارة.',403);
  if(resumeActorId&&resumeActorId!==actor.id)throw new CatalogError('ادخل بنفس الحساب الذي بدأت به لحماية تعديلاتك المفتوحة.',403);
  response.cookies.set(CATALOG_HR_COOKIE,data.session.access_token,{...options,maxAge:data.session.expires_in});
  response.cookies.set(CATALOG_COOKIE,'',{...options,maxAge:0});response.cookies.set(ADMIN_SESSION_COOKIE,'',{...options,maxAge:0});
  attempts.delete(ip);return response;
 }
 response.cookies.set(CATALOG_HR_COOKIE,'',{...options,maxAge:0});
 if(!email){if(!verifyAdminPassword(password))throw new CatalogError('بيانات الدخول غير صحيحة',401);if(resumeActorId&&resumeActorId!=='legacy-manager')throw new CatalogError('ادخل بنفس حساب HR الذي بدأت به لحماية تعديلاتك المفتوحة.',403);const token=createAdminSessionToken();if(!token)throw new CatalogError('الدخول غير مهيأ',503);response.cookies.set(ADMIN_SESSION_COOKIE,token,{...options,maxAge:8*60*60});}
 else{
  const db=catalogClient();const {data,error}=await db.auth.signInWithPassword({email:String(email),password});
  if(error||!data.user||!data.session)throw new CatalogError('بيانات الدخول غير صحيحة',401);
  const {data:role}=await catalogClient().from('catalog_admin_users').select('active').eq('user_id',data.user.id).maybeSingle();
  if(!role?.active)throw new CatalogError('الحساب غير مخول لإدارة الكتالوج',403);
  if(resumeActorId&&resumeActorId!==data.user.id)throw new CatalogError('ادخل بنفس الحساب الذي بدأت به لحماية تعديلاتك المفتوحة.',403);
  response.cookies.set(CATALOG_COOKIE,data.session.access_token,{...options,maxAge:data.session.expires_in});response.cookies.set(ADMIN_SESSION_COOKIE,'',{...options,maxAge:0});
 }
 attempts.delete(ip);return response;
}catch(e){return catalogResponseError(e);}}
export async function DELETE(r:NextRequest){try{requireOrigin(r);const response=NextResponse.json({ok:true});response.cookies.set(CATALOG_HR_COOKIE,'',{...options,maxAge:0});response.cookies.set(CATALOG_COOKIE,'',{...options,maxAge:0});response.cookies.set(ADMIN_SESSION_COOKIE,'',{...options,maxAge:0});return response;}catch(e){return catalogResponseError(e);}}
