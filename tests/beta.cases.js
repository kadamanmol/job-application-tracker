const results=[];
const verify=(name,val)=>results.push([name,Boolean(val)]);
document.body=node('body');
phase='signedOut';
await action('guided');
verify('separate fictional workspace',phase==='demo'&&!session&&state.jobs.length===3);
verify('two jobs, one company, one draft',metrics(state.jobs).sent===2&&metrics(state.jobs).companies===1);
const day=state.trial.day;
const receive=async step=>action('trialNext',String(step));
const accept=id=>{
 const mail=trialPending(state);
 if(!mail)throw Error('Missing review '+state.trial.step);
 const outcome=processMessage(state,mail,stamp(),id);
 verify('confirm once '+mail.id,outcome==='Application updated'&&processMessage(state,mail,stamp(),id)==='Already processed');
};
await receive(0);await receive(0);
verify('receipt separate from positive',state.trial.step===1&&state.jobs[0].confirmed&&!metrics(state.jobs).passed);
await receive(1);
verify('first assessment deadline',state.jobs[0].due===shift(day,1)&&state.jobs[0].dueTime==='17:00');
await receive(2);
verify('reschedule pending',trialPending(state)?.event==='Assessment'&&trialPending(state).due===shift(day,2)&&trialPending(state).dueTime==='15:00');
await receive(3);verify('review gate',state.trial.step===3);
accept('ar1');
verify('one updated deadline',deadlineList(state.jobs).length===1&&state.jobs[0].due===shift(day,2));
await receive(3);accept('ar1');
verify('interview replaces assessment',state.jobs[0].stage==='Interview'&&state.jobs[0].dueTime==='11:00');
await receive(4);
verify('ambiguous rejection does not change job',!metrics(state.jobs).rejected&&trialPending(state)?.event==='Rejected');
accept('ar2');
await receive(5);accept('ar1');
const m=metrics(state.jobs);
verify('outcomes and reminders agree',m.sent===2&&m.passed===1&&m.offers===1&&m.rejected===1&&!deadlineList(state.jobs).length);
verify('linked versions unchanged',state.jobs[0].resume==='ml'&&state.jobs[1].resume==='qa');
verify('trial ends in results',trialPanel().includes('Trial complete'));
phase='private';const before=state;startTrial();
verify('no private workspace replacement',before===state&&!trialPanel());
const bulk=empty();
for(let i=0;i<100;i++){
 applyForm(bulk,{company:'Team '+(i%50),role:'Engineer '+i,reference:'R'+i,stage:'Applied',date:day,kind:'Full-time',resume:'ml',jd:'Sample',url:''},'','',stamp());
}
const stats100=metrics(bulk.jobs);
verify('100 in a day',stats100.sent===100&&stats100.companies===50&&progressFor(bulk.jobs,1,day)===100);
verify('all views share cohort',mapRecords(bulk.jobs)[0][2].length===100&&groupOutcomes(bulk.jobs,3).length===50&&cohort(bulk.jobs,1,day).length===100);
for(let i=0;i<100;i++){
 const raw={id:'bulk-'+i,subject:'Application received',text:'Company: Team '+(i%50)+'\nJob ID: R'+i,receivedAt:stamp()};
 ingestRecruitment(bulk,raw,stamp());ingestRecruitment(bulk,raw,stamp());
}
verify('100 receipts with 100 retries',bulk.seen.length===100&&bulk.jobs.every(j=>j.confirmed&&j.history.length===2)&&bulk.queue.length===0);
return results;
