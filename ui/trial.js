"use strict";

// This fixture exists in memory only. No mailbox connection or storage operations.
function trialWorkspace(day){
 const data=empty();
 data.resumes=[{id:'ml',name:'AI v3',created:shift(day,-8)},{id:'qa',name:'Automation v2',created:shift(day,-5)}];
 data.jobs=[
  ['ar1','Nila Robotics','AI Engineer Intern','ml','Applied','Train and evaluate models with Python.'],
  ['ar2','Nila Robotics','QA Intern','qa','Applied','Test web applications and automate release checks.'],
  ['ar3','Cedar Labs','Software Intern','qa','Draft','Build testable backend services.']
 ].map(([id,company,role,resume,stage,jd],i)=>revise({
   id,company,role,resume,kind:'Internship',reference:'NR-'+(18+i),jd,source:'LinkedIn',
   platform:'Employer portal',date:shift(day,-2),time:'09:00',confirmed:false,due:''
  },{stage},shift(day,-2)+'T09:00:00+05:30','Sample application'));
 data.trial={day,step:0,last:''};
 return data;
}
function trialMessages(day){
 const role='AI Engineer Intern at Nila Robotics';
 return [
  ['Receipt','Application received','Thank you for applying.','A receipt confirms delivery. The positive count stays at zero.'],
  ['Assessment','Assessment invitation','Due: '+shift(day,1)+' at 5 PM IST','Look for a new deadline in the calendar.'],
  ['Reschedule','Assessment rescheduled','New deadline: '+shift(day,2)+' at 3 PM IST','Confirm the new time for the AI role.'],
  ['Interview','Interview invitation','Scheduled for '+shift(day,3)+' at 11 AM IST','Confirm the interview to replace the assessment deadline.'],
  ['Ambiguous reply','Application rejected','Company: Nila Robotics','The role is missing. Link this reply to the QA internship.'],
  ['Offer','Offer letter','We are pleased to offer you the position.','Confirm the offer for the AI role. The interview reminder will clear.']
 ].map(([title,subject,body,hint],index)=>({
   id:'trial-'+index,title,subject:index===4?subject:subject+': '+role,text:body,hint
 }));
}
function trialPending(data){
 return data.queue.find(m=>m.id==='trial-'+(data.trial.step-1));
}
function trialPanel(){
 if(phase!=='demo'||!state.trial)return '';
 const {step,day,last}=state.trial,items=trialMessages(day),pending=trialPending(state);
 const next=items[step];
 let title='',hint='',control='';
 if(pending){
  title='Confirm the update';hint=items[step-1].hint;
  control=btn('review','Review message','primary',pending.id);
 }else if(next){
  title=next.title;hint=step?last:'Two roles at one company. A third role is still a draft.';
  control=btn('trialNext',icon('mail',16)+'Receive '+next.title.toLowerCase(),'primary',String(step));
 }else{
  const m=metrics(state.jobs);
  title='Trial complete';hint=m.sent+' submitted · '+m.passed+' positive · '+m.offers+' offers · '+m.rejected+' rejected';
  control=btn('page','See results','','Analytics')+btn('trialRestart','Restart trial');
 }
 return '<aside class="trialBar" aria-label="Sample recruitment journey"><div><small>Guided trial · '+step+' of '+items.length+' emails</small><b>'+e(title)+'</b><small>'+e(hint)+'</small></div><div class="flex">'+control+'</div></aside>';
}
function startTrial(){
 if(phase!=='signedOut'&&!(phase==='demo'&&state.trial))return;
 resetWorkspace('demo');
 state=trialWorkspace(indiaDay());mode='Guided trial';showWorkspace();
}
extensions.actions.trialRestart=()=>{if(phase==='demo'&&state.trial)ask('trialRestartOK','Restart trial?','Clear this temporary workspace and begin again.')};
extensions.actions.trialRestartOK=()=>{if(phase==='demo'&&state.trial)startTrial()};
extensions.actions.trialNext=async expected=>{
 if(phase!=='demo'||!state.trial||trialPending(state)||String(state.trial.step)!==expected)return;
 const next=structuredClone(state),msg=trialMessages(next.trial.day)[next.trial.step];
 if(!msg)return;
 const at=stamp();
 const result=ingestRecruitment(next,{...msg,from:'Hiring team <jobs@example.invalid>',receivedAt:at},at);
 next.trial.step++;
 next.trial.last=result==='Application updated'?msg.hint:'Review completed. Check the timeline for changes.';
 page='Applications';view='Table';query='';filter='All statuses';selectedRole='ar1';
 await save(next,result);
};
