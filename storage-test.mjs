import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from './storage.mjs';
test('Firestore conditional writes prevent lost updates',async()=>{
 let doc=null,version=0,conflicts=0;
 const request=async(url,options)=>{
  if(options.method==='GET'){const value=doc?structuredClone(doc):{error:{status:'NOT_FOUND'}};return new Response(JSON.stringify(value),{status:doc?200:404})}
  const params=new URL(url).searchParams;
  if(doc?params.get('currentDocument.updateTime')!==doc.updateTime:params.get('currentDocument.exists')!=='false'){
   conflicts++;return new Response(JSON.stringify({error:{status:'FAILED_PRECONDITION'}}),{status:412});
  }
  doc={...JSON.parse(options.body),updateTime:'version-'+(++version)};
  return new Response(JSON.stringify(doc),{status:200});
 };
 const first=createStore({seed:[],dir:'/tmp',projectId:'mock',request}),second=createStore({seed:[],dir:'/tmp',projectId:'mock',request});
 const add=id=>s=>{s.events.push({id});return {changed:true,body:id}};
 await Promise.all([first.mutate(add('a')),second.mutate(add('b'))]);
 assert.deepEqual((await first.read()).events.map(x=>x.id).sort(),['a','b']);
 assert.ok(conflicts>=1);
 const limit=id=>s=>{if(s.users.lastSpot)return {changed:false,status:409};s.users.lastSpot=id;return {changed:true,status:200}};
 const r=await Promise.all([first.mutate(limit('a')),second.mutate(limit('b'))]);assert.deepEqual(r.map(x=>x.status).sort(),[200,409]);
});
