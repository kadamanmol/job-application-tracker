"use strict";
screenFor('Applications', 'apps', '', 'add', 'Add application', function () {
  $('content').innerHTML=deskSummary()+'<section class="tools"><div class="segment">'+['Table','Board','Calendar'].map(v=>btn('view',icon(v.toLowerCase(),16)+v,v===view?'active':'',v)).join('')+'</div><div class="flex"><label class="search">'+icon('search',17)+'<input type="search" id="query" aria-label="Search applications" placeholder="Search applications" value="'+e(query)+'"></label><select id="filter" aria-label="Filter by status">'+opts(['All statuses',...stages,'No response','No receipt'],filter)+'</select></div></section><div id="records"></div>';
  records();

});
function records(){
 const rows=filtered();
 const out=$('records');
 if(!rows.length && view!=='Calendar'){
  out.innerHTML='<div class="panel blank"><h3>'+(state.jobs.length?'No matching applications':'Add your first application')+'</h3>'+btn(state.jobs.length?'resetFilters':'add',state.jobs.length?'Clear filters':'New application')+'</div>';return;
 }
 if(view==='Table'){
  const selected=rows.find(j=>j.id===selectedRole)||rows[0];
  const row=j=>'<tr class="'+(selected===j?'selected':'')+'" data-act="selectRole" data-id="'+e(j.id)+'"><td>'+
   btn('selectRole',titleOf(j),'role',j.id)+'</td><td>'+chip(j.stage)+(waiting(j)?'<small>No response</small>':'')+
   '</td><td>'+(submitted(j)?dayLabel(j.date):'—')+(j.due?'<small>Due '+dueLabel(j)+'</small>':'')+
   '</td><td><span class="file">'+icon('doc',15)+e(resumeName(j.resume))+'</span></td></tr>';
  out.innerHTML='<div class="deskSplit"><div class="panel scroll"><table class="table mobile"><thead><tr><th>Role &amp; company</th><th>Status</th><th>Applied</th><th>Resume</th></tr></thead><tbody>'+
   rows.map(row).join('')+'</tbody></table><div class="foot">'+rows.length+' of '+state.jobs.length+' records · Drafts excluded from totals</div></div>'+folder(selected)+'</div>';
 }else if(view==='Board'){
  out.innerHTML='<div class="board">'+[...stages.slice(1),'Draft'].map(s=>{
   const group=rows.filter(j=>j.stage===s);
   return '<div class="lane"><div class="row">'+chip(s)+'<b>'+group.length+'</b></div>'+group.map(j=>btn('detail','<span class="row">'+logo(j.company)+e(j.company)+'</span>'+e(j.role)+'<small>'+ (j.due?'Due '+dueLabel(j):dayLabel(j.date))+'</small>','panel',j.id)).join('')+'</div>';
  }).join('')+'</div><small>Open a card to change its stage.</small>';
 }else{
  const start=month+'-01',first=shift(start,-new Date(start).getUTCDay());
  const days=Array.from({length:42},(_,i)=>shift(first,i));
  out.innerHTML='<div class="panel scroll"><div class="row pad"><h3>'+new Date(start).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})+'</h3><div class="flex">'+btn('prev',icon('left'),'ghost','','Previous month')+btn('today','Today')+btn('next',icon('right'),'ghost','','Next month')+'</div></div><div class="month">'+
   'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map(s=>'<div class="dow">'+s+'</div>').join('')+
   days.map(d=>'<div class="day '+(d===indiaDay()?'now':d.startsWith(month)?'':'muted')+'">'+Number(d.slice(-2))+
    rows.map(j=> (j.date===d?btn('detail',e(j.company+' · Applied'),'',j.id):'')+(j.due===d?btn('detail',e(j.company+' · Due'+(j.dueTime?' '+j.dueTime:'')),'deadline',j.id):'')).join('')+'</div>').join('')+
   '</div><div class="foot">Submission dates and deadlines · India time</div></div>';
 }
}
function detail(j){
 const link=/^https?:\/\//i.test(j.url||'')?'<a class="btn" href="'+e(j.url)+'" target="_blank" rel="noopener noreferrer">Open listing</a>':'';
 modal('Application details','<div class="row"><div class="role">'+titleOf(j)+'</div>'+chip(j.stage)+'</div><div class="fields" style="margin-top:20px">'+
 [['Type',j.kind||'Unspecified'],['Job reference',j.reference||'Unknown'],['Applied',submitted(j)?dayLabel(j.date,true):'Incomplete'],['Receipt',j.confirmed?'Acknowledged':submitted(j)?'Pending':'—'],['Source',j.source||'Unknown'],['Submitted through',j.platform||'Unknown'],['Resume',resumeName(j.resume)],['Next deadline',j.due?dueLabel(j,true):'None']].map(([k,v])=>'<div><small>'+k+'</small>'+e(v)+'</div>').join('')+'</div>'+
 (waiting(j)?'<p>No response in seven days. This application is still open.</p>':'')+
 '<details open><summary>Job description</summary><p>'+e(j.jd||'No description saved.')+'</p></details>'+
 (j.answers?'<details><summary>Application answers</summary><p>'+e(j.answers)+'</p></details>':'')+
 (j.notes?'<details open><summary>Notes</summary><p>'+e(j.notes)+'</p></details>':'')+
 '<div class="timeline"><b>Activity</b>'+j.history.map(h=>'<div>'+e(h.detail)+(h.previousDescription?'<details><summary>Previous job description</summary><p>'+e(h.previousDescription)+'</p></details>':'')+'<small>'+e(new Date(h.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}))+' IST</small></div>').join('')+'</div>'+
 '<footer>'+btn('delete','Delete','ghost danger',j.id)+link+btn('edit',icon('edit',16)+'Edit application','primary',j.id)+'</footer>');
}
function jobForm(j={},mail=null){
 const newItem=!j.id;
 if(newItem&&!mail&&extensions.defaultResume) j={...j,resume:extensions.defaultResume()};
 modal(newItem?'New application':'Edit application','<form id="job" data-id="'+e(j.id)+'" data-mail="'+e(mail?.id)+'"><div class="fields">'+
 input('Company','company',j.company||mail?.company,'text','required maxlength="90"')+
 input('Job title','role',j.role||mail?.role,'text','required maxlength="140"')+
 '<label>Status<select name="stage" id="stage">'+opts(stages,j.stage|| (positive.includes(mail?.event)||mail?.event==='Rejected'?mail.event:'Applied'))+'</select></label>'+
 input('Submission date · IST','date',newItem&&!mail?indiaDay():j.date,'date','max="'+indiaDay()+'"')+
 '<label>Opportunity type<select name="kind">'+opts(['','Internship','Full-time','Graduate trainee','Apprenticeship','Internship + PPO','Freelance','Hiring challenge','Other'],j.kind||'')+'</select></label>'+
 input('Job reference','reference',j.reference||mail?.reference,'text','maxlength="100"')+
 input('Discovered on','source',j.source,'text','placeholder="LinkedIn, Naukri…" maxlength="70"')+
 input('Submitted through','platform',j.platform,'text','placeholder="Company portal…" maxlength="90"')+
 '<label>Resume version<select name="resume">'+opt('','Unknown',j.resume)+state.resumes.map(r=>opt(r.id,r.name,j.resume)).join('')+'</select></label>'+
 input('Next deadline · IST','due',j.due||mail?.due,'date')+
 input('Time · IST (optional)','dueTime',j.dueTime||mail?.dueTime,'time')+
 '<label class="wide">Job link<input type="url" name="url" maxlength="1000" placeholder="https://" value="'+e(j.url)+'"></label>'+
 area('Original job description','jd',j.jd,'maxlength="30000" placeholder="Paste the listing to keep a snapshot."')+
 area('Application questions and answers','answers',j.answers,'maxlength="12000"')+
 area('Notes','notes',j.notes,'maxlength="3000"')+
 '<label class="wide check"><input name="confirmed" type="checkbox" '+(j.confirmed||mail?.event==='Receipt'?'checked':'')+'>Employer acknowledged receipt</label>'+
 (!newItem?'<label class="wide check"><input name="correction" type="checkbox">Reset previous milestones if the stage was incorrect</label>':'')+
 '</div><small>Leave the submission date blank when unknown. Drafts do not count toward submissions.</small>'+submit(newItem?'Add application':'Save changes')+'</form>');
 const sync=()=>{
  const f=$('job').elements;
  f.date.disabled=f.stage.value==='Draft';
  f.confirmed.disabled=f.date.disabled;
  f.due.disabled=!openJob({stage:f.stage.value});
  if(f.dueTime)f.dueTime.disabled=f.due.disabled;
 };
 $('stage').onchange=sync;sync();
}

