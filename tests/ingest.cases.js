const importChecks=[];
const importCheck=(label,pass)=>importChecks.push([label,Boolean(pass)]);
const suggested=resumeSuggestions(importSample+'\nlinkedin.com/in/aarav-example\nhttps://github.com/aarav-example\nPortfolio: https://example.com');
importCheck('extract common profile values',suggested.profile.name==='Aarav Example'&&suggested.profile.email==='aarav@example.com'&&suggested.profile.branch==='Computer Science'&&suggested.profile.year==='2027');
importCheck('extract known profile links',suggested.profile.linkedin==='https://linkedin.com/in/aarav-example'&&suggested.profile.github==='https://github.com/aarav-example'&&suggested.profile.portfolio==='https://example.com');
importCheck('skills stop at the projects heading',suggested.skills==='Python, SQL');
importCheck('skip unrelated links',Object.keys(resumeSuggestions('https://github.com/test/repo\nhttps://example.com').profile).length===0);
const v={id:'16834326-9d41-4d5e-9093-acf0a24d1812',path:'owner/16834326-9d41-4d5e-9093-acf0a24d1812.pdf'};
importCheck('require the exact private version path',resumeImportPath(v,'owner')&&!resumeImportPath(v,'other')&&!resumeImportPath(v,undefined)&&!resumeImportPath({...v,path:'owner/nested/'+v.id+'.pdf'},'owner'));
const newWorkspace={profile:{email:'old@example.com',daily:18},jobs:[{resume:'r1'}],resumes:[{id:'r1'}],tracks:[{id:'t1',skills:'CSS'},{id:'t2',skills:'C'}],activeTrack:'t1'};
const versions=JSON.stringify([newWorkspace.jobs,newWorkspace.resumes]);
applyResumeImport(newWorkspace,{name:'Reviewed',email:'',skills:'SQL'},'t1');
importCheck('save only reviewed fields and chosen role skills',newWorkspace.profile.name==='Reviewed'&&newWorkspace.profile.email==='old@example.com'&&newWorkspace.profile.daily===18&&newWorkspace.tracks[0].skills==='SQL'&&newWorkspace.tracks[1].skills==='C');
importCheck('keep original resume links and versions',JSON.stringify([newWorkspace.jobs,newWorkspace.resumes])===versions);
let trackError=false,urlError=false;
try{applyResumeImport(newWorkspace,{skills:'Rust'},'t2')}catch{trackError=true}
try{applyResumeImport(newWorkspace,{portfolio:'javascript:alert(1)'},'')}catch{urlError=true}
importCheck('reject a stale role and a non-web link',trackError&&urlError&&newWorkspace.tracks[1].skills==='C');
return importChecks;