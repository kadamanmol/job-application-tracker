"use strict";

const resumePdfRoot='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/';
const importTextMax=48000, importPdfMax=5242880, importPagesMax=10;
const importFields=[
 ['Name','name','text'],['Email','email','email'],['Phone','phone','tel'],
 ['College','college','text'],['Branch','branch','text'],['Graduation year','year','text'],
 ['Experience','experience','text'],['LinkedIn','linkedin','url'],['GitHub','github','url'],
 ['Portfolio','portfolio','url']
];
const importSample='Name: Aarav Example\nEmail: aarav@example.com\nCollege: Example Institute of Technology\nBranch: Computer Science\nExpected graduation: 2027\nSkills: Python, SQL\nProjects: Coursework';

function resumeSuggestions(text){
 const lines=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 const fromLabel=pattern=>lines.find(line=>pattern.test(line))?.replace(pattern,'').trim()||'';
 const url=/^https?:\/\/\S+$/i;
 const linked=text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Z0-9%-]+/i)?.[0];
 const git=text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Z0-9-]+(?=\s|$|[),.;])/i)?.[0];
 const asUrl=link=>link&&(url.test(link)?link:'https://'+link);
 const site=fromLabel(/^(?:portfolio|website)\s*:\s*/i);
 const year=fromLabel(/^(?:expected graduation|graduation(?: year)?)\s*:\s*/i);
 const firstLine=lines[0]||'';
 const candidateName=/^[\p{L}\p{M}'’-]+(?:\s+[\p{L}\p{M}'’-]+){1,4}$/u.test(firstLine)&&
   !/\b(?:resume|curriculum|vitae|engineer|developer|student|intern|college|university)\b/i.test(firstLine);
 const fields={
  name:fromLabel(/^(?:full )?name\s*:\s*/i)||(candidateName?firstLine:''),
  email:text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i)?.[0],
  phone:fromLabel(/^(?:phone|mobile|tel)\s*:\s*/i)||
    lines.find(line=>/^\+?[\d(][\d ()-]{8,22}\d$/.test(line)&&line.replace(/\D/g,'').length>=10),
  college:fromLabel(/^(?:college|institute|university)\s*:\s*/i)||
    lines.find(line=>line.length<140&&/\b(?:university|college|institute of technology)\b/i.test(line)),
  branch:fromLabel(/^(?:branch|major|field of study)\s*:\s*/i),
  year:year.match(/\b20\d{2}\b/)?.[0],
  experience:fromLabel(/^(?:total )?experience\s*:\s*(?=\d)/i),
  linkedin:asUrl(linked),github:asUrl(git),portfolio:url.test(site)?site:''
 };
 const heading=/^(?:technical )?skills\s*(?::\s*(.*))?$/i;
 const stop=/^(?:education|projects?|(?:work |professional )?experience|internships?|certifications?|achievements?|awards?|interests?|languages?|contact|references|publications|summary|objective)\s*(?::|$)/i;
 const idx=lines.findIndex(line=>heading.test(line));
 const skills=[];
 if(idx>=0){
  const inline=lines[idx].match(heading)[1];
  if(inline)skills.push(inline);
  for(const line of lines.slice(idx+1,idx+7)){
   if(stop.test(line))break;
   skills.push(line.replace(/^[•·*-]\s*/,''));
  }
 }
 return {
  profile:Object.fromEntries(Object.entries(fields).filter(([,value])=>value).map(([key,value])=>[key,value.slice(0,240)])),
  skills:skills.join(', ').slice(0,1400)
 };
}

function resumeImportPath(r,owner){
 return Boolean(owner&&/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(r?.id||'')&&
  r.path===owner+'/'+r.id+'.pdf');
}

class ResumeImportError extends Error {}

async function extractResumePdf(blob,c){
 if(!blob||blob.size<5||blob.size>importPdfMax||await blob.slice(0,5).text()!=='%PDF-')
  throw new ResumeImportError('Choose a valid PDF up to 5 MiB.');
 requireCurrent(c);
 const pdfjs=await import(resumePdfRoot+'pdf.mjs');
 requireCurrent(c);
 pdfjs.GlobalWorkerOptions.workerSrc=resumePdfRoot+'pdf.worker.mjs';
 const data=await blob.arrayBuffer();
 requireCurrent(c);
 const task=pdfjs.getDocument({
  data,isEvalSupported:false,useWasm:false,useWorkerFetch:false,disableFontFace:true,
  useSystemFonts:false,stopAtErrors:true,isOffscreenCanvasSupported:false,isImageDecoderSupported:false
 });
 let timer;
 async function extract(){
  const pdf=await task.promise;
  requireCurrent(c);
  if(pdf.numPages>importPagesMax)throw new ResumeImportError('Use a PDF of up to 10 pages, or paste its text.');
  let text='';
  for(let index=1;index<=pdf.numPages;index++){
   const page=await pdf.getPage(index);
   requireCurrent(c);
   try{
    const content=await page.getTextContent();
    requireCurrent(c);
    for(const item of content.items){
     if(typeof item.str!=='string')continue;
     text+=item.str+(item.hasEOL?'\n':' ');
     if(text.length>importTextMax)throw new ResumeImportError('This PDF has too much text. Paste the relevant section.');
    }
    text+='\n';
   }finally{page.cleanup()}
  }
  if(!text.trim())throw new ResumeImportError('No selectable text found. Paste resume text to continue.');
  return text;
 }
 try{
  return await Promise.race([extract(),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(new ResumeImportError('The PDF took too long. Paste its text to continue.')),10000);
  })]);
 }finally{
  clearTimeout(timer);
  void task.destroy().catch(()=>{});
 }
}

