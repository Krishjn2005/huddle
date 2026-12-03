import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore,createFederatedTokenProvider} from './storage.mjs';
test('Firestore conditional writes prevent lost updates',async()=>{
 let doc=null,version=0,conflicts=0;
 const request=async(url,options)=>{
  if(options.method==='GET'){const value=doc?structuredClone(doc):{error:{status:'NOT_FOUND'}};return new Response(JSON.stringify(value),{status:doc?200:404})}
  const params=new URL(url).searchParams;
  if(doc?options.method!=='PATCH'||params.get('currentDocument.updateTime')!==doc.updateTime:options.method!=='POST'||params.get('documentId')!=='state'){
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

test('OIDC exchange and service account impersonation use short-lived credentials',async()=>{
 const calls=[];
 const http=async(url,options)=>{
  calls.push({url,options});
  return new Response(JSON.stringify(calls.length===1?{access_token:'fake-federated'}:{accessToken:'fake-database',expireTime:new Date(Date.now()+900000).toISOString()}),{status:200});
 };
 const provider=createFederatedTokenProvider({audience:'//iam.googleapis.com/projects/123/locations/global/workloadIdentityPools/vercel/providers/vercel',serviceAccount:'test@example.iam.gserviceaccount.com',getOidcToken:()=> 'fake-oidc',http});
 assert.equal(await provider(),'fake-database');
 assert.equal(await provider(),'fake-database');
 assert.equal(calls.length,2);
 assert.equal(JSON.parse(calls[0].options.body).subjectToken,'fake-oidc');
 assert.equal(calls[1].options.headers.Authorization,'Bearer fake-federated');
 assert.deepEqual(JSON.parse(calls[1].options.body).scope,['https://www.googleapis.com/auth/datastore']);
 const missing=createFederatedTokenProvider({audience:'example',serviceAccount:'example',getOidcToken:()=>undefined,http});
 await assert.rejects(missing,/OIDC token missing/);
});

test('database permission failures expose a safe diagnostic only',async()=>{const request=async()=>new Response(JSON.stringify({error:{status:'PERMISSION_DENIED',message:'sensitive message',details:[{reason:'IAM_PERMISSION_DENIED'}]}}),{status:403});const store=createStore({seed:[],dir:'/tmp',projectId:'mock',request});await assert.rejects(store.read(),e=>e.message==='Database read failed (403) [PERMISSION_DENIED, IAM_PERMISSION_DENIED]');});

test('first Firestore write creates a named document',async()=>{let created=false;const request=async(url,options)=>{if(options.method==='GET')return new Response(JSON.stringify({error:{status:'NOT_FOUND'}}),{status:404});assert.equal(options.method,'POST');assert.match(url,/\/documents\/huddlePrototype\?documentId=state$/);created=true;return new Response('{}',{status:200});};const store=createStore({seed:[],dir:'/tmp',projectId:'mock',request});await store.mutate(s=>{s.interests.test=['Music'];return {changed:true}});assert.equal(created,true);});
