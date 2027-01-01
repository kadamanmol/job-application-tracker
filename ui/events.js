"use strict";
function classify(message){
  const s=normalize(message.split(/\n(?:>|on .+ wrote:|from:)/i)[0]);
  const patterns=[
    ['Rejected',/not (?:be )?(?:moving|proceeding) (?:with|forward)|moving forward with other candidates|application (?:was |is )?(?:unsuccessful|rejected)|regret to inform you that (?:we |you ).*(?:not|unable)/],
    ['Offer',/pleased to offer|offer letter|extend (?:an? )?offer/],
    ['Interview',/invite you (?:for|to) (?:an? )?(?:\w+ )?interview|schedule (?:your|an) interview|interview (?:invitation|scheduled|is scheduled)/],
    ['Assessment',/complete (?:the |an |your )?(?:online |technical |coding )?(?:assessment|test)|assessment invitation/],
    ['Shortlisted',/shortlisted|selected for the next round/],
    ['Receipt',/received your application|thank you for applying|application (?:submitted|received|confirmation)/]
  ];
  const hits=patterns.filter(([,r])=>r.test(s)).map(([k])=>k);
  if(/not (?:been )?(?:selected|shortlisted)|cancel(?:led|ed)|reschedul|no longer|on hold|do not|if you|in case|postpon|if selected|not invited|not scheduled|not shortlisted|not been invited|not extending|no offer|no interview|tentative|withdraw/.test(s)) return 'Unclear';
  return hits.length===1 ? hits[0] : 'Unclear';
}
function candidates(jobs,company,role,reference){
  if(!normalize(company)) return [];
  return jobs.filter(j=>normalize(j.company)===normalize(company) && (!normalize(role)||normalize(j.role)===normalize(role)) && (!normalize(reference)||normalize(j.reference)===normalize(reference)));
}
function processMessage(state,mail,at,choice){
 if(!mail.id)return 'Ignored';
 if(state.seen.includes(mail.id))return 'Already processed';
 const queued=state.queue.find(q=>q.id===mail.id);
 if(queued&&!choice)return 'Needs review';
 const matches=candidates(state.jobs,mail.company,mail.role,mail.reference);
 const job=choice?state.jobs.find(j=>j.id===choice):
  matches.length===1&&(normalize(mail.role)||normalize(mail.reference))?matches[0]:null;
 const event=mail.event;
 const stale=mail.receivedAt&&job&&(
  (job.date&&indiaDay(Date.parse(mail.receivedAt))<job.date)||
  Date.parse(mail.receivedAt)<Date.parse(job.history?.[0]?.receivedAt||job.history?.[0]?.at));
 const conflict=job?.due&&event!=='Receipt'&&(
  job.stage!==event||mail.due&&job.due!==mail.due||
  job.dueTime&&mail.dueTime&&job.dueTime!==mail.dueTime);
 if(!job||![...positive,'Rejected','Receipt'].includes(event)||
    (!choice&&(mail.review||stale||conflict||job.stage==='Draft'||
      (event!=='Receipt'&&(!openJob(job)||stages.indexOf(event)<stages.indexOf(job.stage)))))){
  if(!queued)state.queue.unshift(mail);
  return 'Needs review';
 }
 const patch=event==='Receipt'?{confirmed:true,...(job.stage==='Draft'?{stage:'Applied'}:{})}:{stage:event};
 if(['Interview','Assessment'].includes(event)&&mail.due){
  patch.due=mail.due;
  const edited=queued&&queued.due!==mail.due&&queued.dueTime===mail.dueTime&&!mail.timeConfirmed;
  patch.dueTime=edited?'':mail.dueTime||(job.due===mail.due?job.dueTime:'')||'';
 }
 if(patch.stage&&!openJob(patch))patch.dueTime='';
 const next=revise(job,patch,at,(choice?'Reviewed':'Matched')+' message · '+event);
 if(mail.receivedAt&&!choice)next.history[0].receivedAt=mail.receivedAt;
 state.jobs[state.jobs.indexOf(job)]=next;
 state.seen.push(mail.id);
 state.queue=state.queue.filter(q=>q.id!==mail.id);
 return 'Application updated';
}