let selectedRole;
extensions.actions.selectRole=id=>{
 selectedRole=id;
 if(window.matchMedia('(max-width: 1040px)').matches)return detail(state.jobs.find(j=>j.id===id));
 records();
 const buttons=$('records').querySelectorAll('.role');
 const index=filtered().findIndex(j=>j.id===id);
 buttons[index]?.focus({preventScroll:true});
};
function deskSummary(){
 const m=metrics(state.jobs);
 const data=[[m.sent,'Applied'],[m.passed,'Positive'],[m.interviews,'Interviews'],[m.offers,'Offers']];
 return '<section class="deskTotals">'+data.map(([n,label])=>'<div><strong>'+n+'</strong>'+label+'</div>').join('')+
 spark(state.jobs,submitted,'#9360db','volume')+'</section>';
}
function folder(j){
 const r=state.resumes.find(v=>v.id===j.resume);
 const recent=j.history.slice(0,3).reverse();
 const timeline=recent.map(h=>'<li>'+e(h.detail.length>52?h.detail.slice(0,49)+'…':h.detail)+'<small>'+e(new Date(h.at).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'}))+'</small></li>').join('');
 const paper=(a,id,title,sub)=>btn(a,icon('doc',17)+'<span>'+e(title)+'<small>'+e(sub)+'</small></span>','paper',id);
 return '<aside class="folder" aria-live="polite"><div class="tab">'+icon('apps',16)+e(j.reference||j.kind||'Application')+'</div>'+
 '<div class="role">'+titleOf(j)+'</div><div class="papers">'+paper('detail',j.id,'Job description',j.jd?'View snapshot':'No snapshot')+
 paper(r?.path?'pdf':'detail',r?.path?r.id:j.id,resumeName(j.resume),r?.path?'Open PDF':'Resume version')+'</div>'+
 '<ol>'+timeline+'</ol><div class="flex">'+btn('detail','View details','',j.id)+btn('edit',icon('edit',15)+'Edit record','editRecord',j.id)+'</div></aside>';
}
