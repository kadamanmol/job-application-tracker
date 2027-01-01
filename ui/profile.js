"use strict";
function progressFor(rows,days,today){
 return rows.filter(j=>submitted(j)&&j.date>=shift(today,1-days)&&j.date<=today).length;
}
function goalMeter(days,label,target){
 const n=progressFor(state.jobs,days,indiaDay());
 return '<div class="target">'+e(label)+'<progress value="'+Math.min(n,target)+'" max="'+target+'" aria-label="'+e(label)+'"></progress><b>'+n+' of '+target+'</b></div>';
}
extensions.goal=()=>goalMeter(1,'Daily goal',state.profile?.daily||20);
function careerTrack(){
 return (state.tracks||[]).find(t=>t.id===state.activeTrack);
}
screenFor('Profile','account','Manage your details, goals and preferred roles.','profileEdit','Edit profile',function(){
 const p=state.profile||{},track=careerTrack();
 const items=(state.tracks||[]).map(t=>btn('chooseTrack',e(t.name)+(track===t?' · Active':''),track===t?'primary':'',t.id)).join('');
 const info=(label,value)=>'<div><small>'+label+'</small><b>'+e(value||'—')+'</b></div>';
 $('content').innerHTML='<div class="profileGrid"><div class="stack"><article class="panel pad"><h2>'+e(p.name||'Student details')+'</h2><div class="profileFields">'+
  info('Email',p.email)+info('Phone',p.phone)+info('College',p.college)+info('Branch',p.branch)+info('Graduation',p.year)+info('Experience',p.experience)+info('LinkedIn',p.linkedin)+info('GitHub',p.github)+info('Portfolio',p.portfolio)+
  '</div></article><article class="panel pad stack"><h2>Application goals</h2>'+extensions.goal()+goalMeter(7,'Last 7 days',p.weekly||100)+'</article></div>'+
  '<article class="panel pad stack"><h2>Role profiles</h2><div class="flex">'+items+btn('newTrack',icon('plus',16)+'New role')+'</div>'+
  (track?'<h3>'+e(track.name)+'</h3>'+info('Skills',track.skills)+info('Preferred locations',track.locations)+info('Preferred resume',resumeName(track.resume))+btn('editTrack','Edit preferences','',track.id):'<p>Add a role such as AI Engineer to save your skills and preferred resume.</p>')+
  '<small>Switching roles leaves your existing submissions unchanged.</small></article></div>';
});
extensions.actions.profileEdit=()=>{
 const p=state.profile||{};
 modal('Edit profile','<form id="student"><p>'+(session?'Check your information before saving.':'Temporary workspace. Use fictional details only.')+'</p><div class="fields">'+
 [['Name','name'],['Email','email','email'],['Phone','phone','tel'],['College','college'],['Branch','branch'],['Graduation year','year'],['Experience','experience'],['LinkedIn','linkedin','url'],['GitHub','github','url'],['Portfolio','portfolio','url']].map(([label,key,type])=>input(label,key,p[key],type||'text','maxlength="240"')).join('')+
 input('Daily target','daily',p.daily||20,'number','min="1" max="1000" required')+
 input('Seven-day target','weekly',p.weekly||100,'number','min="1" max="7000" required')+'</div>'+submit('Save profile')+'</form>');
};
extensions.forms.student=(next,v)=>{
 next.profile={...v,daily:Number(v.daily),weekly:Number(v.weekly)};
 return save(next,'Profile saved');
};
extensions.actions.editTrack=id=>{
 const t=(state.tracks||[]).find(item=>item.id===id)||{};
 modal('Role preferences','<form id="track" data-id="'+e(t.id)+'"><div class="stack">'+input('Role','name',t.name,'text','required maxlength="85"')+
 area('Skills','skills',t.skills,'maxlength="1400"')+input('Preferred locations','locations',t.locations,'text','maxlength="250"')+
 '<label>Preferred resume<select name="resume">'+opt('','Choose per application',t.resume)+state.resumes.map(r=>opt(r.id,r.name,t.resume)).join('')+'</select></label></div>'+submit('Save and activate')+'</form>');
};
extensions.actions.newTrack=()=>extensions.actions.editTrack('');
extensions.actions.chooseTrack=id=>save({...state,activeTrack:id},'Active profile updated');
extensions.forms.track=(next,v,id)=>{
 const tracks=next.tracks||[];
 if(!v.name||tracks.some(t=>t.id!==id&&normalize(t.name)===normalize(v.name)))throw Error('Enter a unique role name.');
 const item={...v,id:id||uid()};
 next.tracks=id?tracks.map(t=>t.id===id?item:t):[...tracks,item];
 next.activeTrack=item.id;
 return save(next,'Role profile saved');
};
extensions.defaultResume=()=>careerTrack()?.resume||'';
