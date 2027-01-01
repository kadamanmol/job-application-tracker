"use strict";
function mapType(job){
 if(job.kind)return job.kind;
 if(/apprentice/i.test(job.role))return 'Apprenticeship';
 if(/\bintern(?:ship)?\b/i.test(job.role))return 'Internship';
 if(/trainee/i.test(job.role))return 'Graduate trainee';
 return 'Unspecified';
}
function mapRecords(jobs){
 const grouped=new Map();
 for(const j of jobs.filter(submitted)){
  const key=mapType(j);
  if(!grouped.has(key))grouped.set(key,[]);
  const date=j.due?'Due '+dayLabel(j.due,true):dayLabel(j.date,true);
  grouped.get(key).push([e(j.company),e(j.role),j.stage,e(j.reference||j.company),date,e(resumeName(j.resume)),j.id]);
 }
 return Array.from(grouped,([name,items])=>[e(name),name==='Internship'?'M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M22 9v8':paths.apps,items]);
}
screenFor('Application map','map','','page','Applications',function(){
 const totals=metrics(state.jobs),all=mapRecords(state.jobs);
 if(!all.length){$('content').innerHTML=blank('No submitted roles yet','Your map appears when you record your first submission.');return}
 let offset=0,rolePage=0,sets=all.slice(0,4);
 $('content').innerHTML='<div id="ap-ripple" aria-label="Applylog application map"><div class="shell" role="group" aria-label="Ripple sphere"><div class="topbar"><strong>Submitted roles</strong><span class="caption">By opportunity type</span><div class="switch" role="group" aria-label="Map view"><button type="button" class="cursor-interaction" data-view="focus" aria-pressed="false">Sphere</button><button type="button" class="cursor-interaction" data-view="map" aria-pressed="true">Map</button></div><button type="button" class="pause cursor-interaction" aria-label="Pause motion"></button></div><div class="frame"><svg class="web" aria-hidden="true"></svg><canvas class="cosmos" role="img" aria-label="An undulating three-dimensional wire sphere surrounded by a floating blue, lilac and pink dust halo"></canvas><div class="rootCount" hidden><strong>'+totals.sent+' applications</strong>'+totals.companies+' companies</div><div class="types" role="group" aria-label="Job types" hidden></div><div class="roles" role="group" aria-label="Applications" hidden></div></div><div class="pages"></div><div class="bottom" aria-live="polite"></div></div></div>';
const root=document.getElementById('ap-ripple');
const find=s=>root.querySelector(s);
const face=find('.cosmos'),ctx=face.getContext('2d',{alpha:true});
const frame=find('.frame'),threads=find('.web'),groups=find('.types'),list=find('.roles'),foot=find('.bottom'),pause=find('.pause'),tally=find('.rootCount');
const sphere=document.createElement('canvas'),body=sphere.getContext('2d');
const small=document.createElement('canvas'),glow=small.getContext('2d');
const glowLayer=document.createElement('canvas'),blur=glowLayer.getContext('2d');
small.width=small.height=glowLayer.width=glowLayer.height=132;
const {sin,cos,PI,sqrt,abs,max,min}=Math,TAU=2*PI;
let seed=239467;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const bell=()=>rand()+rand()+rand()+rand()-2;
const options={speed:1,relief:1,dust:1};
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
let halted=motion.matches, inMap=true,group=0,chosen=0,visible=true,clock=0,lastFrame=0,raf=0;
let width,height,x0,y0,radius,res,compact=false;
const ice=['#507bff','#816eff','#b691ff','#da80ff','#fa65ff','#ff85ec','#aaedff','#ebdafd'];
const particles=Array.from({length:5800},(_,i)=>{
 const theta=rand()*TAU;
 const spread=i%6===0 ? .29 : .132;
 return {theta,rad:1.295+bell()*spread,z:2*rand()-1,size:.29+.67*Math.pow(rand(),2.8),gain:.24+.73*rand(),speed:.014+.048*rand(),phase:TAU*rand(),rare:rand()>.92};
});
const cross=[];
function makeGrid(n){
 cross.length=0;
 for(let dir=0;dir<2;dir++){
  for(let j=1;j<n;j++){
   const fixed=(2*j/n-1);
   const h=sqrt(1-fixed*fixed);
   const strip=[];
   for(let k=0;k<=108;k++){
    const a=-.54+(PI+1.08)*k/108;
    const p=h*cos(a);
    strip.push([dir===0?p:fixed,dir===0?fixed:p,h*sin(a)]);
   }
   cross.push(strip);
  }
 }
}
function halo(c,x,y,r,rgb,strength){
 const a=c.createRadialGradient(x,y,0,x,y,r);
 a.addColorStop(0,'rgba('+rgb+','+strength+')');
 a.addColorStop(.5,'rgba('+rgb+','+strength*.38+')');
 a.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=a;c.fillRect(x-r,y-r,2*r,2*r);
}
function dye(c,r,lit){
 const g=c.createLinearGradient(-.87*r,-.67*r,.83*r,.73*r);
 const palettes=lit?['#65d5ff','#84a7ff','#b8acff','#eea1fa','#ff9df3']:['#1666ff','#383cff','#8b44fa','#c029fc','#fa17d6'];
 palettes.forEach((color,i)=>g.addColorStop(i*.25,color));
 return g;
}
let palette,shine;
function measure(){
 width=face.clientWidth;height=face.clientHeight;
 if(!width||!height)return;
 compact=root.clientWidth<=635;
 x0=width*(inMap&&!compact ? .167 : .5);
 y0=height*(inMap ? .46 : .5);
 radius=.70*(inMap?(compact?min(66,width*.185):min(width*.100,height*.254)):min(width*.274,height*.286));
 const ratio=min(2.5,max(1.4,window.devicePixelRatio||1));
 res=min(3,max(1.8,ratio));
 const dim=Math.ceil(4*radius*res);
 if(sphere.width!==dim){
   sphere.width=sphere.height=dim;
   makeGrid(radius<55?26:radius<90?32:radius<120?40:52);
   body.setTransform(res,0,0,res,dim/2,dim/2);
   palette=dye(body,radius,false);shine=dye(body,radius,true);
 }
 face.width=Math.round(width*ratio);face.height=Math.round(height*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);
 if(inMap){tally.style.top=(y0+radius*1.86+4)+'px';connect()}
 if(inMap)requestAnimationFrame(connect);
 draw(clock);
}
function draw(t){
 if(!width||!height||!palette)return;
 const r=radius, H=2*r, a=.17*sin(.26*t)-.29,ca=cos(a),sa=sin(a);
 const inh=1+.023*sin(t*1.04)+.005*sin(2.08*t-.6);
 const ref=options.relief;
 const p=body;
 p.globalAlpha=1;p.globalCompositeOperation='source-over';p.clearRect(-H-1,-H-1,2*H+2,2*H+2);
 p.globalCompositeOperation='lighter';
 halo(p,-.72*r,-.48*r,.93*r,'13,47,237',.30);
 halo(p,.64*r,.54*r,1.05*r,'184,12,217',.29);
 halo(p,.3*r,-.84*r,.78*r,'84,32,219',.21);
 const bins=Array.from({length:10},()=>new Path2D());
 const specks=new Path2D(),gems=new Path2D();
 const ct=sin(t*.37)*.21,tilt=cos(ct),st=sin(ct);
 for(let q=0;q<cross.length;q++){
  const line=cross[q];
  let lastX,lastY;
  for(let k=0;k<line.length;k++){
   const point=line[k],U=point[0],V=point[1],W=point[2];
   const xx=U*ca-V*sa,yy=U*sa+V*ca;
   const u=xx*tilt+W*st,v=yy,w=W*tilt-xx*st;
   const m=sin(5.3*u+2.9*v-3.4*w-1.07*t);
   const n=cos(6.6*v-3.8*u+2.6*w+.78*t);
   const h=sin(8.9*w+3.1*v+2.3*u+.83*t+1.2*m);
   const crest=.062*m+.050*n+.043*h+.019*sin(9.6*u-7.7*v+3.1*w-1.40*t);
   const radial=(inh+ref*crest)*.984;
   const dx=.041*sin(4.15*v+3.2*w+.74*t)+.021*cos(6.6*w-3.0*u+.57*t);
   const dy=.034*cos(4.5*u-3.85*w-.67*t)+.026*sin(3.9*v+6*w-.94*t);
   const z=w*radial;
   const lens=1/(1-.163*z);
   const X=(u*radial+ref*dx)*r*lens;
   const Y=(v*radial+ref*dy)*r*lens;
   const edge=max(0,1-abs(w-.145)*1.24);
   const light=w<-.12?max(.02,.22+w*.32):(.22+edge*.47+(.5+.5*h)*.17+crest*.92);
   const level=min(9,max(0,Math.floor(light*10)));
   if(k>0){bins[level].moveTo(lastX,lastY);bins[level].lineTo(X,Y)}
   lastX=X;lastY=Y;
   if(w>.06&&q%2===0&&k%3===0){
     const rad=(.28+edge*.44)*min(1,r/115);
     const path=light>.66?gems:specks;
     path.moveTo(X+rad,Y);path.arc(X,Y,rad,0,TAU);
   }
  }
 }
 p.lineCap='round';p.lineJoin='round';
 for(let i=0;i<10;i++){
  const l=i/9;
  p.lineWidth=(.43+.34*l)*(r<90 ? .9 : 1);
  p.strokeStyle=shine;
  p.globalAlpha=i<2 ? .05+i*.056:.105+.64*l;
  p.stroke(bins[i]);
 }
 p.globalAlpha=.65;p.fillStyle=shine;p.fill(specks);p.globalAlpha=.93;p.fillStyle='#fdeeff';p.fill(gems);
 p.lineWidth=r*.032;
 p.strokeStyle=palette;
 for(let i=4;i<10;i++){p.globalAlpha=.012*(i-3);p.stroke(bins[i])}
 const num=Math.round((r<80?2500:r<116?3800:5800)*options.dust);
 const base=min(1.16,max(.7,r/141));
 for(let i=0;i<num;i++){
  const b=particles[i];
  const angle=b.theta+t*b.speed+.042*sin(.52*t+b.phase),sx=cos(angle),sy=sin(angle);
  const rip=.028*sin(5*angle-t*.64)+.018*sin(8*angle+t*.45)+.025*sin(b.phase+t*.78);
  const rho=(b.rad+rip+.035*sin(t*1.04-.36+b.z*.48))*r;
  const x=rho*sx*(1+.04*b.z),y=rho*sy*(1+.04*b.z);
  const f=min(1,max(0,(rho/r-.85)*3.6))*min(1,max(0,((inMap?1.67:1.86)-rho/r)*(inMap?4.5:2.75)));
  if(f<.02)continue;
  const size=b.size*base*(1+.33*b.z);
  const col=min(5,max(0,Math.floor(2.9+1.96*sx+1.64*sy)));
  p.fillStyle=ice[b.rare?(col<3?6:7):col];
  p.globalAlpha=f*b.gain*(.80+.18*sin(1.4*t+b.phase))*(.94+.06*b.z);
  p.beginPath();p.arc(x,y,size,0,TAU);p.fill();
 }
 p.globalAlpha=1;
 glow.clearRect(0,0,132,132);glow.drawImage(sphere,0,0,132,132);
 blur.clearRect(0,0,132,132);blur.filter='blur(2.6px)';blur.drawImage(small,0,0);blur.filter='none';
 ctx.clearRect(0,0,width,height);
 ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha=.75;ctx.drawImage(glowLayer,x0-H,y0-H,2*H,2*H);
 ctx.globalAlpha=1;ctx.drawImage(sphere,x0-H,y0-H,2*H,2*H);
 ctx.globalAlpha=.66;ctx.drawImage(glowLayer,x0-H,y0-H,2*H,2*H);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}

const svg=(path,w=16)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="'+path+'"/></svg>';
const badges={Rejected:'#f59caa',Shortlisted:'#adc3ff',Withdrawn:'#aca5bc',Assessment:'#ecc998',Interview:'#9fd4b7',Applied:'#b79deb',Offer:'#f5d58d'};
const status=s=>'<span class="state" style="--tone:'+(Object.hasOwn(badges,s)?badges[s]:'#b79deb')+'">'+e(s)+'</span>';
function connect(){
 const container=frame.getBoundingClientRect();
 const centers=box=>Array.from(box.children).map(item=>{
  const b=item.getBoundingClientRect();
  return {x:b.left-container.left,y:b.top-container.top+b.height*.5,end:b.right-container.left}
 });
 const left=centers(groups),right=centers(list),at=left[group];
 if(!at||!inMap||!radius)return;
 const line=(ax,ay,bx,by,active)=>{
  const dx=(bx-ax)*.47;
  const path='M'+ax+' '+ay+' C'+(ax+dx)+' '+ay+' '+(bx-dx)+' '+by+' '+bx+' '+by;
  return '<path d="'+path+'" fill="none" stroke="'+(active?'#e7c699':'#b2a1c4')+'" stroke-opacity="'+(active ? .98 : .48)+'" stroke-width="'+(active?1:.68)+'"/>';
 };
 const radial=(name,color,alpha)=>{
  const stops=[[0,0],[1.77,0],[1.87,.055],[2.01,.32],[2.18,.72],[2.36,.94],[2.50,1]];
  return '<radialGradient id="apfade-'+name+'" gradientUnits="userSpaceOnUse" cx="'+x0+'" cy="'+y0+'" r="'+(radius*2.5)+'">'+stops.map(([d,k])=>'<stop offset="'+(d/2.5)+'" stop-color="'+color+'" stop-opacity="'+alpha*k+'"/>').join('')+'</radialGradient>';
 };
 let shapes='<defs>'+radial('gold','#efd3aa',.94)+radial('silk','#bdacd3',.60)+'</defs>';
 const stem=(d,active)=>'<path d="'+d+'" fill="none" stroke="url(#apfade-'+(active?'gold':'silk')+')" stroke-width="'+(active ? .93 : .72)+'" stroke-linecap="round"/>';
 if(!compact){
  left.forEach((n,i)=>{
   const ax=x0+radius*1.48;
   const diff=n.y-y0;
   const gap=n.x-ax;
   const d='M'+ax+' '+y0+' C'+(ax+gap*.43)+' '+(y0+diff*.04)+' '+(n.x-gap*.50)+' '+n.y+' '+n.x+' '+n.y;
   shapes+=stem(d,i===group);
  });
 }else{
  const ax=x0-radius*1.42,ay=y0+radius*.54;
  const d='M'+ax+' '+ay+' C'+(ax*.63)+' '+(ay+10)+' 5 146 5 216 V'+(at.y-5)+' Q5 '+at.y+' '+at.x+' '+at.y;
  shapes+=stem(d,true);
 }
 right.forEach((n,i)=>{if(i!==chosen)shapes+=line(at.end,at.y,n.x,n.y,false)});
 const sel=right[chosen];
 if(sel)shapes+=line(at.end,at.y,sel.x,sel.y,true);
 threads.innerHTML=shapes;
}
function showFoot(){
 if(!inMap){
  foot.innerHTML='<span class="motionstate"><span class="star"></span>'+(halted?'Paused':'Surface flow')+'</span><span class="separator"></span><span>'+totals.sent+' applications · '+totals.companies+' companies</span>';
 }else{
  const a=sets[group][2][chosen];
  foot.innerHTML='<div class="readout"><strong>'+a[3]+'</strong>'+status(a[2])+'<span>'+a[4]+'</span><span>'+svg('M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h4')+a[5]+'</span>'+btn('detail','Open record','action',a[6])+'</div>';
 }
}
function paintList(animate){
 const last=Math.ceil(all.length/4),pages=Math.ceil(all[offset+group][2].length/8);
 const pager=(name,label,number,total)=>total<2?'':'<span><button type="button" data-turn="'+name+'" data-step="-1" aria-label="Previous '+label+'" '+(number===1?'disabled':'')+'>←</button>'+label+' '+number+' / '+total+'<button type="button" data-turn="'+name+'" data-step="1" aria-label="Next '+label+'" '+(number===total?'disabled':'')+'>→</button></span>';
 const bar=find('.pages');
 bar.innerHTML=inMap?pager('type','Types',offset/4+1,last)+pager('role','Roles',rolePage+1,pages):'';
 sets=all.slice(offset,offset+4).map(([name,shape,jobs],i)=>[name,shape,jobs.slice(i===group?rolePage*8:0,i===group?rolePage*8+8:8)]);
 groups.innerHTML=sets.map(([s,d,jobs],i)=>'<button type="button" class="cursor-interaction" aria-pressed="'+(group===i)+'" data-group="'+i+'">'+svg(d,18)+'<span>'+s+'</span><span class="num">'+all[offset+i][2].length+'</span></button>').join('');
 list.innerHTML=sets[group][2].map(([company,role,stage],i)=>'<button type="button" class="cursor-interaction" data-job="'+i+'" aria-pressed="'+(chosen===i)+'"><span><b>'+company+'</b>'+role+'</span>'+status(stage)+'</button>').join('');
 if(animate&&!halted&&list.animate)list.animate([{opacity:.2,transform:'translateY(0)'},{opacity:1,transform:'translateY(0)'}],{duration:310,easing:'ease-out'});
 showFoot();
 if(inMap){connect();requestAnimationFrame(connect)}
}
function drawPause(){
 pause.setAttribute('aria-label',halted?'Play motion':'Pause motion');
 pause.innerHTML=svg(halted?'M7 4l13 8-13 8z':'M8 5v14M16 5v14',17);
}
function changeView(){
 frame.classList.toggle('map',inMap);
 [groups,list,tally,threads].forEach(el=>{el.hidden=!inMap});
 if(!inMap)threads.innerHTML='';
 root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='map')===inMap)));
 paintList(false);drawPause();measure();
}
function tick(ms){
 raf=0;
 if(halted||!visible||document.hidden)return;
 if(!lastFrame||ms-lastFrame>=30){
  if(lastFrame)clock+=min(.07,(ms-lastFrame)/1000)*options.speed;
  lastFrame=ms;draw(clock);
 }
 raf=requestAnimationFrame(tick);
}
function sync(){
 if(raf)cancelAnimationFrame(raf);raf=0;lastFrame=0;
 if(!halted&&visible&&!document.hidden)raf=requestAnimationFrame(tick);
}

