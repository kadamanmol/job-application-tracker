const checks=[];
function check(label,flag){checks.push([label,Boolean(flag)])}
const fixture=()=>({...empty(),resumes:[{id:'r',name:'First',path:'alice/r.pdf'}]});
const linked=fixture();linked.jobs.push({resume:'r',stage:'Draft'});
check('draft keeps its PDF',resumeInUse(linked,'r'));
const profile=fixture();profile.tracks=[{resume:'r'}];
check('inactive profile keeps its PDF',resumeInUse(profile,'r'));
check('foreign PDF key refused',!ownedResumePath('alice','r','bob/r.pdf'));
check('nested PDF key refused',!ownedResumePath('alice','../r','alice/../r.pdf'));
for(const [data,owner,label] of [[linked,'alice','linked'],[profile,'alice','profile'],[fixture(),'bob','wrong owner']]){
 let refused=false;
 try{retireVersion(data,'r',owner)}catch{refused=true}
 check(label+' deletion blocked',refused&&data.resumes.length===1&&!data.pendingRemoval);
}
const data=fixture();retireVersion(data,'r','alice');
check('intent persisted for retries',data.resumes.length===0&&data.pendingRemoval.join()==='r');
const demo=fixture();delete demo.resumes[0].path;retireVersion(demo,'r',null);
check('labels do not trigger object deletion',!demo.pendingRemoval&&!demo.resumes.length);
return checks;
