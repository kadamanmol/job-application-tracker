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
 queueMicrotask(()=>gmailStatus(ctx));
 return '<section class="panel pad"><h3>Gmail</h3><div id="gmail-state" aria-live="polite">Checking connection…</div></section>';
}
async function gmailStatus(ctx,note=''){
 const box=$('gmail-state');
 if(!box||!current(ctx))return;
 try{
  const result=await gmailRequest(ctx,'status');
  if(!current(ctx)||box!==$('gmail-state'))return;
  const synced=result.lastSync?'Last checked '+new Date(result.lastSync).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST':'Ready for first sync';
  box.innerHTML=(result.connected?'<p>Read-only · '+e(session.email)+' · '+e(synced)+'</p><div class="flex">'+
   btn('gmailSync','Sync new mail','primary')+btn('gmailDisconnect','Disconnect')+'</div>':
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
extensions.actions.gmailSync=async()=>{
 const ctx=workspaceContext();
 const {messages,ticket,more}=await gmailRequest(ctx,'sync');
 requireCurrent(ctx);
 if(!Array.isArray(messages)||!ticket)throw Error('Invalid sync batch.');
 if(messages.length)await importGmail(messages,ctx);
 if(!current(ctx))return;
 await gmailRequest(ctx,'ack',ticket);
 await gmailStatus(ctx,more?'More mail is available. Sync again to continue.':'New mail checked.');
};
extensions.actions.gmailDisconnect=()=>ask('gmailRemove','Disconnect Gmail?',
 'Stop importing mail and remove the stored connection. Previously saved updates will remain.');
extensions.actions.gmailRemove=async()=>{
 const ctx=workspaceContext();
 const {revoked}=await gmailRequest(ctx,'disconnect');
 if(!current(ctx))return;
 $('dialog').close();
 await gmailStatus(ctx,revoked===false?'Disconnected. Remove the remaining grant in your Google Account permissions.':'Disconnected.');
};
