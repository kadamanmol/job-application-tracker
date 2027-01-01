"use strict";
screenFor('Needs review', 'mail', 'Check incoming updates before they change your records.', 'simulate', 'Test message', function () {
 const mail=state.queue.map(m=>{
  const count=candidates(state.jobs,m.company,m.role,m.reference).length;
  return '<article class="panel pad"><div class="row"><h3>'+e(m.company||'Company unknown')+'</h3><span class="signal">'+e(m.event)+'</span></div><p>'+e(m.text)+'</p><div class="flex">'+btn('review','Review message','primary',m.id)+'<small>'+count+' possible '+(count===1?'match':'matches')+'</small></div></article>';
 }).join('');
 const pending=state.jobs.filter(j=>submitted(j)&&!j.confirmed);
 const stale=state.jobs.filter(j=>waiting(j));
 const list=(label,items)=>'<details class="reminders"><summary>'+label+' · '+items.length+'</summary>'+
  (items.map(j=>btn('detail',titleOf(j)+chip(j.stage),'role',j.id)).join('')||'<p>Nothing here right now.</p>')+'</details>';
 $('content').innerHTML='<div class="reviewGrid"><section class="stack">'+gmailPanel()+'<div class="row"><h2>Unmatched messages · '+state.queue.length+'</h2></div>'+
 (mail||blank('All caught up','Uncertain matches will appear here.'))+
 '<small>No emails are sent. Review uncertain matches before applying changes.</small></section><section class="panel pad"><div class="flex"><h2>Follow up</h2>'+
 btn('logContact','Log a call or message')+'</div>'+deadlinePanel()+list('No receipt',pending)+list('Waiting 7+ days',stale)+'<small>A receipt confirms submission. It does not count as a positive response.</small></section></div>';
});
extensions.actions.logContact=()=>{
 if(!state.jobs.length)return flash('Add an application before logging a response.');
 const roles=state.jobs.map(j=>opt(j.id,j.company+' · '+j.role+' · '+dayLabel(j.date),'')).join('');
 modal('Log contact','<form id="contact"><div class="stack"><label>Application<select name="job" required>'+opt('','Select a role','')+roles+'</select></label><label>Channel<select name="channel">'+opts(['Phone','WhatsApp','LinkedIn','Other'],'Phone')+'</select></label><label>Outcome<select name="stage">'+opts(['Keep current stage',...positive,'Rejected'],'Keep current stage')+'</select></label>'+area('Notes','note','','maxlength="1000"')+'</div>'+submit('Record update')+'</form>');
};
extensions.forms.contact=(next,v)=>{
 const index=next.jobs.findIndex(j=>j.id===v.job);
 if(index<0)throw Error('Choose an application.');
 const job=next.jobs[index];
 const patch=v.stage==='Keep current stage'?{}:{stage:v.stage};
 if(job.stage==='Draft'&&patch.stage)throw Error('Confirm the submission before recording an outcome.');
 next.jobs[index]=revise(job,patch,stamp(),v.channel+(v.note?' · '+v.note:''));
 return save(next,'Contact recorded');
};
function messageForm(m){
 if(!m){
  modal('Test a recruitment message','<form id="simulate"><p>Use a fictional example. Exact role matches can update this workspace.</p><div class="fields">'+
   input('Company','company','','text','required maxlength="90"')+
   input('Role if known','role','','text','maxlength="140"')+
   area('Message text','text','','required maxlength="1800" placeholder="Please complete the coding assessment…"')+
   input('Known deadline','due','','date')+input('Time · IST','dueTime','','time')+'</div>'+submit('Classify message')+'</form>');return;
 }
 const matches=candidates(state.jobs,m.company,m.role,m.reference);
 const likely=matches.length===1&&(m.role||m.reference)?matches[0].id:'';
 const sorted=[...state.jobs].sort((a,b)=>Number(normalize(b.company)===normalize(m.company||'Company unknown'))-Number(normalize(a.company)===normalize(m.company||'Company unknown')));
 modal('Review message','<form id="review" data-id="'+e(m.id)+'"><div class="stack"><b>'+e(m.company||'Company unknown')+'</b>'+(m.sender?'<small>From '+e(m.sender)+'</small>':'')+'<p>'+e(m.text)+'</p><label>Link to application<select name="match" required>'+opt('','Select a role','')+sorted.map(j=>opt(j.id,j.company+' · '+j.role+' · '+dayLabel(j.date),likely)).join('')+'</select></label><label>Update<select name="event" required>'+opt('','Choose an update',m.event)+opts(['Receipt',...positive,'Rejected'],m.event)+'</select></label>'+input('Known deadline','due',m.due,'date')+input('Time · IST','dueTime',m.dueTime,'time')+btn('newFromMail','Create a new application instead','',m.id)+'</div>'+submit('Apply update',btn('dismiss','Dismiss','ghost danger',m.id))+'</form>');
}
