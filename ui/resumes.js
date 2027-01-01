"use strict";
screenFor('Resumes', 'doc', 'Keep each version linked to the right application.', 'resume', 'Add version', function () {
  $('content').innerHTML='<div class="stack">'+(state.resumes.map(r=>{
   const jobs=state.jobs.filter(j=>j.resume===r.id);
   return '<article class="panel pad"><div class="row"><div class="flex">'+icon('doc',23)+'<div><b>'+e(r.name)+'</b><small>'+dayLabel(r.created,true)+' · '+(r.path?'Private PDF':'Version label only')+'</small></div></div>'+(r.path?btn('pdf','View PDF','',r.id):'')+'</div><details><summary>'+metrics(jobs).sent+' submitted · '+metrics(jobs).passed+' positive</summary>'+jobs.map(j=>btn('detail',e(j.company+' · '+j.role),'ghost',j.id)).join('')+'</details></article>';
  }).join('')||blank('No resume versions','Add a version label, then select it on an application.'))+'</div>';

});
function resumeForm(){
 modal('Add a resume version','<form id="resume"><div class="stack">'+input('Unique version label','name','','text','required maxlength="75" placeholder="AI Engineer · v4"')+
 (session?'<label>Optional PDF, up to 5 MB<input type="file" name="pdf" accept="application/pdf"></label>':'<small>In the temporary workspace, versions are labels only. No files are read or uploaded.</small>')+'</div>'+submit('Save version')+'</form>');
}

