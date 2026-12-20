import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';
import seed from '../../data/seed.json' with {type:'json'};
import {handle} from '../../src/lib/shop.mjs';

export default async (request, context) => {
 const store=getStore({name:'rdk-preview-v1',consistency:'strong'});
 const sessions=getStore({name:'rdk-preview-sessions-v1',consistency:'strong'});
 let etag=null;
 const read=async key=>sessions.get(key,{type:'json'});
 const hash=x=>createHash('sha256').update(String(x)).digest('hex');
 const storage={
  async load(){const current=await store.getWithMetadata('catalog',{type:'json'});etag=current?.etag??null;return current?.data??structuredClone(seed)},
  async save(data){const result=await store.setJSON('catalog',data,etag?{onlyIfMatch:etag}:{onlyIfNew:true});if(!result.modified)throw new Error('CATALOG_CONFLICT')},
  getSession: sid=>read('session/'+sid),
  setSession: (sid,s)=>sessions.setJSON('session/'+sid,s),
  deleteSession: sid=>sessions.delete('session/'+sid),
  getAttempts: key=>read('attempt/'+hash(context.ip||key)),
  setAttempts: (key,a)=>sessions.setJSON('attempt/'+hash(context.ip||key),a),
  deleteAttempts: key=>sessions.delete('attempt/'+hash(context.ip||key))
 };
 try{
  const result=await handle(request,storage);
  result.headers.set('X-Robots-Tag','noindex, nofollow');
  return result;
 }catch(error){
  console.error('RDK preview:',error.message);
  return new Response(error.message==='CATALOG_CONFLICT'?'Дані змінилися. Оновіть сторінку і повторіть.':'Тимчасова помилка тестового магазину.',{status:error.message==='CATALOG_CONFLICT'?409:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
 }
};
export const config={preferStatic:false,path:['/','/catalog','/business','/cart','/checkout','/cart/*','/business/*','/admin','/admin/*','/products/*','/aromas/*','/collections/*','/candles','/diffusers','/room-sprays','/sachets','/sitemap.xml','/robots.txt']};
