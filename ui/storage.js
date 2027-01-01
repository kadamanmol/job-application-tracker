"use strict";
function resumeInUse(data,id){
 return data.jobs.some(j=>j.resume===id)||(data.tracks||[]).some(t=>t.resume===id);
}
function ownedResumePath(owner,id,path){
 return Boolean(owner)&&/^[a-z0-9-]+$/i.test(id)&&path===owner+'/'+id+'.pdf';
}
function retireVersion(data,id,owner){
 const record=data.resumes.find(r=>r.id===id);
 if(!record||resumeInUse(data,id))throw Error('This version is linked to an application or role profile.');
 if(record.path){
  if(!ownedResumePath(owner,id,record.path))throw Error('The PDF does not belong to this account.');
  data.pendingRemoval=[...new Set([...(data.pendingRemoval||[]),id])];
 }
 data.resumes=data.resumes.filter(r=>r.id!==id);
}
extensions.actions.manageVersions=()=>{
 const rows=state.resumes.map(r=>{
  const linked=resumeInUse(state,r.id);
  return '<div class="row"><div><b>'+e(r.name)+'</b><small>'+(linked?'In use':r.path?'Private PDF':'Label only')+'</small></div>'+
   (linked?'':btn('retireVersion','Remove','danger',r.id))+'</div>';
 });
 const outstanding=(state.pendingRemoval||[]).map(id=>'<div class="row"><span>PDF deletion pending · '+e(id.slice(0,8))+'</span>'+btn('retryRemoval','Retry removal','',id)+'</div>');
 modal('Manage resume storage','<div class="stack"><p>Linked versions are protected. Change the linked application or profile first.</p>'+
  (rows.join('')||'<small>No saved versions.</small>')+outstanding.join('')+'</div>');
};
extensions.actions.retireVersion=id=>{
 const r=state.resumes.find(item=>item.id===id);
 if(!r||resumeInUse(state,id))return flash('This version is unavailable or still in use.');
 ask('retireConfirmed','Remove this version?',r.name+(r.path?' and its private PDF will be permanently deleted.':' will be removed from this workspace.'),id);
};
extensions.actions.retireConfirmed=async id=>{
 const c=workspaceContext();requireCurrent(c);
 const next=structuredClone(state);
 retireVersion(next,id,c.owner);
 // A stale save must not delete a file.
 await save(next,'Resume version removed',c);
 if(current(c)&&state.pendingRemoval?.includes(id))await extensions.actions.retryRemoval(id);
};
extensions.actions.retryRemoval=async id=>{
 const c=workspaceContext(),path=c.owner+'/'+id+'.pdf';
 requireCurrent(c);
 if(!ownedResumePath(c.owner,id,path)||!state.pendingRemoval?.includes(id)||
   state.resumes.some(r=>r.id===id||r.path===path)||resumeInUse(state,id))throw Error('Removal unavailable.');
 const bucket=c.client.storage.from('tracker-resumes');
 const failure='PDF removal is pending. Retry in Workspace setup under Manage resume storage.';
 try{
  const result=await bucket.remove([path]);requireCurrent(c);
  if(result.error)throw Error();
  if(!result.data?.some(o=>o.name===path)){
   const verify=await bucket.list(c.owner,{search:id+'.pdf',limit:100});
   requireCurrent(c);
   if(verify.error||!Array.isArray(verify.data)||verify.data.length)throw Error();
  }
  const next=structuredClone(state);
  next.pendingRemoval=next.pendingRemoval.filter(x=>x!==id);
  await save(next,'Private PDF removed',c);
 }catch{if(current(c))throw Error(failure)}
};