// Sender display names alone are not sufficient to match a student record.
function recruitmentFacts(jobs,content){
 const fields={company:new Set(),role:new Set(),reference:new Set()};
 const put=(key,value)=>fields[key].add(normalize(value));
 for(const line of content.split(/[\n|;]/)){
  const pair=line.trim().match(/^(company|employer|role|position|job title|job id|job ref(?:erence)?|requisition id)\s*[:#-]\s*(.+)$/i);
  if(!pair)continue;
  const key=/^(company|employer)$/i.test(pair[1])?'company':/^(role|position|job title)$/i.test(pair[1])?'role':'reference';
  put(key,pair[2].replace(/\.$/,''));
 }
 const lines=content.split(/\n/).map(normalize);
 for(const j of jobs){
  const c=normalize(j.company),r=normalize(j.role);
  if(!c||!r)continue;
  const pair=[r+' at '+c,c+' | '+r,r+' | '+c,c+' - '+r,r+' - '+c,c+' — '+r,r+' — '+c];
  if(lines.some(line=>pair.some(s=>line===s||line.endsWith(': '+s)||
    ['thank you for applying for ','thank you for applying to ','we received your application for '].some(prefix=>line===prefix+s+'.'||line===prefix+s)))){
   put('company',c);put('role',r);
  }
 }
 const [company='',role='',reference='']=Object.values(fields).map(v=>[...v][0]);
 const known=jobs.find(j=>normalize(j.company)===company);
 const knownRole=jobs.find(j=>normalize(j.company)===company&&normalize(j.role)===role);
 return {company:known?.company||company,role:knownRole?.role||role,reference,
  review:Object.values(fields).some(s=>s.size>1)};
}
function recruitmentDeadline(content){
 const text=normalize(content);
 const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
 const dates=[...text.matchAll(/\b(\d{4}-\d\d-\d\d)(?:t(\d\d:\d\d)(?::\d\d)?(z|[+-]\d\d:\d\d))?|\b(\d{1,2}) (jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?),? (\d{4})\b/g)];
 if(/\b(?:tomorrow|today|tonight|next week|within \d+|next \w+day|by eod|midnight|noon)\b|\d[/.]\d/.test(text)||dates.length>1)return {review:true};
 if(!dates.length)return /\b(?:deadline|due|scheduled for|by \d|at \d)\b|\d:\d\d/.test(text)?{review:true}:{};
 if(!/\b(?:deadline|due|before|by|scheduled for|on)\s*:?\s*$/.test(text.slice(0,dates[0].index)))return {review:true};
 const [raw,day,clock,offset,d,m,y]=dates[0];
 const pad=v=>String(v).padStart(2,'0');
 const due=day||y+'-'+pad(months.indexOf(m.slice(0,3))+1)+'-'+pad(d);
 const ms=Date.parse(due+'T00:00:00Z');
 if(!Number.isFinite(ms)||iso(new Date(ms))!==due)return {review:true};
 const tail=text.slice(dates[0].index+raw.length).replace(/[.!]$/,'').trim();
 if(clock){
  const instant=Date.parse(due+'T'+clock+offset.toUpperCase());
  if(tail||!Number.isFinite(instant))return {review:true};
  return {due:indiaDay(instant),dueTime:new Date(instant+19800000).toISOString().slice(11,16)};
 }
 if(!tail)return {due,dueTime:''};
 const t=tail.match(/^,?\s*(?:at )?(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*ist$/);
 if(!t||(!t[3]&&!t[2])||(t[3]?(+t[1]<1||+t[1]>12):+t[1]>23))return {review:true};
 const hour=t[3]?+t[1]%12+(t[3]==='pm'?12:0):+t[1];
 return {due,dueTime:pad(hour)+':'+(t[2]||'00')};
}
function ingestRecruitment(state,raw,at){
 const id=raw?.id;
 if(typeof id!=='string'||!id.trim())return 'Ignored';
 if(state.seen.includes(id)||state.queue.some(q=>q.id===id))return 'Already processed';
 const subject=String(raw.subject||'').slice(0,280);
 const reply=String(raw.text||'').replace(/\r/g,'').split(/^\s*(?:>|on .+ wrote:|from:|--+\s*(?:original|forwarded) message)/im)[0].trim();
 const content=subject+'\n'+reply.slice(0,8000);
 const event=classify(content);
 if(event==='Unclear'&&!/\b(?:application|candidate|interview|assessment|offer letter|shortlist\w*|recruitment|hiring|coding test|job id|applying)\b/i.test(content))return 'Ignored';
 if(/\b(?:job alerts?|jobs? recommended for you|new jobs? matching|jobs? you may like)\b/i.test(subject))return 'Ignored';
 const facts=recruitmentFacts(state.jobs,content);
 const deadline=['Assessment','Interview'].includes(event)||/reschedul/i.test(subject)?recruitmentDeadline(content):{};
 const valid=Number.isFinite(Date.parse(raw.receivedAt));
 const review=facts.review||deadline.review||!valid||reply.length>8000||raw.truncated===true||
   (deadline.due&&deadline.due<indiaDay(Date.parse(raw.receivedAt)));
 const suggestion=event==='Unclear'&&/reschedul/i.test(subject)?(/assessment/i.test(subject)?'Assessment':/interview/i.test(subject)?'Interview':event):event;
 const mail={id,event:suggestion,...facts,...deadline,review:!!review||suggestion!==event,receivedAt:valid?raw.receivedAt:'',
  text:content.trim().slice(0,1800),sender:String(raw.from||'').slice(0,240)};
 return processMessage(state,mail,at);
}
