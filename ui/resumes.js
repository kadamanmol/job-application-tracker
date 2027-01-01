"use strict";
screenFor('Resumes', 'doc', 'Keep each version linked to the right application.', 'resume', 'Add version', function () {
 const items=state.resumes.map(r=>{
  const jobs=state.jobs.filter(j=>j.resume===r.id),m=metrics(jobs);
  return '<article class="panel version"><div class="cover"><div class="row">'+icon('doc',26)+'<span>'+dayLabel(r.created,true)+'</span></div><h2>'+e(r.name)+'</h2><div class="row"><span>'+(r.path?'Private PDF':'Version label only')+'</span>'+(r.path?btn('pdf','View PDF','',r.id):'')+'</div></div>'+
   '<div class="pad">'+(extensions.actions.resumeImportPdf&&resumeImportPath(r,session?.id)?'<p>'+btn('resumeImportPdf','Read PDF for profile','',r.id)+'</p>':'')+'<div class="row">'+[[m.sent,'Submitted'],[m.passed,'Positive'],[m.rate,'Positive rate']].map(([n,label])=>'<div><h2>'+n+'</h2><small>'+label+'</small></div>').join('')+'</div>'+
   '<details><summary>Linked applications · '+jobs.length+'</summary>'+
   (jobs.map(j=>btn('detail',titleOf(j)+chip(j.stage),'role',j.id)).join('')||'<p>Select this version when adding a role.</p>')+'</details></div></article>';
 }).join('');
 const importer=extensions.actions.resumeImport?'<div class="tools">'+btn('resumeImport','Import resume text')+'</div>':'';
 $('content').innerHTML=importer+(items?'<section class="versions">'+items+'</section><p class="small">Positive reply rate counts submitted applications that reached a shortlist, assessment, interview or offer. Drafts are excluded.</p>':blank('No resume versions','Add a version label, then select it on an application.'));
});
function resumeForm(){
 modal('Add a resume version','<form id="resume"><div class="stack">'+input('Unique version label','name','','text','required maxlength="75" placeholder="AI Engineer · v4"')+
 (session?'<label>Optional PDF, up to 5 MB<input type="file" name="pdf" accept="application/pdf"></label>':'<small>In the temporary workspace, versions are labels only. No files are read or uploaded.</small>')+'</div>'+submit('Save version')+'</form>');
}

