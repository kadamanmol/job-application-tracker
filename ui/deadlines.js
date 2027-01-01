"use strict";

// A date without a time stays open until the end of the day in India.
function deadlineFor(j,now=Date.now()){
 if(!openJob(j)||!/^\d{4}-\d{2}-\d{2}$/.test(j.due))return null;
 const timed=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(j.dueTime||'');
 const end=Date.parse(j.due+'T'+(timed?j.dueTime+':00':'23:59:59.999')+'+05:30');
 if(!Number.isFinite(end)||indiaDay(end)!==j.due)return null;
 const left=end-now;
 const label=left<0?'Overdue':timed&&left<=3600000?'Within 1 hour':
   j.due===indiaDay(now)?'Today':left<=86400000||(!timed&&j.due===shift(indiaDay(now),1))?'Tomorrow':'Upcoming';
 const key=[end,label].join('/');
 return {job:j,end,label,key,notify:label!=='Upcoming'&&j.noticeKey!==key};
}
function deadlineList(jobs,now=Date.now()){
 return jobs.map(j=>deadlineFor(j,now)).filter(Boolean).sort((a,b)=>a.end-b.end);
}
function dueLabel(j,long=false){
 return dayLabel(j.due,long)+(j.dueTime?' · '+e(j.dueTime)+' IST':'');
}
function deadlineRows(items){
 return items.map(({job:j,label,notify})=>'<div class="deadlineItem">'+
  btn('detail',titleOf(j)+'<small class="'+(notify?'urgent':'')+'">'+label+' · '+dueLabel(j)+'</small>','role',j.id)+
  '<div class="flex">'+(notify?btn('noticeSeen','Mark seen','',j.id):'')+
  btn('edit','Reschedule','ghost',j.id)+btn('cancelDue','Clear deadline','ghost',j.id)+'</div></div>').join('')||'<p>No open deadlines.</p>';
}
function deadlinePanel(){
 const items=deadlineList(state.jobs);
 return '<details class="reminders" open><summary>Deadlines · IST · '+items.length+'</summary><div id="deadlineRows">'+deadlineRows(items)+'</div></details>';
}
extensions.actions.noticeSeen=id=>{
 const next=structuredClone(state),j=next.jobs.find(x=>x.id===id);
 const item=j&&deadlineFor(j);
 if(!item?.notify)return;
 j.noticeKey=item.key;
 return save(next,'Reminder acknowledged');
};
extensions.actions.cancelDue=id=>{
 const j=state.jobs.find(x=>x.id===id);
 if(j?.due)ask('clearDue','Clear deadline?',j.company+' · '+j.role+'. Your application stays open.',id);
};
extensions.actions.clearDue=id=>{
 const next=structuredClone(state),i=next.jobs.findIndex(x=>x.id===id);
 if(i<0||!next.jobs[i].due)return;
 next.jobs[i]=revise(next.jobs[i],{due:'',dueTime:''},stamp(),'Deadline cleared');
 return save(next,'Deadline cleared');
};
let reminderKey='';
function refreshReminders(force=false){
 if(!['demo','private'].includes(phase)||document.hidden)return;
 const items=deadlineList(state.jobs);
 const alerts=items.filter(d=>d.notify);
 const key=JSON.stringify([epoch,state.queue.length,...items.map(d=>[d.job.id,d.key,d.notify])]);
 if(!force&&key===reminderKey)return;
 const changed=key!==reminderKey;
 reminderKey=key;
 const bell=$('main').querySelector?.('.notify');
 const count=alerts.length+state.queue.length;
 if(bell){
  bell.innerHTML=icon('bell')+(count?' '+count:'');
  bell.setAttribute('aria-label','Review '+state.queue.length+' messages and '+alerts.length+' deadline reminders');
 }
 const rows=$('deadlineRows');
 if(rows&&!force)rows.innerHTML=deadlineRows(items);
 const area=$('deadlineAlert');
 if(area&&(changed||force)){
  const item=alerts[0];
  area.innerHTML=item?btn('page',icon('clock',16)+e(item.job.company)+' · '+item.label+' · '+dueLabel(item.job)+(alerts.length>1?' · +'+(alerts.length-1)+' more':''),'deadlineJump','Needs review'):'';
 }
}
if(typeof window.setInterval==='function'){
 window.setInterval(()=>refreshReminders(),30000);
 document.addEventListener('visibilitychange',()=>refreshReminders());
}
