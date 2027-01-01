const wave=[];
const ok=(label,value)=>wave.push([label,Boolean(value)]);
const calls=[];
let fail=false;
let batch=[
 {id:'gmail:x:2',subject:'Interview invitation: AI Intern at Vista',text:'Scheduled for 2026-09-05 at 2 PM IST',receivedAt:'2026-09-02T08:00:00Z'},
 {id:'gmail:x:1',subject:'Application received: AI Intern at Vista',text:'Thank you for applying.',receivedAt:'2026-09-02T07:00:00Z'},
 {id:'gmail:x:3',subject:'Job alerts',text:'New jobs matching your preferences',receivedAt:'2026-09-02T09:00:00Z'}
];
phase='private';session={id:'student'};
db={
 functions:{async invoke(name,{body}){
  if(name!=='gmail'||body.owner!=='student')throw Error('Unexpected request');
  calls.push(body.action);
  return {data:body.action==='sync'?{ticket:'t',messages:batch,more:false}:{connected:true}};
 }},
 from(){return {
  update(x){calls.push('write');this.rev=x.revision;return this},
  eq(){return this},select(){return this},
  async maybeSingle(){return fail?{error:true}:{data:{revision:this.rev}}}
 }}
};
state={...empty(),jobs:[{id:'j',company:'Vista',role:'AI Intern',stage:'Applied',date:'2026-09-01',milestones:[],history:[]}]};
fail=true;
let refused=false;
try{await syncBatch(false)}catch{refused=true}
ok('failed save blocks cursor advance',refused&&!calls.includes('ack')&&state.seen.length===0);
calls.length=0;fail=false;
await syncBatch(false);
ok('write before ack',calls.indexOf('write')===1&&calls.indexOf('ack')===2);
ok('process in delivery order',state.jobs[0].confirmed&&state.jobs[0].stage==='Interview'&&state.seen.join()==='gmail:x:1,gmail:x:2');
ok('deadline visible',state.jobs[0].dueTime==='14:00'&&deadlineList(state.jobs).length===1);
calls.length=0;
await syncBatch(false);
ok('replay only acknowledges',calls.includes('ack')&&!calls.includes('write')&&state.jobs[0].history.length===2);
batch=[{id:'gmail:x:5',subject:'Interview invitation: AI Intern at Vista',text:'Scheduled for 2026-09-06 at 6 PM IST',receivedAt:'2026-09-03T00:00:00Z'}];
await syncBatch(false);
ok('reschedule needs review',state.queue.length===1&&state.jobs[0].due==='2026-09-05');
const m=state.queue[0];
processMessage(state,m,stamp(),'j');
ok('confirmed reschedule replaces previous reminder',state.jobs[0].due==='2026-09-06'&&deadlineList(state.jobs).length===1&&state.queue.length===0);
ok('automatic checks require consent',!pollAllowed());
pollEpoch=epoch;node('dialog').open=true;
ok('no interruption of open forms',!pollAllowed());
node('dialog').open=false;
ok('active tab can check',pollAllowed());
const c=workspaceContext();epoch++;
try{await importGmail(batch,c);ok('reject old account',false)}catch{ok('reject old account',true)}
ok('polling stops after switch',!pollAllowed());
let linked=false,ready=false;
db.functions.invoke=async()=>({data:{connected:linked,configured:ready}});
const gmailBox=node('gmail-state');
pollEpoch=epoch;
await gmailStatus(workspaceContext());
ok('incomplete setup pauses checks and hides connect',!pollAllowed()&&gmailBox.innerHTML.includes('setup is incomplete')&&!gmailBox.innerHTML.includes('Connect Gmail'));
linked=true;
await gmailStatus(workspaceContext());
ok('can disconnect while credentials are missing',gmailBox.innerHTML.includes('Disconnect')&&!gmailBox.innerHTML.includes('Sync new mail'));
linked=false;ready=true;
await gmailStatus(workspaceContext());
ok('connect returns when setup is complete',gmailBox.innerHTML.includes('Connect Gmail'));
return wave;
