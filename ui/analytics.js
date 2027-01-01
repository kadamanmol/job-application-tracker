"use strict";
screenFor('Analytics','chart','Outcomes by submission date · India time','page','Applications',function(){
 $('content').innerHTML='<div class="tools"><select aria-label="Date range" id="range">'+opts(['All time','Today','Last 7 days','Last 30 days'],'All time')+'</select><select id="group" aria-label="Group outcomes by">'+opts(['Resume','Source','Role','Company'],'Resume')+'</select></div><section id="summary"></section>';
 stats();
});
function cohort(rows,days,today){
 return rows.filter(j=>submitted(j)&&(!days||j.date>=shift(today,1-days)&&j.date<=today));
}
function groupOutcomes(jobs,by){
 const result=new Map();
 for(const j of jobs){
  const label=[resumeName(j.resume),j.source||'Unknown',j.role,j.company][by];
  const key=by===0?j.resume||'':normalize(label);
  if(!result.has(key))result.set(key,{label,jobs:[]});
  result.get(key).jobs.push(j);
 }
 return Array.from(result.values(),g=>({label:g.label,...metrics(g.jobs)})).sort((a,b)=>b.sent-a.sent);
}
function stats(){
 const days=[0,1,7,30][$('range').selectedIndex];
 const jobs=cohort(state.jobs,days,indiaDay()), m=metrics(jobs);
 const groups=groupOutcomes(jobs,$('group').selectedIndex);
 const lines=groups.map(g=>'<tr><td><b>'+e(g.label)+'</b></td><td>'+g.sent+'</td><td>'+g.companies+'</td><td>'+g.passed+'</td><td><div class="rateBar"><meter min="0" max="'+g.sent+'" value="'+g.passed+'" aria-label="Positive replies"></meter>'+g.rate+'</div></td><td>'+g.rejected+'</td><td>'+g.offers+'</td></tr>').join('');
 const follow=[[m.active,'In progress'],[m.pending,'Without receipt'],[m.waiting,'Waiting 7+ days'],[m.rejected,'Rejected']];
 $('summary').innerHTML=cards(jobs)+'<div class="outcomes">'+follow.map(([value,label])=>'<span><strong>'+value+'</strong>'+label+'</span>').join('')+'</div>'+
 (lines?'<div class="panel scroll"><table class="table"><thead><tr><th>'+e($('group').value)+'</th><th>Applied</th><th>Companies</th><th>Positive</th><th>Positive rate</th><th>Rejected</th><th>Offers</th></tr></thead><tbody>'+lines+'</tbody></table></div>':blank('No submissions in this period','Try a wider range. Drafts are excluded.'))+
 '<p class="small">A shortlist, assessment, interview or offer counts once per application. Later rejections keep previous milestones. Lines show the last 14 submission days within the selection.</p>';
}
