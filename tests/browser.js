"use strict";
const frame=document.getElementById('trial'),run=document.getElementById('run');
const statusLine=document.getElementById('status'),results=document.getElementById('results');
const wait=ms=>new Promise(done=>setTimeout(done,ms));
const find=selector=>frame.contentDocument.querySelector(selector);
async function until(predicate,label){
 const limit=Date.now()+6000;
 while(!predicate()){
  if(Date.now()>limit)throw Error(label);
  await wait(30);
 }
}
function pass(label,condition){
 if(!condition)throw Error(label);
 const li=document.createElement('li');li.textContent=label;results.append(li);
}
async function click(selector){
 await until(()=>find(selector),'Missing control '+selector);
 const control=find(selector);
 if(control.disabled)throw Error('Disabled control '+selector);
 control.click();
 await wait(70);
 await until(()=>!find('[aria-busy="true"]'),'Pending action '+selector);
}
// ASCII fixture only. All offsets and lengths are byte counts.
function syntheticResume(){
 const stream=[
  'BT /F1 12 Tf 54 730 Td',
  '(Name: Anika Example) Tj 0 -20 Td',
  '(Email: anika@example.invalid) Tj 0 -20 Td',
  '(Skills: Python, SQL) Tj ET'
 ].join('\n')+'\n';
 const sections=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'
 ];
 let pdf='%PDF-1.4\n';
 const offsets=[];
 sections.forEach((value,i)=>{
  offsets.push(String(pdf.length).padStart(10,'0'));
  pdf+=(i+1)+' 0 obj\n'+value+'\nendobj\n';
 });
 const start=pdf.length;
 pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(o=>o+' 00000 n \n').join('');
 return pdf+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
}
async function pdfTrial(check){
 const app=frame.contentWindow;
 const ctx=app.workspaceContext();
 check('Isolated trial without cloud session',!ctx.client&&!ctx.owner);
 const bytes=syntheticResume();
 const blob=new Blob([bytes],{type:'application/pdf'});
 const text=await app.extractResumePdf(blob,ctx);
 const {profile,skills}=app.resumeSuggestions(text);
 check('Extract one-page PDF',profile.name==='Anika Example'&&profile.email==='anika@example.invalid'&&skills.includes('SQL'));
 let rejected=false;
 try{await app.extractResumePdf(new Blob(['Invalid PDF'],{type:'application/pdf'}),ctx)}catch(err){rejected=err.message.includes('valid PDF')}
 check('Reject incorrect header',rejected);
}

async function browserTrial(width){
 frame.width=String(width);
 const loaded=new Promise((resolve,reject)=>{
  const limit=setTimeout(()=>reject(Error('Trial load timed out')),12000);
  frame.onload=()=>{clearTimeout(limit);resolve()};
 });
 frame.src='../index.html?trial=1';
 await loaded;
 await until(()=>find('.trialBar'),'Isolated trial failed to load');
 const check=(label,flag)=>pass(width+' px · '+label,flag);
 const action=a=>'[data-act="'+a+'"]';
 const page=name=>click('nav [data-act="page"][data-id="'+name+'"]');
 const counts=()=>Array.from(frame.contentDocument.querySelectorAll('.deskTotals strong'),s=>s.textContent).join('/');
 const fits=()=>frame.contentDocument.documentElement.scrollWidth<=frame.contentWindow.innerWidth+1;
 const receive=()=>click(action('trialNext'));
 async function approve(id){
  await click('.trialBar '+action('review'));
  const select=find('#review select[name=match]');
  if(id)select.value=id;
  if(!select.value)throw Error('No matching job');
  await click('#review button[type=submit]');
  check('Review saved',!find('dialog[open]'));
 }
 check('Draft excluded and layout fits',counts()==='2/0/0/0'&&fits());
 const theme=frame.contentDocument.documentElement.classList;
 const dark=theme.contains('dark');
 await click(action('theme'));check('Switch theme',theme.contains('dark')!==dark);
 await receive();check('Receipt stays separate',counts()==='2/0/0/0');
 await receive();check('Assessment advances once',counts()==='2/1/0/0'&&find('#records').textContent.includes('17:00 IST'));
 await receive();await approve();
 await page('Needs review');
 check('Rescheduled time',find('#deadlineRows').textContent.includes('15:00'));
 await receive();await approve();
 check('Interview',counts()==='2/1/1/0');
 await receive();await approve('ar2');
 await receive();await approve();
 check('Offer clears alerts',counts()==='2/1/1/1'&&!find('.deadlineJump'));
 await click('[data-act=view][data-id=Board]');check('Board renders',find('.board'));
 await click('[data-act=view][data-id=Calendar]');check('Calendar renders',find('.month'));
 await page('Application map');
 await until(()=>find('.web path'),'Map connections missing');
 check('Map count and viewport',find('.rootCount').textContent.includes('2 applications')&&fits());
 await click('.pause');
 await page('Resumes');await click(action('resumeImport'));await click(action('importSample'));
 await click('#resumeImportText button[type=submit]');
 check('Resume suggestions require approval',find('#resumeImportSave input[name=name]').value==='Aarav Example');
 await click('#resumeImportSave button[type=submit]');await page('Profile');
 check('Verified profile',find('#content').textContent.includes('Aarav Example'));
 await page('Analytics');check('Statistics',find('#summary table'));
 if(width===375)await pdfTrial(check);
}
run.onclick=async()=>{
 run.disabled=true;results.replaceChildren();frame.hidden=false;
 try{
  for(const width of [1280,375]){
   statusLine.textContent='Checking '+width+' px…';await browserTrial(width);
  }
  statusLine.textContent=results.children.length+' checks passed';
 }catch(error){statusLine.textContent='Stopped · '+error.message}
 finally{run.disabled=false}
};