function showResumeImport(text=''){
 modal('Import resume details','<form id="resumeImportText"><div class="stack">'+
  '<p>Paste the relevant text. You can edit the suggestions before saving.</p>'+
  (!session?'<small>Use fictional details in the sample workspace.</small>'+btn('importSample','Use sample resume'):'')+
  area('Resume text','text',text,'required maxlength="'+importTextMax+'"')+
  '</div>'+submit('Review suggestions')+'</form>');
}

function reviewResumeImport(text,c){
 requireCurrent(c);
 if(!text||text.length>importTextMax)throw Error('Enter up to 48,000 characters of resume text.');
 const {profile,skills}=resumeSuggestions(text);
 const track=(state.tracks||[]).find(t=>t.id===state.activeTrack);
 const fields=importFields.map(([label,key,type])=>input(label,key,profile[key],type,'maxlength="240"')).join('');
 const help=Object.keys(profile).length||skills?'Check each suggestion. Blank fields keep their current values.':
  'No details were recognized. Enter any values you want to save.';
 modal('Review resume details','<form id="resumeImportSave" data-id="'+e(track?.id)+'"><p>'+help+'</p>'+
  '<div class="fields">'+fields+
  (track?area('Skills for '+e(track.name),'skills',skills,'maxlength="1400"'):'')+
  '</div>'+(track?'<small>Saving a nonblank skills field replaces this role’s current skills.</small>':'')+
  submit('Save reviewed details')+'</form>');
}

function applyResumeImport(next,values,trackId){
 const profile={...next.profile};
 let changed=false;
 for(const [,key,type] of importFields){
  const value=values[key]?.trim();
  if(!value)continue;
  if(value.length>240)throw Error('Use up to 240 characters per profile field.');
  if(type==='url'&&!/^https?:\/\/\S+$/i.test(value))throw Error('Enter a full HTTP or HTTPS profile link.');
  if(profile[key]!==value){profile[key]=value;changed=true}
 }
 const skills=values.skills?.trim();
 if(skills){
  if(skills.length>1400)throw Error('Use up to 1,400 characters for skills.');
  const track=(next.tracks||[]).find(t=>t.id===trackId);
  if(!track||trackId!==next.activeTrack)throw Error('The active role changed. Start the import again.');
  if(track.skills!==skills){track.skills=skills;changed=true}
 }
 if(!changed)throw Error('Add or edit at least one field before saving.');
 next.profile=profile;
}

extensions.actions.resumeImport=()=>showResumeImport();
extensions.actions.importSample=()=>{if(!session)showResumeImport(importSample)};
extensions.actions.resumeImportPdf=id=>{
 const c=workspaceContext();
 requireCurrent(c);
 const v=state.resumes.find(r=>r.id===id);
 if(!resumeImportPath(v,c.owner))throw Error('This private PDF is unavailable.');
 modal('Read resume PDF','<p>Read '+e(v.name)+' in this browser and review its suggested details. The original file stays in private storage.</p>'+
  '<footer>'+btn('close','Cancel')+btn('resumeReadPdf','Read PDF','primary',v.id)+'</footer>');
};
extensions.actions.resumeReadPdf=async id=>{
 const c=workspaceContext();
 requireCurrent(c);
 const v=state.resumes.find(r=>r.id===id);
 if(!resumeImportPath(v,c.owner))throw Error('This private PDF is unavailable.');
 let text;
 try{
  const {data,error}=await c.client.storage.from('tracker-resumes').download(v.path);
  requireCurrent(c);
  if(error||!data)throw new ResumeImportError('Could not download the PDF. Retry or paste its text.');
  text=await extractResumePdf(data,c);
 }catch(error){
  requireCurrent(c);
  if(error instanceof ResumeImportError)throw error;
  if(error?.name==='PasswordException')throw Error('The PDF is password protected. Paste its text to continue.');
  throw Error('Could not read the PDF. Retry or paste its text.');
 }
 reviewResumeImport(text,c);
};
extensions.forms.resumeImportText=(_next,v)=>reviewResumeImport(v.text,workspaceContext());
extensions.forms.resumeImportSave=(next,v,trackId)=>{
 const c=workspaceContext();
 requireCurrent(c);
 applyResumeImport(next,v,trackId);
 return save(next,'Reviewed details saved',c);
};
