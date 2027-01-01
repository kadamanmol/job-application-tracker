"use strict";
const screens = new Map();
const extensions = {actions:Object.create(null),forms:Object.create(null)};
let leaveScreen;
function screenFor(title,key,description,action,label,draw){
 screens.set(title,{title,key,description,action,label,draw});
}
const mark='<svg viewBox="0 0 30 29" width="26" height="26" aria-hidden="true"><defs><linearGradient id="arpfold" x1=".2" x2=".75" y1=".85" y2=".1"><stop stop-color="#ffebd4"/><stop offset="1" stop-color="#b497ed"/></linearGradient><linearGradient id="arpedge" x1=".2" x2=".75" y1=".9" y2=".1"><stop stop-color="#fbe7de"/><stop offset="1" stop-color="#ab7ce8"/></linearGradient></defs><path d="M1 24L11 4Q12 2 15 2h3l3 6-8 16q-1 2-4 2H3Q0 26 1 24" fill="url(#arpfold)"/><path d="M12 3Q18 0 20 4l9 19q1 3-2 3h-5q-3 0-4-3l-7-16q-1-3 1-4" fill="url(#arpedge)"/></svg>';
const navPaths={
 map:'M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M15 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0M6 9l5 7m2 0 5-7M8 6h8',
 bell:'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4z M10 20q2 3 4 0',
 gear:'M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6M9 4l1-2h4l1 2 2 1 3 0 2 4-2 2v2l2 2-2 4h-3l-2 1-1 2h-4l-1-2-2-1H4l-2-4 2-2v-2L2 9l2-4h3Z'
};
function render(){
 if(typeof leaveScreen==='function')leaveScreen();
 leaveScreen=null;
 Object.assign(paths,navPaths);
 const screen=screens.get(page)||screens.get('Applications');
 const attention=state.queue.length+deadlineList(state.jobs).filter(x=>x.notify).length;
 const nav=[...screens.values()].map(({title,key})=>btn('page',icon(key,21)+(key==='mail'&&state.queue.length?'<span class="count">'+state.queue.length+'</span>':''),title===page?'active':'',title,title)).join('');
 $('nav').innerHTML='<div class="brand">'+mark+'</div>'+nav+'<div class="spacer"></div>'+
 btn('theme',icon(dark?'sun':'moon',21),'','','Switch to '+(dark?'light':'dark')+' mode')+
 btn('workspace',icon('gear',21),'','','Workspace setup');
 const identity=state.profile?.name||mode;
 const sub=session?'Private workspace':'Temporary · resets on refresh';
 const top='<div class="mast"><strong>Applylog</strong><div class="who"><span class="avatar">'+icon('account')+'</span><span>'+e(identity)+'<small>'+e(sub)+'</small></span></div>'+
 btn('page',icon('bell')+(attention?' '+attention:''),'notify','Needs review','Review messages and upcoming deadlines')+'</div>';
 const {title,description,action,label,draw}=screen;
 const target=action==='page'?'Applications':'';
 const heading='<header class="head"><div><h1>'+e(title)+'</h1>'+(description?'<p>'+e(description)+'</p>':'')+'</div><div class="flex">'+
 (title==='Applications'&&extensions.goal?extensions.goal():'')+(action?btn(action,icon(action==='page'?'apps':action==='profileEdit'?'edit':'plus')+e(label),'primary',target):'')+'</div></header>';
 $('main').innerHTML=top+trialPanel()+heading+'<div id="deadlineAlert" role="status"></div><div id="content"></div>';
 leaveScreen=draw();
 refreshReminders(true);
}
