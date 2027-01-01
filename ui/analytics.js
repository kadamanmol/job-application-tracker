"use strict";
screenFor('Analytics', 'chart', 'Outcomes grouped by submission date.', 'page', 'Applications', function () {
  $('content').innerHTML='<div class="tools"><select aria-label="Date range" id="range">'+opts(['All time','Today','Last 7 days','Last 30 days'],'All time')+'</select><select id="group" aria-label="Group outcomes by">'+opts(['Resume','Source','Role','Company'],'Resume')+'</select></div><section id="summary"></section>';
  stats();

});
function stats(){
 const days=[0,1,7,30][$('range').selectedIndex];
 const jobs=state.jobs.filter(j=>submitted(j)&&(!days||j.date>=shift(indiaDay(),1-days)&&j.date<=indiaDay()));
 const m=metrics(jobs), groups=new Map();
 for(const j of jobs){
  const name=[resumeName(j.resume),j.source||'Unknown',j.role,j.company][$('group').selectedIndex];
  if(!groups.has(name))groups.set(name,[]);groups.get(name).push(j);
 }
 $('summary').innerHTML=cards(jobs)+'<div class="panel scroll"><table class="table"><thead><tr><th>'+e($('group').value)+'</th><th>Applied</th><th>Positive</th><th>Rate</th><th>Rejected</th><th>Offers</th></tr></thead><tbody>'+
 Array.from(groups,([key,list])=>{const g=metrics(list);return '<tr>'+[key,g.sent,g.passed,g.rate,g.rejected,g.offers].map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>'}).join('')+
 '</tbody></table><div class="foot">'+m.active+' in progress · '+m.pending+' without a receipt · '+m.waiting+' waiting 7+ days · '+m.rejected+' rejected</div></div><p class="small">Positive replies include shortlists, assessments, interviews and offers. Lines show submissions by day for the last 14 days within the selected group. An application may reach multiple milestones.</p>';
}

