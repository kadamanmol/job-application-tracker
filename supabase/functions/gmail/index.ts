import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { nextBatch } from './engine.mjs';

function env(name:string){
 const value=Deno.env.get(name);
 if(!value)throw Error('Missing configuration');
 return value;
}
function appSite(){
 try{
  const url=new URL(env('APP_URL'));
  if(url.protocol!=='https:'||url.username||url.password||/[?#]/.test(url.href))return null;
  return url;
 }catch{return null}
}
function credentialsReady(){
 try{
  return !!env('GMAIL_CLIENT_ID').trim() && !!env('GMAIL_CLIENT_SECRET').trim()
   && unb64(env('GMAIL_TOKEN_KEY')).length===32;
 }catch{return false}
}
const site=appSite();
const base=env('SUPABASE_URL');
const callback=base+'/functions/v1/gmail';
const scope='https://www.googleapis.com/auth/gmail.readonly';
const admin=createClient(base,env('SUPABASE_SERVICE_ROLE_KEY'),{
 auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
});
const requests=()=>admin.from('gmail_oauth_requests');
const connections=()=>admin.from('gmail_connections');
const headers:Record<string,string>={
 'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
 'Cache-Control':'no-store','Referrer-Policy':'no-referrer'
};
if(site)headers['Access-Control-Allow-Origin']=site.origin;
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
const utf8=new TextEncoder();
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes));
const unb64=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const url64=(bytes:Uint8Array)=>b64(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const random=()=>url64(crypto.getRandomValues(new Uint8Array(32)));
const digest=async(s:string)=>url64(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(s))));
const key=()=>crypto.subtle.importKey('raw',unb64(env('GMAIL_TOKEN_KEY')),'AES-GCM',false,['encrypt','decrypt']);
const configured=credentialsReady();
const unavailable=()=>json({error:'Gmail is not configured'},503);
async function seal(owner:string,value:string){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode(owner)},await key(),utf8.encode(value));
 return b64(iv)+'.'+b64(new Uint8Array(data));
}
async function unseal(owner:string,value:string){
 const [iv,body]=value.split('.');
 return new TextDecoder().decode(await crypto.subtle.decrypt({
  name:'AES-GCM',iv:unb64(iv),additionalData:utf8.encode(owner)
 },await key(),unb64(body)));
}
async function tokens(fields:Record<string,string>){
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',
  body:new URLSearchParams({...fields,client_id:env('GMAIL_CLIENT_ID'),client_secret:env('GMAIL_CLIENT_SECRET')}),
  signal:AbortSignal.timeout(12000)});
 const result=await r.json();
 if(!r.ok||!result.access_token)throw Error('Authorization expired');
 return result;
}
function reader(access:string){
 return async(path:string)=>{
  const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{
   headers:{Authorization:'Bearer '+access},signal:AbortSignal.timeout(12000)
  });
  if(r.status===404||(r.status===400&&path.includes('pageToken=')))return null;
  if(!r.ok)throw Error('Gmail unavailable');
  return r.json();
 };
}
async function begin(owner:string,email:string){
 const state=random(),verifier=random();
 const result=await requests().upsert({owner,state_hash:await digest(state),verifier,
  expires_at:new Date(Date.now()+600000).toISOString()});
 if(result.error)throw Error('Request unavailable');
 const q=new URLSearchParams({
  client_id:env('GMAIL_CLIENT_ID'),redirect_uri:callback,response_type:'code',
  scope,state,access_type:'offline',prompt:'consent',login_hint:email,
  code_challenge:await digest(verifier),code_challenge_method:'S256'
 });
 return json({url:'https://accounts.google.com/o/oauth2/v2/auth?'+q});
}
async function finish(params:URLSearchParams){
 const state=params.get('state');
 if(!state||state.length!==43)return false;
 const {data:req,error}=await requests().delete().eq('state_hash',await digest(state))
  .gt('expires_at',new Date().toISOString()).select('owner,verifier').maybeSingle();
 const code=params.get('code');
 if(error||!req||!code||params.has('error'))return false;
 const identity=await admin.auth.admin.getUserById(req.owner);
 const student=identity.data?.user;
 if(identity.error||!student?.email_confirmed_at||!student.email)return false;
 const grant=await tokens({code,code_verifier:req.verifier,redirect_uri:callback,grant_type:'authorization_code'});
 if(!grant.refresh_token||!grant.scope?.split(' ').includes(scope))return false;
 const profile=await reader(grant.access_token)('profile');
 if(!profile?.historyId||profile.emailAddress.toLowerCase()!==student.email.toLowerCase())return false;
 const added=await connections().insert({owner:req.owner,secret:await seal(req.owner,grant.refresh_token),
  cutoff:Date.now(),cursor:{history:profile.historyId}});
 return !added.error;
}
async function disconnect(owner:string,record:{secret:string,version:string}|null){
 if((await requests().delete().eq('owner',owner)).error)throw Error('Retry');
 if(!record)return json({connected:false});
 const removed=await connections().delete().eq('owner',owner).eq('version',record.version).select('owner').single();
 if(removed.error)throw Error('Retry');
 let revoked=false;
 try{
  const token=await unseal(owner,record.secret);
  revoked=(await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',
   body:new URLSearchParams({token}),signal:AbortSignal.timeout(8000)})).ok;
 }catch{ /* Local removal succeeded. Provide explicit revocation instructions. */ }
 return json({connected:false,revoked});
}
async function handle(req:Request){
 const jwt=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
 if(!jwt)return json({error:'Sign in'},401);
 const verified=await admin.auth.getUser(jwt);
 const user=verified.data?.user;
 if(verified.error||!user?.email_confirmed_at||!user.email||user.is_anonymous)return json({error:'Sign in'},401);
 const owner=user.id;
 const body=await req.json();
 if(body.owner!==owner)return json({error:'Account changed'},403);
 const {data:row,error}=await connections().select('*').eq('owner',owner).maybeSingle();
 if(error)throw Error('Storage unavailable');
 if(body.action==='status')return json({connected:!!row,lastSync:row?.last_sync,configured});
 if(body.action==='disconnect')return disconnect(owner,row);
 if(!configured)return unavailable();
 if(body.action==='connect'&&!row)return begin(owner,user.email);
 if(!row)return json({error:'Connect first'},409);
 if(body.action==='ack'&&typeof body.ticket==='string'&&row.pending===body.ticket){
  const ack=await connections().update({cursor:row.next_cursor,version:crypto.randomUUID(),
   pending:null,next_cursor:null,last_sync:new Date().toISOString()})
   .eq('owner',owner).eq('version',row.version).eq('pending',body.ticket).select('owner').single();
  if(ack.error)return json({error:'Refresh and retry'},409);
  return json({connected:true});
 }
 if(body.action!=='sync')return json({error:'Invalid request'},400);
 const token=await tokens({refresh_token:await unseal(owner,row.secret),grant_type:'refresh_token'});
 const get=reader(token.access_token);
 const profile=await get('profile');
 if(profile?.emailAddress?.toLowerCase()!==user.email.toLowerCase())return json({error:'Reconnect'},403);
 const mailbox=await digest(owner+'|'+user.email.toLowerCase());
 const batch=await nextBatch(row.cursor,Number(row.cutoff),mailbox,get);
 const ticket=crypto.randomUUID();
 const staged=await connections().update({pending:ticket,next_cursor:batch.next,version:crypto.randomUUID()})
  .eq('owner',owner).eq('version',row.version).select('owner').single();
 if(staged.error)return json({error:'Refresh and retry'},409);
 return json({messages:batch.messages,ticket,more:batch.more});
}
Deno.serve(async(req:Request)=>{
 if(!site)return unavailable();
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
 if(req.method==='GET'){
  if(!configured)return unavailable();
  let ok=false;
  try{ok=await finish(new URL(req.url).searchParams)}catch{ /* Never log credentials. */ }
  return new Response(null,{status:303,headers:{...headers,Location:site.href+'?gmail='+(ok?'connected':'failed')}});
 }
 if(req.method!=='POST'||req.headers.get('origin')!==site.origin)return json({error:'Forbidden'},403);
 try{return await handle(req)}catch{return json({error:'Gmail unavailable'},502)}
});
