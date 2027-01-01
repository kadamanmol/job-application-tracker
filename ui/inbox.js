"use strict";
screenFor('Needs review', 'mail', 'Check incoming updates before they change your records.', 'simulate', 'Test message', function () {
  $('content').innerHTML='<div class="stack">'+(state.queue.map(m=>'<article class="panel pad"><div class="row"><b>'+e(m.company)+'</b><small>'+e(m.event)+'</small></div><p>'+e(m.text)+'</p>'+btn('review','Review message','',m.id)+'</article>').join('')||blank('All caught up','Messages with uncertain matches will appear here.'))+'<small>Test messages only. Gmail is not connected.</small></div>';
});
function messageForm(m){
 if(!m){
  modal('Test a recruitment message','<form id="simulate"><p>Use a fictional example. Gmail is disconnected. Exact role matches can update this workspace.</p><div class="fields">'+
   input('Company','company','','text','required maxlength="90"')+
   input('Role if known','role','','text','maxlength="140"')+
   area('Message text','text','','required maxlength="1800" placeholder="Please complete the coding assessment…"')+
   input('Known deadline','due','','date')+'</div>'+submit('Classify message')+'</form>');return;
 }
 const sorted=[...state.jobs].sort((a,b)=>Number(normalize(b.company)===normalize(m.company))-Number(normalize(a.company)===normalize(m.company)));
 modal('Review message','<form id="review" data-id="'+e(m.id)+'"><div class="stack"><b>'+e(m.company)+'</b><p>'+e(m.text)+'</p><label>Link to application<select name="match" required>'+opt('','Select a role','')+sorted.map(j=>opt(j.id,j.company+' · '+j.role+' · '+dayLabel(j.date),'')).join('')+'</select></label><label>Update<select name="event" required>'+opt('','Choose an update',m.event)+opts(['Receipt',...positive,'Rejected'],m.event)+'</select></label>'+input('Known deadline','due',m.due,'date')+btn('newFromMail','Create a new application instead','',m.id)+'</div>'+submit('Apply update',btn('dismiss','Dismiss','ghost danger',m.id))+'</form>');
}
