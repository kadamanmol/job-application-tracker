// A dependency-free test harness for the static prototype.
// Runs the embedded source with an in-memory document, no external services.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const assets = [...html.matchAll(/<script src="(ui\/[a-z]+\.js)"><\/script>/g)];
const modules = await Promise.all(assets.map(([,name])=>readFile(new URL('../'+name,import.meta.url),'utf8')));
const script = [...modules, html.split('<script>')[1].split('</script>')[0]].join('\n');
const harness = "const mock={};\nconst node=id=>mock[id]??=( {id,innerHTML:'',dataset:{},selectedIndex:0,value:'Resume',elements:{stage:{value:'Applied'},date:{},due:{},confirmed:{}},addEventListener(){},showModal(){this.open=true},close(){this.open=false},classList:{toggle(){}},setAttribute(){},removeAttribute(){}});\nconst document={getElementById:node,addEventListener(){},documentElement:node('html')};\nconst window={matchMedia(){return {matches:false}}};let seq=0;const crypto={randomUUID(){return String(++seq)}};\nfunction setTimeout(){}function clearTimeout(){}\n";
const run = String.raw`
function checkExamples(){
const s=sample('2026-06-01'),m=metrics(s.jobs),mail=s.queue[0],at='2026-06-08T09:00:00+05:30',j={stage:'Applied',confirmed:true,date:'2026-06-01',time:'09:00',milestones:[]};
return [["counts",m.sent===13 && m.companies===8 && m.interviews===3 && m.offers===1 && m.rejected===2],
["before",!waiting(j,Date.parse('2026-06-08T08:59:59+05:30'))],
["on seven days",waiting(j,Date.parse('2026-06-08T09:00:00+05:30'))],
["false receipt",classify('Explore new openings')==='Unclear'],
["assessment",classify('Complete your coding assessment')==='Assessment'],
["ambiguous",processMessage(s,mail,at)==='Needs review' && metrics(s.jobs).rejected===2],
["review",processMessage(s,mail,at,'j3')==='Application updated' && metrics(s.jobs).rejected===3],
["idempotence",processMessage(s,mail,at,'j3')==='Already processed'],
["receipt",processMessage(s,{id:'new',event:'Receipt',company:'Figma',role:'Product Engineer Intern'},at)==='Application updated' && s.jobs[0].confirmed],
["resume survives",s.jobs[0].resume==='r2'],
["empty",metrics([]).rate==='—']];
}
const results=checkExamples();function check(name,condition){results.push([name,Boolean(condition)])}
month=indiaDay().slice(0,7);render();check("table",node('records').innerHTML.includes('Product Engineer Intern'));
for(const v of ['Board','Calendar']){view=v;render();check(v,node('records').innerHTML.includes('Figma'))}
filter='Rejected';check('filtered',filtered().length===2);
filter='All statuses';query='notion';check('search',filtered().length===2);query='';
for(const p of ['Resumes','Analytics','Needs review']){page=p;render();check(p,node(p==='Analytics'?'summary':'content').innerHTML.length>100)}
detail(state.jobs[0]);check('detail',node('dialog').innerHTML.includes('AI')||node('dialog').innerHTML.includes('Software Engineer'));
messageForm(state.queue[0]);check('review',node('dialog').innerHTML.includes('Select a role'));
jobForm();check('create dialog',node('dialog').innerHTML.includes('Add application'));
const n=empty();const fields={role:'<script>alert(3)',company:'A&B',jd:'test',resume:'r0',stage:'Applied',date:'2026-06-01',source:'LinkedIn',url:''};
applyForm(n,fields,'','',stamp());check('create',metrics(n.jobs).sent===1);
state=n;page='Applications';view='Table';render();check('escape',node('records').innerHTML.includes('&lt;script&gt;')&&!node('records').innerHTML.includes('<script>'));
applyForm(n,{...fields,stage:'Interview'},n.jobs[0].id,'',stamp());
applyForm(n,{...fields,stage:'Rejected'},n.jobs[0].id,'',stamp());
check('retain positive',metrics(n.jobs).interviews===1&&metrics(n.jobs).rejected===1);
applyForm(n,{...fields,stage:'Draft'},n.jobs[0].id,'',stamp());check('draft',metrics(n.jobs).sent===0);
let caught=false;try{applyForm(n,{...fields,url:'javascript:alert(1)'},'','',stamp())}catch{caught=true}check('invalid url',caught);
check('late positive',!waiting(revise({date:'2020-01-01',stage:'Applied'},{stage:'Shortlisted'},stamp(),'test')));
state=sample(indiaDay());check('ambiguous negative',classify('You have not been shortlisted')==='Unclear');
check('quoted reply',classify('Interview invitation\n> Unfortunately')==='Interview');
check('late stage conflict',processMessage(state,{company:'Linear',role:'Automation Intern',id:'m6',event:'Rejected'},stamp())==='Needs review');
check('role mismatch',candidates(state.jobs,'Notion','Unknown').length===0);
check('blank filters',candidates(state.jobs,'','').length===0);
check('two roles',candidates(state.jobs,' NOTION ','').length===2);

// Cross-screen acceptance checks. Use the same synthetic cohort across groups.
state=sample(indiaDay());
const mapJobs=mapRecords(state.jobs);
check('map matches analytics',mapJobs.flatMap(x=>x[2]).length===metrics(state.jobs).sent);
check('explicit opportunity type',mapType({role:'AI Intern',kind:'Internship + PPO'})==='Internship + PPO');
check('unknown type',mapType({role:'AI Engineer'})==='Unspecified');
check('company normalization',groupOutcomes([{...state.jobs[0],company:'Figma '},{...state.jobs[0],company:'figma'}],3).length===1);
check('goal excludes draft',progressFor([...state.jobs,{stage:'Draft',date:indiaDay()}],1,indiaDay())===2);
check('weekly goal matches cohort',progressFor(state.jobs,7,indiaDay())===cohort(state.jobs,7,indiaDay()).length);
check('empty period',cohort([{stage:'Applied',date:''}],7,indiaDay()).length===0);
check('100 roles in one type',mapRecords(Array.from({length:100},(_,i)=>({...state.jobs[0],id:String(i)})))[0][2].length===100);
page='Profile';render();check('profile targets',node('content').innerHTML.includes('Daily goal'));
state.tracks=[{id:'t1',name:'Data',resume:'r1'}];state.activeTrack='t1';
jobForm();check('new role uses profile preference',node('dialog').innerHTML.includes('value="r1" selected'));
jobForm(state.jobs[0]);check('old submission unchanged',node('dialog').innerHTML.includes('value="r2" selected'));
page='Applications';view='Table';render();check('compact folder',node('records').innerHTML.includes('class="folder"'));
page='Needs review';render();check('separate follow-ups',node('content').innerHTML.includes('No receipt')&&node('content').innerHTML.includes('Waiting 7+ days'));
state=empty();page='Application map';render();check('empty map',node('content').innerHTML.includes('No submitted roles'));
return results;
`;
const source = harness + script.slice(0, script.lastIndexOf('\nstart();')) + '\n' + run;
const checks = runInNewContext('(function(){'+source+'})()',{}, {timeout:5000});
for (const [label,result] of checks) test(label,()=>assert.equal(result,true));

const authCases=await readFile(new URL('./auth.cases.js',import.meta.url),'utf8');
const authSource=harness+script.slice(0,script.lastIndexOf('\nstart();'))+'\n'+authCases;
const authChecks=await runInNewContext('(async function(){'+authSource+'})()',{URLSearchParams},{timeout:5000});
for(const [label,passed] of authChecks)test('auth · '+label,()=>assert.equal(passed,true));

for(const group of ["storage","deadlines","events","ingest","wave","beta"]){
 const cases=await readFile(new URL('./'+group+'.cases.js',import.meta.url),'utf8');
 const body=harness+script.slice(0,script.lastIndexOf('\nstart();'))+'\n'+cases;
 const checks=await runInNewContext('(async function(){'+body+'})()',{URLSearchParams,structuredClone},{timeout:5000});
 for(const [label,passed] of checks)test(group+' · '+label,()=>assert.equal(passed,true));
}
