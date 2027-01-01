"use strict";
async function gmailRequest(ctx,action,ticket){
 if(!current(ctx)||!ctx.owner||phase!=='private')throw Error('Sign in before connecting Gmail.');
 const {data,error}=await ctx.client.functions.invoke('gmail',{body:{action,owner:ctx.owner,ticket}});
 if(!current(ctx))throw Error('Session changed.');
 if(error||!data)throw Error('Gmail is unavailable. Retry or reconnect your mailbox.');
 return data;
}
function gmailPanel(){
 if(!session)return '<small>Sign in to connect Gmail. Sample workspaces never read email.</small>';
 const ctx=workspaceContext();
 Promise.resolve().then(()=>gmailStatus(ctx));
 return '<section class="panel pad"><h3>Gmail</h3><div id="gmail-state" aria-live="polite">Checking connection…</div></section>';
}
async function gmailStatus(ctx,note=''){
 const box=$('gmail-state');
 if(!box||!current(ctx))return;
 try{
  const result=await gmailRequest(ctx,'status');
  if(!current(ctx)||box!==$('gmail-state'))return;
  if(!result.connected)pollEpoch=-1;
  if(result.configured===false){
   pollEpoch=-1;
   box.innerHTML='<p>Gmail setup is incomplete. You can still track applications manually.</p>'+
    (result.connected?btn('gmailDisconnect','Disconnect'):'')+btn('gmailStatus','Check again');
   return;
  }
  const synced=result.lastSync?'Last checked '+new Date(result.lastSync).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST':'Ready for first sync';
  box.innerHTML=(result.connected?'<p>Read-only · '+e(session.email)+' · '+e(synced)+'</p><div class="flex">'+
   btn('gmailSync','Sync new mail','primary')+btn('gmailDisconnect','Disconnect')+
   btn('gmailToggle',pollEpoch===epoch?'Stop automatic checks':'Check every 5 minutes')+
   '<small>Automatic checks run in this tab while it is open and visible. They stop on refresh or sign-out.</small>'+'</div>':
   '<p>Optional read-only access for new recruitment updates.</p>'+btn('gmailConnect','Connect Gmail'))+
   (note?'<p>'+e(note)+'</p>':'');
 }catch{
  if(current(ctx))box.innerHTML='<p>Gmail service unavailable. Manual tracking still works.</p>'+btn('gmailStatus','Retry');
 }
}
extensions.actions.gmailStatus=()=>gmailStatus(workspaceContext());
extensions.actions.gmailConnect=()=>ask('gmailConsent','Connect Gmail?',
 'Use your signed-in Google account. Read-only permission covers your entire mailbox. Sync checks new messages after connection, including unrelated mail, for recruitment updates. Selected updates are stored in your workspace. No emails will be sent.');
extensions.actions.gmailConsent=async()=>{
 const ctx=workspaceContext();
 const {url}=await gmailRequest(ctx,'connect');
 requireCurrent(ctx);
 const endpoint=new URL(url);
 if(endpoint.origin!=='https://accounts.google.com'||endpoint.pathname!=='/o/oauth2/v2/auth')throw Error('Invalid consent link.');
 location.assign(endpoint.href);
};
extensions.actions.gmailSync=()=>syncBatch(false);
async function syncBatch(automatic){
 const ctx=workspaceContext();
 const {messages,ticket,more}=await gmailRequest(ctx,'sync');
 requireCurrent(ctx);
 if(!Array.isArray(messages)||!ticket)throw Error('Invalid sync batch.');
 if(automatic&&!pollAllowed())return;
 if(messages.length)await importGmail(messages,ctx,automatic);
 if(!current(ctx))return;
 await gmailRequest(ctx,'ack',ticket);
 await gmailStatus(ctx,more?'More mail is available. Sync again to continue.':'New mail checked.');
};
extensions.actions.gmailDisconnect=()=>ask('gmailRemove','Disconnect Gmail?',
 'Stop importing mail and remove the stored connection. Previously saved updates will remain.');
extensions.actions.gmailRemove=async()=>{
 const ctx=workspaceContext();
 pollEpoch=-1;
 const {revoked}=await gmailRequest(ctx,'disconnect');
 if(!current(ctx))return;
 $('dialog').close();
 await gmailStatus(ctx,revoked===false?'Disconnected. Remove the remaining grant in your Google Account permissions.':'Disconnected.');
};

let pollEpoch=-1,polling=false;
function pollAllowed(){
 return pollEpoch===epoch&&phase==='private'&&!document.hidden&&!busy&&!$('dialog').open&&
        !document.activeElement?.matches?.('input,textarea,select,[contenteditable]');
}
extensions.actions.gmailToggle=()=>{
 pollEpoch=pollEpoch===epoch?-1:epoch;
 return gmailStatus(workspaceContext(),pollEpoch===epoch?'Automatic checks enabled for this tab.':'Automatic checks stopped.');
};
async function checkMailbox(){
 if(polling||!pollAllowed())return;
 polling=true;
 const ticket=epoch;
 try{await syncBatch(true)}
 catch{
  if(ticket===epoch){
   pollEpoch=-1;
   flash('Automatic Gmail checks paused. Retry in Needs review.');
   await gmailStatus(workspaceContext(),'Automatic checks paused. Retry the sync.');
  }
 }finally{polling=false}
}
if(typeof window.setInterval==='function')window.setInterval(checkMailbox,300000);

async function importGmail(messages,ctx,automatic=false){
 requireCurrent(ctx);
 if(!ctx.owner||phase!=='private')throw Error('Sign in first.');
 const next=structuredClone(state);
 let updates=0,review=0;
 const at=stamp();
 for(const raw of [...messages].sort((a,b)=>Date.parse(a.receivedAt)-Date.parse(b.receivedAt))){
  if(typeof raw.id!=='string'||!raw.id.startsWith('gmail:'))throw Error('Invalid Gmail message.');
  const result=ingestRecruitment(next,raw,at);
  if(result==='Application updated')updates++;
  if(result==='Needs review')review++;
 }
 if(!updates&&!review)return;
 if(automatic){
  if(!pollAllowed())throw Error('Workspace changed.');
  busy=true;
 }
 try{await save(next,updates+' application updates · '+review+' messages to review',ctx)}
 finally{if(automatic&&current(ctx))busy=false}
}
