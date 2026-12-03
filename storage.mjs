import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';

const pause=ms=>new Promise(r=>setTimeout(r,ms));
const knownCodes=new Set(['PERMISSION_DENIED','UNAUTHENTICATED','NOT_FOUND','RESOURCE_EXHAUSTED','FAILED_PRECONDITION','UNAVAILABLE','INVALID_ARGUMENT','INTERNAL','ABORTED','ALREADY_EXISTS','SERVICE_DISABLED','ACCESS_TOKEN_SCOPE_INSUFFICIENT','IAM_PERMISSION_DENIED','invalid_grant','invalid_target','invalid_request','unauthorized_client','access_denied']);
async function failure(stage,r){
 const j=await r.json().catch(()=>({}));
 const code=[j.error?.status,typeof j.error==='string'?j.error:null,...(Array.isArray(j.error?.details)?j.error.details.map(d=>d?.reason):[])].filter(x=>knownCodes.has(x)).join(', ');
 return Error('Database '+stage+' failed ('+r.status+')'+(code?' ['+code+']':''));
}
// Exchange a request-scoped Vercel identity for short-lived, Datastore-scoped credentials.
export function createFederatedTokenProvider({audience,serviceAccount,getOidcToken,http=fetch}){
 let cached;
 return async()=>{
  const subjectToken=getOidcToken();
  if(typeof subjectToken!=='string'||!subjectToken||subjectToken.length>16000)throw Error('Database OIDC token missing');
  if(cached?.subjectToken===subjectToken&&cached.expires>Date.now()+60000)return cached.promise;
  const entry={subjectToken,expires:Date.now()+120000,promise:null};
  entry.promise=(async()=>{
   const exchange=await http('https://sts.googleapis.com/v1/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audience,grantType:'urn:ietf:params:oauth:grant-type:token-exchange',requestedTokenType:'urn:ietf:params:oauth:token-type:access_token',scope:'https://www.googleapis.com/auth/cloud-platform',subjectTokenType:'urn:ietf:params:oauth:token-type:jwt',subjectToken}),signal:AbortSignal.timeout(8000)});
   if(!exchange.ok)throw await failure('identity exchange',exchange);
   const federated=(await exchange.json()).access_token;
   if(typeof federated!=='string'||!federated)throw Error('Database identity exchange returned no token');
   const credentials=await http('https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/'+encodeURIComponent(serviceAccount)+':generateAccessToken',{method:'POST',headers:{Authorization:'Bearer '+federated,'Content-Type':'application/json'},body:JSON.stringify({scope:['https://www.googleapis.com/auth/datastore'],lifetime:'900s'}),signal:AbortSignal.timeout(8000)});
   if(!credentials.ok)throw await failure('service account access',credentials);
   const result=await credentials.json(),expires=Date.parse(result.expireTime);
   if(typeof result.accessToken!=='string'||!result.accessToken||!Number.isFinite(expires)||expires<=Date.now())throw Error('Database credentials unavailable');
   entry.expires=expires;
   return result.accessToken;
  })();
  cached=entry;
  try{return await entry.promise}catch(e){if(cached===entry)cached=undefined;throw e}
 };
}
export function createStore({seed,dir,projectId,request,getOidcToken=()=>undefined}){
 const initial=()=>({events:structuredClone(seed),interests:{},users:{}});
 const validate=s=>{if(!s||!Array.isArray(s.events)||!s.interests||typeof s.interests!=='object')throw Error('Database data is invalid');return s};
 const path=resolve(dir,'state.json');
 let local,queue=Promise.resolve();
 async function readLocal(){
  if(!local){try{local=validate(JSON.parse(await readFile(path,'utf8')))}catch(e){if(e.code!=='ENOENT')throw e;local=initial()}}
  return structuredClone(local);
 }
 let auth;
 const audience=(process.env.FIRESTORE_WIF_AUDIENCE||'').trim(),serviceAccount=(process.env.FIRESTORE_WIF_SERVICE_ACCOUNT||'').trim();
 const wif=audience&&serviceAccount?createFederatedTokenProvider({audience,serviceAccount,getOidcToken}):null;
 async function defaultRequest(url,options){
  if((audience||serviceAccount||process.env.VERCEL)&&!wif&&!process.env.FIRESTORE_SERVICE_ACCOUNT_JSON)throw Error('Database federation configuration incomplete');
  let token;
  if(wif){token=await wif()}else{
  if(!auth){
   const {GoogleAuth}=await import('google-auth-library');
   const raw=process.env.FIRESTORE_SERVICE_ACCOUNT_JSON;
   const credentials=raw?JSON.parse(raw):undefined;
   auth=new GoogleAuth({scopes:['https://www.googleapis.com/auth/datastore'],...(credentials?{credentials}:{})});
  }
  token=await auth.getAccessToken();}
  if(!token)throw Error('Database authentication unavailable');
  return fetch(url,{...options,headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(10000)});
 }
 const call=async(...args)=>{try{return await (request||defaultRequest)(...args)}catch(e){if(/^Database (?:(?:identity exchange|service account access|read|write) failed \(\d{3}\)(?: \[[A-Za-z_, ]+\])?|OIDC token missing|federation configuration incomplete|authentication unavailable|connection or authentication unavailable|identity exchange returned no token|credentials unavailable|version unavailable|data is invalid|prototype storage limit reached|busy; please refresh and retry)$/.test(e.message||''))throw e;throw Error('Database connection or authentication unavailable')}};
 const url='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(projectId||'')+'/databases/(default)/documents/huddlePrototype/state';
 async function snapshot(){
  const r=await call(url,{method:'GET'});
  if(r.status===404){const error=await r.json().catch(()=>({}));if(error.error?.status==='NOT_FOUND')return {state:initial(),version:null};}
  if(!r.ok)throw await failure('read',r);
  const doc=await r.json();
  if(typeof doc.updateTime!=='string')throw Error('Database version unavailable');
  return {state:validate(JSON.parse(doc.fields?.payload?.stringValue||'')),version:doc.updateTime};
 }
 async function mutateRemote(fn){
  for(let i=0;i<5;i++){
   const current=await snapshot(), result=fn(current.state);
   if(!result.changed)return result;
   const payload=JSON.stringify(current.state);
   if(Buffer.byteLength(payload,'utf8')>850000)throw Error('Database prototype storage limit reached');
   // Create the initial document explicitly; use version-checked updates thereafter.
   const target=current.version?url+'?currentDocument.updateTime='+encodeURIComponent(current.version):url.slice(0,url.lastIndexOf('/'))+'?documentId=state';
   const r=await call(target,{method:current.version?'PATCH':'POST',body:JSON.stringify({fields:{payload:{stringValue:payload}}})});
   if(r.ok)return result;
   const e=await r.json().catch(()=>({}));
   if([409,412].includes(r.status)||(current.version&&r.status===404)||['ABORTED','ALREADY_EXISTS','FAILED_PRECONDITION'].includes(e.error?.status)){await pause(30*(i+1));continue}
   const codes=[e.error?.status,...(Array.isArray(e.error?.details)?e.error.details.map(d=>d?.reason):[])].filter(x=>knownCodes.has(x)).join(', ');
   throw Error('Database write failed ('+r.status+')'+(codes?' ['+codes+']':''));
  }
  throw Error('Database busy; please refresh and retry');
 }
 function mutateLocal(fn){
  const task=queue.catch(()=>{}).then(async()=>{
   const next=await readLocal(),result=fn(next);
   if(result.changed){await mkdir(dir,{recursive:true});await writeFile(path+'.tmp',JSON.stringify(next));await rename(path+'.tmp',path);local=next;}
   return result;
  });
  queue=task;return task;
 }
 return {mode:projectId?'firestore':'local',read:projectId?async()=>(await snapshot()).state:readLocal,mutate:projectId?mutateRemote:mutateLocal};
}
