"use strict";

// Only the verified identity owns a workspace. A role profile never changes ownership.
let session=null,db=null,revision=0,busy=false;
let epoch=0,phase='initial',expectedOwner=null;
function workspaceContext(){
 return {epoch,client:db,owner:session?.id,revision};
}
function current(c){
 return c.epoch===epoch && c.client===db && c.owner===session?.id;
}
function requireCurrent(c){
 if(!current(c)||!['private','demo'].includes(phase))throw Error('Session changed.');
 if(c.revision!==revision)throw Error('Workspace changed. Please retry.');
}
function resetWorkspace(nextPhase){
 epoch++;phase=nextPhase;expectedOwner=null;busy=false;
 if(typeof leaveScreen==='function')leaveScreen();
 leaveScreen=null;session=null;revision=0;state=empty();
 page='Applications';view='Table';filter='All statuses';query='';selectedRole=undefined;
 mode='Sample data';month=indiaDay().slice(0,7);
 clearTimeout(timer);$('toast').textContent='';
 $('dialog').close();$('dialog').innerHTML='';$('dialog').removeAttribute('aria-busy');
 $('nav').innerHTML='';$('main').innerHTML='';$('main').removeAttribute('aria-busy');
 document.body.classList.toggle('auth-screen',true);
}
function landing(message='',nextPhase='signedOut'){
 resetWorkspace(nextPhase);
 drawSignIn({available:Boolean(db),loading:['checking','leaving'].includes(phase),message,locked:phase==='locked'});
}
function showWorkspace(){
 document.body.classList.toggle('auth-screen',false);
 render();
}
function sampleWorkspace(){
 resetWorkspace('demo');state=sample(indiaDay());showWorkspace();
}
function validConfig(settings,protocol){
 return protocol==='https:' && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(settings.url)
  && /^sb_publishable_[a-zA-Z0-9_-]+$/.test(settings.key);
}
function consumeCallback(url,replace){
 const params=url.searchParams,hash=new URLSearchParams(url.hash.slice(1));
 const code=params.get('code');
 const denied=['error','error_code','error_description','access_token','refresh_token'].some(k=>params.has(k)||hash.has(k));
 if(denied||params.has('code')){
  const invalid=denied||params.getAll('code').length!==1||!code;
  replace(url.pathname);
  if(invalid)throw Error('Authorization incomplete.');
 }
 return code;
}
async function readWorkspace(client,owner,check){
 const read=()=>client.from('tracker_workspaces').select('owner,revision,data').eq('owner',owner).maybeSingle();
 let row=await read();check();
 if(row.error)throw Error('Workspace unavailable.');
 if(!row.data){
  const created=await client.from('tracker_workspaces').insert({owner,data:empty()});check();
  // Another tab may already have created the workspace. Never upsert initial data.
  if(created.error&&created.error.code!=='23505')throw Error('Workspace unavailable.');
  row=await read();check();
 }
 const data=row.data;
 if(row.error||!data||data.owner!==owner||!Number.isInteger(data.revision)||data.revision<0||
   !['jobs','resumes','queue','seen'].every(k=>Array.isArray(data.data?.[k])))throw Error('Invalid workspace.');
 return data;
}
function identityChanged(event,next){
 if(!['private','checking'].includes(phase))return;
 if(event==='SIGNED_OUT'||event==='USER_DELETED'||
   (expectedOwner&&event!=='INITIAL_SESSION'&&expectedOwner!==next?.user?.id)){
  landing('Your session changed. Check your account to continue.');
 }
}
async function restore(client,code,ticket){
 const check=()=>{if(ticket!==epoch||client!==db)throw Error('Session changed.')};
 let exchangedId;
 if(code){
  const result=await client.auth.exchangeCodeForSession(code);check();
  exchangedId=result.data?.session?.user?.id;
  if(result.error||!exchangedId)throw Error('Sign-in failed.');
 }
 const cached=await client.auth.getSession();check();
 const id=cached.data?.session?.user?.id;
 if(cached.error||(code&&id!==exchangedId))throw Error('Session invalid.');
 if(!id)return landing();
 expectedOwner=id;
 const verified=await client.auth.getUser();check();
 const user=verified.data?.user;
 if(verified.error||user?.id!==id)throw Error('Session invalid.');
 const row=await readWorkspace(client,id,check);check();
 const latest=await client.auth.getSession();check();
 if(latest.error||latest.data?.session?.user?.id!==id)throw Error('Account changed.');
 session={id,email:user.email||''};
 state=row.data;revision=row.revision;mode=session.email||'My applications';
 phase='private';
 const result=window.location?.href?new URL(window.location.href).searchParams.get('gmail'):null;
 if(['connected','failed'].includes(result)){
  history.replaceState(null,'',location.pathname);
  page='Needs review';
 }
 showWorkspace();
 if(result==='failed')flash('Gmail connection could not be completed. Check the account and try again.');
}
async function start(){
 // The trial URL never restores a login or initializes a cloud client.
 if(location.search==='?trial=1'&&!location.hash){
  phase='signedOut';startTrial();return;
 }
 landing('','checking');
 const ticket=epoch;
 try{
  let code,canceled=false;
  try{code=consumeCallback(new URL(location.href),path=>history.replaceState(null,'',path))}
  catch{canceled=true}
  if(!authConfig.url&&!authConfig.key&&!code&&!canceled)return landing();
  if(!validConfig(authConfig,location.protocol))return landing('Cloud sign-in needs a configured HTTPS site.');
  const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.4');
  if(epoch!==ticket)return;
  db=createClient(authConfig.url,authConfig.key,{auth:{
   flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false
  }});
  db.auth.onAuthStateChange(identityChanged);
  if(canceled)return landing('Sign-in was canceled or incomplete. Please try again.');
  await restore(db,code,ticket);
 }catch{
  if(ticket===epoch)landing('We could not open your account. Retry or explore the sample workspace.');
 }
}
async function signIn(){
 if(!db||phase!=='signedOut')return;
 const ticket=epoch;
 try{
  const result=await db.auth.signInWithOAuth({provider:'google',options:{
   redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}
  }});
  if(result.error)throw Error();
 }catch{
  if(ticket===epoch)landing('Google sign-in could not start. Please try again.');
 }
}
async function signOut(){
 if(!db||!['private','locked'].includes(phase))return;
 landing('','leaving');
 const ticket=epoch;
 try{
  const result=await db.auth.signOut({scope:'local'});
  if(result.error)throw Error();
  if(ticket===epoch)landing();
 }catch{
  if(ticket===epoch)landing('Sign-out could not be confirmed. Reconnect and retry before leaving this device.','locked');
 }
}
function workspace(){
 const summary=session?'Signed in as '+e(session.email||'a student')+'. Changes are saved in your private workspace.':
  'This temporary workspace resets on refresh. Use fictional information only.';
 modal('Workspace setup','<div class="stack"><p>'+summary+'</p><small>Manage Gmail separately in Needs review.</small>'+
 btn('manageVersions','Manage resume storage')+(session?btn('logout','Sign out of this browser'):btn('blank','Start empty')+btn('samples','Load sample records')+
 btn('exitDemo','Leave sample workspace','primary'))+'</div>');
}
function authAction(a){
 if(a==='logout')return signOut();
 if(a==='login')return signIn();
 if(a==='authRetry'&&phase==='signedOut')return location.reload();
 if(a==='demo'&&phase==='signedOut')return sampleWorkspace();
 if(a==='exitDemo'&&phase==='demo')return ask('exitDemoOK','Leave sample workspace?','Your temporary changes will be cleared.');
 if(a==='exitDemoOK'&&phase==='demo')return landing();
}