root.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 const keyboard=ev.detail===0;
 if(b.dataset.turn){
  const step=Number(b.dataset.step);
  if(b.dataset.turn==='type'){offset+=4*step;group=0;rolePage=0}
  else rolePage+=step;
  chosen=0;paintList(true);
  const nextButton=root.querySelector('[data-turn="'+b.dataset.turn+'"][data-step="'+step+'"]');
  if(nextButton&&!nextButton.disabled)nextButton.focus({preventScroll:true});
  else groups.children[group].focus({preventScroll:true});
 }else if(b===pause){halted=!halted;drawPause();showFoot();sync()}
 else if(b.dataset.view){inMap=b.dataset.view==='map';changeView()}
 else if(b.dataset.group!==undefined){
  group=+b.dataset.group;rolePage=0;chosen=0;paintList(true);if(keyboard)groups.children[group].focus({preventScroll:true})
 }else if(b.dataset.job!==undefined){
  chosen=+b.dataset.job;paintList(false);if(keyboard)list.children[chosen].focus({preventScroll:true})
 }

});
let delta=0,prev=0,lockUntil=0;
frame.addEventListener('wheel',ev=>{
 if(!inMap||compact||ev.ctrlKey||ev.metaKey||abs(ev.deltaY)<abs(ev.deltaX))return;
 const step=Math.sign(ev.deltaY),target=group+step;
 if(!sets[target]||!step)return;
 ev.preventDefault();
 const now=performance.now();
 if(now<lockUntil)return;
 if(now-prev>200||Math.sign(delta)!==step)delta=0;
 prev=now;delta+=ev.deltaY*(ev.deltaMode?28:1);
 if(abs(delta)<48)return;
 delta=0;lockUntil=now+490;group=target;rolePage=0;chosen=0;paintList(true);
},{passive:false});

const controller=new AbortController();
const opts={signal:controller.signal};
motion.addEventListener('change',ev=>{halted=ev.matches;drawPause();showFoot();sync()},opts);
document.addEventListener('visibilitychange',sync,opts);
const resize=new ResizeObserver(measure);
resize.observe(frame);
const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
 visible=entries[0].isIntersecting;sync()
}):null;
observer?.observe(face);
changeView();sync();
return ()=>{
 halted=true;sync();
 controller.abort();
 resize.disconnect();
 observer?.disconnect();
};
});
