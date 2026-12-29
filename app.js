'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), mobile=matchMedia('(max-aspect-ratio:1/1)');
const clamp=v=>Math.max(0,Math.min(1,v)), ramp=(t,a,b)=>clamp((t-a)/(b-a));
const mix=$('#mix'), menu=$('#toc'), benefit=$('#benefit'), rail=$('nav'),track=$('.track');
const number=i=>String(i+1).padStart(2,'0');
let w,h,dpr,step,W,H,current=-1,raf=0,active=[],mx=0,my=0;

function jump(i,quick=false){
  i=Math.max(0,Math.min(LAST,i));
  if(menu.open) menu.close();
  window.scrollTo({top:Math.round(i*step),behavior:quick||reduced.matches?'instant':'smooth'});
}

const scenes=$$('section').map((el,i)=>{
  track.append(document.createElement('div'));
  const name=el.dataset.name;
  const imgId=el.dataset.img ?? String(i);
  el.setAttribute('aria-label',name);
  const link=document.createElement('button'),dot=document.createElement('button');
  link.innerHTML='<span>'+number(i)+'</span>'+name;
  dot.setAttribute('aria-label',name);dot.title=name;
  link.onclick=dot.onclick=()=>jump(i,Math.abs(i-current)>1);
  $('.index').append(link);rail.append(dot);
  el.insertAdjacentHTML('afterbegin','<div class="atmos"></div><canvas class="field" aria-hidden="true"></canvas><div class="visual"><img alt="" draggable="false"><i class="glow"></i></div>'+(i===0?'<canvas class="hero-fx" aria-hidden="true"></canvas>':''));
  if(el.id!=='future'){
    const group=document.createElement('div');group.className='rays';
    const next=rand(783+i);
    for(let j=0;j<12;j++){
      const ray=document.createElement('i');
      ray.style.cssText='top:'+((next()-.5)*115)+'vmin;left:'+((next()-.5)*142)+'vmin;width:'+(4+next()*21)+'vmin;animation-delay:'+(-next()*6)+'s;animation-duration:'+(2.8+next()*4)+'s';
      group.append(ray);
    }
    el.querySelector('.field').after(group);
  }
  const photo=el.querySelector('.visual img');
  photo.decoding=i?'async':'sync';
  return {i,imgId,el,link,dot,photo,field:el.querySelector('.field'),art:el.querySelector('.visual'),copy:el.querySelector('.copy'),heroFx:el.querySelector('.hero-fx')};
});
const LAST=scenes.length-1;
const VER='?v=20261229a';
function load(i){
  const sc=scenes[i];
  if(sc&&!sc.photo.hasAttribute('src')) sc.photo.src='assets/'+sc.imgId+'.webp'+VER;
}
load(0);
scenes[0].photo.decode().catch(()=>{}).then(async()=>{
  for(let i=1;i<scenes.length;i++){
    load(i);
    if(!scenes[i].photo.complete)await new Promise(r=>{
      scenes[i].photo.addEventListener('load',r,{once:true});
      scenes[i].photo.addEventListener('error',r,{once:true});
    });
  }
});

$('.home').onclick=$('.return').onclick=()=>jump(0,true);
$('#next').onclick=()=>jump(current+1);
$('#menu').onclick=()=>{menu.showModal();menu.querySelector('[aria-current=true]').focus({preventScroll:true})};
$('#toc .top button').onclick=()=>menu.close();
menu.onclick=e=>{
 const r=menu.getBoundingClientRect();
 if(e.target===menu&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))menu.close();
};
$$('[data-open-benefit]').forEach(btn=>btn.onclick=()=>benefit.showModal());
$('.close-benefit').onclick=()=>benefit.close();
benefit.onclick=e=>{
 const r=benefit.getBoundingClientRect();
 if(e.target===benefit&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))benefit.close();
};
let iccCopied;
$('#copyIcc').onclick=async()=>{
 const url='https://icc.ikuai8.com', label=$('#copyIcc span');
 let ok=true;
 try{await navigator.clipboard.writeText(url)}catch{ok=false}
 label.textContent=ok?'已复制 icc.ikuai8.com':'请手动访问 icc.ikuai8.com';
 clearTimeout(iccCopied);iccCopied=setTimeout(()=>label.textContent='复制核销网址 icc.ikuai8.com',2400);
};
// Royalty-Free BGM Controller (WeChat WeixinJSBridgeReady Autoplay + Gesture Unlock + Tab Visibility Pause)
const bgm=$('#bgm'), bgmBtn=$('#bgmBtn');
let bgmMuted=false, bgmWanted=true;
function syncBgmUi(){
  const on=bgm&&!bgm.paused;
  if(bgmBtn){bgmBtn.classList.toggle('playing',on);bgmBtn.setAttribute('aria-pressed',String(on));}
}
function tryPlayBgm(){
  if(!bgm||bgmMuted||!bgmWanted)return;
  bgm.volume=0.45;
  const p=bgm.play();
  if(p&&p.then)p.then(syncBgmUi).catch(()=>{});
}
if(bgm&&bgmBtn){
  bgm.addEventListener('play',syncBgmUi);
  bgm.addEventListener('pause',syncBgmUi);
  bgmBtn.onclick=()=>{
    if(bgm.paused){bgmMuted=false;bgmWanted=true;tryPlayBgm();}
    else{bgmMuted=true;bgmWanted=false;bgm.pause();syncBgmUi();}
  };
  document.addEventListener('WeixinJSBridgeReady',tryPlayBgm,false);
  const unlock=e=>{if(e&&bgmBtn.contains(e.target))return;if(!bgmMuted&&bgm.paused)tryPlayBgm();if(!bgm.paused){removeEventListener('touchstart',unlock);removeEventListener('pointerdown',unlock);removeEventListener('keydown',unlock);}};
  addEventListener('touchstart',unlock,{passive:true});
  addEventListener('pointerdown',unlock,{passive:true});
  addEventListener('keydown',unlock,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)bgm.pause();else if(!bgmMuted&&bgmWanted)tryPlayBgm();});
  tryPlayBgm();
}

if(matchMedia('(pointer:fine)').matches){
 let last=-Infinity,notch=false,dir=0,lastJump=-Infinity;
 addEventListener('wheel',e=>{
  if(menu.open||benefit.open||e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
  const now=e.timeStamp,sign=Math.sign(e.deltaY);
  if(now-last>155||sign!==dir)notch=e.deltaMode!==0||(Math.abs(e.deltaY)>=42&&Math.abs(e.deltaX)<1);
  last=now;
  if(!notch||!e.cancelable){dir=sign;return}
  e.preventDefault();
  if(now-lastJump>420||sign!==dir){
    const here=scrollY/step;
    jump(sign>0?Math.floor(here+.025)+1:Math.ceil(here-.025)-1);
    lastJump=now;
  }
  dir=sign;
 },{passive:false});
}

addEventListener('keydown',e=>{
  if(menu.open||benefit.open||e.ctrlKey||e.metaKey||e.altKey)return;
  const shift={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1,Home:-scenes.length,End:scenes.length}[e.key];
  if(shift){e.preventDefault();jump(current+shift,Math.abs(shift)>1)}
});

let copied;
$('#copy').onclick=async()=>{
 const names=$$('.platforms span').map(x=>x.textContent).join('、');
 const label=$('#copy span');
 let ok=true;
 try{await navigator.clipboard.writeText(names)}
 catch{
   const t=document.createElement('textarea');t.value=names;t.readOnly=true;t.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';
   document.body.append(t);t.focus({preventScroll:true});t.select();t.setSelectionRange(0,names.length);
   try{ok=document.execCommand('copy')}catch{ok=false}
   t.remove();
   if(!ok){const r=document.createRange();r.selectNodeContents($('.platforms'));getSelection().removeAllRanges();getSelection().addRange(r)}
 }
 label.textContent=ok?'清单已复制':'已选中，请长按复制';
 clearTimeout(copied);copied=setTimeout(()=>label.textContent='一键复制平台清单',2600);
};

function surface(canvas){
 canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);return c;
}
function rand(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function line(c,x,y,X,Y,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function gradient(c,x,y,X,Y,stops){
 const g=c.createLinearGradient(x,y,X,Y);stops.forEach(([f,col])=>g.addColorStop(f,col));return g;
}

// Live Opening Hero Optical Light-Sweep & Volumetric Embers (Immediate Wow on First Paint!)
const heroSparks=Array.from({length:34},(_,k)=>{
  const r=rand(901+k*17);
  return {x:r(),y:r(),vx:(r()*.35+.12)*(r()<.5?1:-1),vy:-(r()*.22+.08),s:r()*2.2+.7,p:r()*Math.PI*2,hot:r()<.68};
});
let heroRaf=0;
function drawHeroFx(now){
  heroRaf=0;
  if(current!==0||active.length>1||reduced.matches)return;
  const cv=scenes[0].heroFx;
  if(!cv||!W||!H)return;
  const c=cv.width!==W||cv.height!==H?surface(cv):cv.getContext('2d');
  c.clearRect(0,0,w,h);
  const t=now*0.001;
  const mm=mobile.matches;
  const cx=mm?w*.52:w*.67, cy=mm?h*.59:h*.52, R=Math.hypot(w,h);

  // 1) Periodic 60° razor optical sweep across the hero prism
  const cycle=(t%4.2)/4.2;
  if(cycle<.55){
    const u=cycle/.55;
    const ox=cx+(u-.5)*R*.95, oy=cy-(u-.5)*R*.42;
    const dx=Math.cos(-Math.PI/3)*R*.65, dy=Math.sin(-Math.PI/3)*R*.65;
    const alpha=Math.sin(u*Math.PI)*.42;
    const g=gradient(c,ox-dx,oy-dy,ox+dx,oy+dy,[[0,'transparent'],[.46,`rgba(255,95,46,${alpha})`],[.5,`rgba(255,248,232,${alpha*1.6})`],[.54,`rgba(255,95,46,${alpha})`],[1,'transparent']]);
    line(c,ox-dx,oy-dy,ox+dx,oy+dy,g,mm?2.2:3.2);
  }

  // 2) Breathing cleft flare at the 60° glowing intersection
  const pulse=.62+.38*Math.sin(t*1.9);
  const rad=Math.min(w,h)*(mm?.22:.16)*pulse;
  const rg=c.createRadialGradient(cx,cy,0,cx,cy,rad);
  rg.addColorStop(0,`rgba(255,232,198,${.42*pulse})`);
  rg.addColorStop(.28,`rgba(255,82,36,${.26*pulse})`);
  rg.addColorStop(1,'transparent');
  c.fillStyle=rg;
  c.beginPath();c.arc(cx,cy,rad,0,Math.PI*2);c.fill();

  // 3) Drifting optical embers rising from the glowing prism
  for(const sp of heroSparks){
    const px=((sp.x+t*sp.vx*.04)%1+1)%1*w;
    const py=((sp.y+t*sp.vy*.04)%1+1)%1*h;
    const a=(.25+.75*(.5+.5*Math.sin(t*2.4+sp.p)))*.68;
    c.fillStyle=sp.hot?`rgba(255,112,62,${a})`:`rgba(180,210,255,${a*.75})`;
    c.fillRect(px,py,sp.s,sp.s);
  }
  heroRaf=requestAnimationFrame(drawHeroFx);
}

function field(sc){
 const {i,el,field:canvas}=sc;if(canvas.width===W&&canvas.height===H)return;
 const c=surface(canvas),rnd=rand(564+i),css=getComputedStyle(el),R=Math.hypot(w,h);
 const cx=parseFloat(css.getPropertyValue('--x'))*w/100,cy=parseFloat(css.getPropertyValue('--y'))*h/100;
 const theta=parseFloat(css.getPropertyValue('--turn'))*Math.PI/180;
 const isCyan=(el.id==='ai'||el.id==='support');
 const col=isCyan?'36,174,255':'255,77,35',cool='167,200,255';
 c.save();c.translate(cx,cy);
 if([2,4,5,7,9].includes(i)){
  c.save();c.rotate(theta);
  const grid=mobile.matches?30:57;
  for(let j=-32;j<32;j++){
   line(c,-R,j*grid,R,j*grid,'#cad9ff0b',.75);
   line(c,j*grid,-R,j*grid,R,'#cad9ff0b',.75);
   for(let k=-15;k<15;k+=3)if(j%3===0){
    line(c,k*grid-3,j*grid,k*grid+3,j*grid,'#cad9ff40',.7);
    line(c,k*grid,j*grid-3,k*grid,j*grid+3,'#cad9ff40',.7);
   }
  }
  c.restore();
 }
 c.rotate(theta);
 const size=Math.min(w,h);
 for(let j=0;j<(i===0?120:76);j++){
   let y=(rnd()-.5)*size*(i===0?1.4:1.2),x=(rnd()-.56)*R*1.5;
   let color=(y>0||rnd()<.24)?col:cool;
   let a=rnd()**3*.62+.035,len=(.085+rnd()*.49)*R;
   const g=gradient(c,x,y,x+len,y,[[0,'transparent'],[.72,'rgba('+color+','+a+')'],[1,'transparent']]);
   line(c,x,y,x+len,y,g,rnd()<.96?.4+rnd()*.55:2.2);
 }
 if(i===0||i===1||i===3){
   for(let j=0;j<12;j++){
    const y=(j%2?1:-1)*size*(.26+rnd()*.19),x=(rnd()-.5)*size;
    let color=j%2?col:cool;
    const g=gradient(c,x-R*.52,y,x+R*.58,y,[[0,'transparent'],[.43,'rgba('+color+',.05)'],[.82,'rgba('+color+',.85)'],[1,'transparent']]);
    line(c,x-R*.52,y,x+R*.58,y,g,1.1);
   }
 }
 c.restore();
 for(let j=0;j<Math.floor(w*h/1200);j++){
  const x=rnd()*w,y=rnd()*h,bright=rnd()**4,sz=.35+bright*1.19;
  c.fillStyle='rgba('+(rnd()<.61?cool:col)+','+(.13+.75*bright)+')';
  c.fillRect(x,y,sz,sz);
 }
 c.globalCompositeOperation='destination-in';
 c.fillStyle=mobile.matches?gradient(c,0,0,0,h,[[0,'#fff7'],[.35,'white'],[.6,'#fff8'],[1,'#fff6']]):gradient(c,0,0,w,0,[[0,cx>w/2?'#fff5':'white'],[.5,'#fffa'],[1,cx>w/2?'white':'#fff5']]);
 c.fillRect(0,0,w,h);
}

function position(sc,x=0,y=0,z=1,angle=0,tilt=0){
 sc.art.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+z+') rotateY('+tilt+'deg)';
}
function parallax(){
 if(current<0||active.length>1||reduced.matches)return;
 position(scenes[current],mx,my);
}
addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||menu.open||benefit.open)return;
 mx=(e.clientX/w-.5)*15;my=(e.clientY/h-.5)*12;parallax();
},{passive:true});

function warm(index){
 const prepare=()=>{
   if(current!==index||active.length>1)return;
   for(const i of [index+1,index-1]){
     if(scenes[i]){scenes[i].photo.decode().catch(()=>{});field(scenes[i])}
   }
 };
 if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:420});
 else setTimeout(prepare,180);
}

function render(){
 raf=0;
 if((!w||!h||!step)&&innerWidth&&innerHeight){measure();return}
 let p=step>0?Math.max(0,Math.min(LAST,scrollY/step)):0;
 if(!Number.isFinite(p))p=0;
 if(Math.abs(p-Math.round(p))<.004||reduced.matches)p=Math.round(p);
 const index=Math.round(p),a=Math.floor(p),b=Math.ceil(p),t=p-a;
 if(index!==current){
   current=index;load(index+1);load(index-1);
   $('.locator output').value=number(index);
   $('#next b').textContent=mobile.matches?'上滑探索':index===0?'向下滚动':'下一章';
   $('#next').style.visibility=index===LAST?'hidden':'visible';
   $('.home').style.visibility=index===LAST?'hidden':'visible';
   const isCyan=(scenes[index].el.id==='ai'||scenes[index].el.id==='support');
   document.documentElement.style.setProperty('--accent',isCyan?'#1ab8ff':'#ff4b26');
   for(const sc of scenes){
     sc.link.setAttribute('aria-current',sc.i===index);sc.dot.setAttribute('aria-current',sc.i===index);
     sc.el.inert=sc.i!==index;
   }
 }
 if(!t){
   warm(index);
   for(const sc of scenes){
     if(Math.abs(sc.i-index)>1&&sc.field.width)sc.field.width=0;
     sc.el.classList.toggle('near',Math.abs(sc.i-index)<=1);
   }
 }
 const pair=a===b?[scenes[a]]:[scenes[a],scenes[b]];
 for(const sc of active)if(!pair.includes(sc)){
   sc.el.classList.remove('on');
   sc.el.style.visibility='hidden';sc.el.style.clipPath='';sc.el.style.transform='';sc.art.style.transform='';
   if(Math.abs(sc.i-index)>1)sc.field.width=0;
 }
 active=pair;
 for(const sc of pair){
   load(sc.i);field(sc);sc.el.classList.add('on');sc.el.style.visibility='visible';
   sc.el.style.clipPath='';sc.el.style.transform='';
   const f=sc.i===a?ramp(t,.055,.36):1-ramp(t,.64,.95);
   sc.copy.style.opacity=1-f;
   sc.copy.style.transform=f?'translate3d('+(f*(sc.i===a?-1:1)*w*.065)+'px,'+(f*f*(sc.i===a?-1:1)*h*.09)+'px,0)':'';
 }
 mix.hidden=!t;
 if(t){
   if(heroRaf){cancelAnimationFrame(heroRaf);heroRaf=0}
   transition(a,t,pair[0],pair[1]);
 }else{
   if(reduced.matches)position(pair[0]);else parallax();
   if(current===0&&!reduced.matches&&!heroRaf)heroRaf=requestAnimationFrame(drawHeroFx);
 }
}
function queue(){if(!raf)raf=requestAnimationFrame(render)}
function measure(force=false){
 const nw=innerWidth,nh=innerHeight;
 if(!nw||!nh)return;
 if(w===nw&&h===nh&&step>=100)return;
 if(!force&&w===nw&&h&&Math.abs(nh-h)<=120&&step>=100)return;
 w=nw;h=nh;
 const pxStep=Math.max(300,Math.round(h*.92));
 const kids=[...track.children];
 kids.forEach((d,idx)=>{d.style.height=(idx===LAST?h:pxStep)+'px';});
 const measured=kids.length>1?kids[1].getBoundingClientRect().y-kids[0].getBoundingClientRect().y:pxStep;
 step=measured>=100?measured:pxStep;
 dpr=devicePixelRatio||1;W=Math.round(w*dpr);H=Math.round(h*dpr);
 for(const sc of scenes){sc.field.width=0;if(sc.heroFx)sc.heroFx.width=0;}
 mix.width=0;queue();
}
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',()=>measure(false));
addEventListener('orientationchange',()=>setTimeout(()=>measure(true),150));
addEventListener('load',()=>measure(true));
addEventListener('pageshow',()=>measure(true));
reduced.addEventListener('change',queue);
measure(true);

// 10 Bespoke Mix Transitions Remapped Semantically to the New Priority Order:
// 0: 60° Precision Cut (Opening -> AI)
// 1: Rotating Hexagonal Iris (AI -> iKuaiOS v4)
// 2: Mechanical Millimeter Ruler Open (iKuaiOS v4 -> 7-Day Repair)
// 3: Square Particle Mosaic Relay (7-Day Repair -> iKuai Mall)
// 4: Electric-Cyan Segmented Scan (iKuai Mall -> AI Support Upgrade)
// 5: Six Staggered Vertical Lamination (AI Support -> ¥3000 Service Card)
// 6: Dual Red/Cyan Glass Chevron (¥3000 Service Card -> 0元 Security)
// 7: Vertical-Axis Perspective Hinge Flip (0元 Security -> Partner Links)
// 8: Architectural V-Chevron Fold (Partner Links -> Qualifications)
// 9: Hexagonal Perspective Light Corridor (Qualifications -> 2027)
// 12 Bespoke Mix Transitions across 13 Priority-Ordered Acts
const MIX_MAP=[0,1,4,8,6,7,2,3,5,4,8,9];

function transition(k,t,A,B){
 const styleIdx=MIX_MAP[k]??k;
 const c=mix.width!==W||mix.height!==H?surface(mix):mix.getContext('2d');
 c.clearRect(0,0,w,h);c.save();
 const u=ramp(t,.06,.94),v=1-u,F=Math.sin(Math.PI*u),r=Math.min(w,h),R=Math.hypot(w,h),x=w*.5,y=h*.5,mm=mobile.matches;
 const fire='#ff4b26',ice='#1ab8ff',white='#fff6e9',rnd=rand(k+86);
 const path=(sc,P)=>sc.el.style.clipPath='polygon('+P.map(([a,b])=>a+'px '+b+'px').join(',')+')';
 const stroke=(P,clr,n=1,loop=false)=>{
  c.beginPath();P.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));if(loop)c.closePath();
  c.lineWidth=n;c.strokeStyle=clr;c.stroke();
 };
 function blade(ax,ay,bx,by,color,factor=1){
  const dx=bx-ax,dy=by-ay,th=r*.13*factor*F+.01;
  c.save();c.translate(ax,ay);c.rotate(Math.atan2(dy,dx));let len=Math.hypot(dx,dy);
  c.fillStyle=gradient(c,0,-th,0,th,[[0,'transparent'],[.31,color+'44'],[.42,color+'bb'],[.484,white],[.495,color],[.50,'#ffffff'],[.518,color],[.65,'#31090755'],[1,'transparent']]);
  c.fillRect(0,-th,len,th*2);
  for(let i=1;i<9;i++)line(c,0,i*th*.062,len,i*th*.062,i===4?white:color+'88',i===4?1:.6);
  c.restore();
 }
 function sparks(ax,ay,bx,by,color,n=75,dx=1,dy=0){
   for(let j=0;j<n;j++){
    const m=rnd(),d=(rnd()-.5)*r*F*.6,l=rnd()**4*r*.19;
    const a=ax+(bx-ax)*m+d*dx,b=ay+(by-ay)*m+d*dy;
    line(c,a,b,a+l*dx,b+l*dy,rnd()<.23?white:color,rnd()*1.5+.3);
   }
 }
 c.globalAlpha=Math.min(1,F*4);
 const center=sc=>[x-parseFloat(getComputedStyle(sc.el).getPropertyValue('--x'))*w/100,y-parseFloat(getComputedStyle(sc.el).getPropertyValue('--y'))*h/100];
 const [ax,ay]=center(A),[bx,by]=center(B);
 position(A,ax*F*.78,ay*F,1+u*.24,-u*12);
 position(B,bx*F*.78,by*F,1+v*.22,v*13);
 switch(styleIdx){
  case 0:{ // 60° precision cut (dual flame/cyan edge into AI)
    const d=h*Math.tan(Math.PI/6),a=(w+d)*u,b=a-d;
    path(B,[[0,0],[a,0],[b,h],[0,h]]);
    position(A,u*w*.12,-u*h*.1,1+.14*u,3*u);
    position(B,bx*F*.34-(mm?w*.135*F:0),by*F,1-.25*v,-26*v);
    blade(b,h,a,0,fire);blade(b-r*.092,h,a-r*.092,0,ice,.24);
    sparks(b,h,a,0,fire,90,.866,.5);
    break;
  }
  case 1:{ // six facets hexagonal iris
    const radius=R*.64*u,ang=Math.PI/3*v;
    const hex=(rad,rot)=>Array.from({length:6},(_,j)=>[x+Math.cos(j*Math.PI/3+rot)*rad,y+Math.sin(j*Math.PI/3+rot)*rad]);
    const P=hex(radius,ang);
    path(B,P);
    position(A,-w*.13*u,0,1+u*.86,23*u);
    position(B,bx*F,by*F,1-.38*v,-55*v);
    for(let j=0;j<6;j++){
      let [a,b]=P[j],[d,e]=P[(j+1)%6];
      blade(a,b,d,e,fire,.46);
      line(c,d,e,d+(d-a)*6,e+(e-b)*6,'#ffbc95b3');
    }
    for(let j=1;j<13;j++)stroke(hex(radius+j*j*F*.98,ang+.004*j),j%3?'#ff704680':'#ffffff90',.8,true);
    break;
  }
  case 2:{ // electric-cyan signal acquisition scan
    const P=[[w,0],[w,h]],N=mm?60:84;
    for(let i=N-1;i>=0;i--){
      const a=w*v+(.5-rnd())*w*.34*F+Math.sin(i*.3+t*13)*.048*w*F,b=i*h/N;
      P.push([a,b+h/N],[a,b]);
      const tail=rnd()*.41*w*F;
      line(c,a-tail,b,a+r*.044,b,gradient(c,a-tail,b,a+1,b,[[0,'transparent'],[.9,ice],[1,white]]),rnd()**2*4+.7);
      c.fillStyle=i%4?ice:white;c.fillRect(a-1.5,b,3,h/N);
    }
    path(B,P);
    position(A,-u*w*.45,ay*F,1-u*.25,26*u);
    position(B,.26*w*v,by*F,1+v*.3,-v*6);
    sparks(w*v,0,w*v,h,ice,180);
    break;
  }
  case 3:{ // dual red/cyan glass chevron
    const tip=(w+h*.289)*u,back=tip-h*.289;
    path(B,[[back,0],[tip,y],[back,h],[0,h],[0,0]].map(([a,b])=>[w-a,b]));
    const a=w-tip,b=w-back;
    position(A,ax*F-.16*w*u,ay*F,1+u*.4,-15*u);
    position(B,.11*w*v,by*F,1-.26*v,v*20);
    for(let j=0;j<4;j++){
     let d=j*r*.044*F;blade(a-d,y,b-d,0,j%2?ice:fire,j?.29:.88);
     blade(a-d,y,b-d,h,j%2?ice:fire,j?.29:.88);
    }
    sparks(a,y,a,y,white,140,1,0);
    break;
  }
  case 4:{ // six staggered vertical lamination
    const P=[[0,h]],N=6,ww=w/N;
    for(let j=0;j<N;j++){
     const a=ww*j,b=h*(1-ramp(u*1.48-j*.096,0,1));
     P.push([a,b],[a+ww,b]);
     blade(a,b,a+ww,b,fire,.55);
     line(c,a,b,a,h,'#fcdbbd99');
     c.fillStyle=gradient(c,a,b,a+ww,b,[[0,'#fff3'],[.15,'transparent'],[.97,'#12121844'],[1,'#1118']]);
     c.fillRect(a,b,ww,h-b);
    }
    P.push([w,h]);path(B,P);
    position(A,ax*F,ay*F-h*u*.16,1+.35*u,-24*u);
    position(B,bx*F,by*F+h*.15*v,1-.22*v,-12*v);
    break;
  }
  case 5:{ // articulated perspective hinge
    const dx=w*u;
    path(A,[[dx,0],[w,0],[w,h],[dx,h]]);
    path(B,[[0,0],[dx,0],[dx,h],[0,h]]);
    position(A,.21*w*u,ay*F,1,-28*u,59*u);
    position(B,-.23*w*v,by*F,1,33*v,-65*v);
    c.fillStyle=gradient(c,dx-.36*w*F,0,dx+.36*w*F+.01,0,[[0,'transparent'],[.44,'#030408bd'],[.5,'#f4dada88'],[.55,'#ff4b261f'],[1,'transparent']]);
    c.fillRect(0,0,w,h);
    blade(dx,0,dx,h,fire,.66);
    for(let j=-8;j<=8;j++){
      let d=j*r*.126;
      stroke([[0,y+d*1.7],[dx,y+d],[w,y+d*1.7]],'#f4f7ff55',.8);
    }
    break;
  }
  case 6:{ // mechanical ruler compression open
    const a=y*v,b=h-a;
    path(B,[[0,a],[w,a],[w,b],[0,b]]);
    position(A,0,0,1+u*.83,63*u);
    position(B,bx*F,by*F,1+.38*v,-7*v);
    for(const side of [-1,1]){
      const n=side<0?a:b;
      blade(0,n,w,n,fire,.52);
      for(let j=-90;j<=90;j++){
       const X=x+j*w*(.006+.015*v),l=r*(j%10===0?.094:j%5===0?.051:.022);
       line(c,X,n+6*side,X,n+side*(6+l),j%5?'#eee9':'#ff9164',j%10?1:2);
      }
    }
    break;
  }
  case 7:{ // square mosaic particle relay
    const P=[[0,h],[w,h]],N=mm?20:34,ww=w/N;
    position(A,-u*.16*w,ay*F,1-.22*u,-30*u);
    position(B,bx*F,by*F,1-.33*v,v*60);
    for(let j=N-1;j>=0;j--){
      let X=ww*j,Y=h*clamp(v+(j/N-.5)*F*.69+F*(rnd()-.5)*.23);
      P.push([X+ww,Y],[X,Y]);
      for(let l=-6;l<7;l++){
        const k=1-Math.abs(l)/7;
        c.fillStyle=rnd()<.14?'#ffdfcf':'#ff4b26';
        c.globalAlpha=F*k*rnd();
        c.fillRect(X,Y+ww*l,ww-2,ww-2);
      }
      c.globalAlpha=F;line(c,X,Y,X+ww,Y,white,1.8);
    }
    path(B,P);break;
  }
  case 8:{ // architectural V-chevron fold
    const p=h*1.33*v-.33*h,q=p+.33*h;
    path(B,[[0,p],[x,q],[w,p],[w,h],[0,h]]);
    position(A,ax*F,ay*F-h*u*.31,1+u*.4,-u*38);
    position(B,bx*F,by*F+h*v*.19,1-.17*v,0);
    blade(0,p,x,q,fire,.73);blade(x,q,w,p,fire,.73);
    for(let j=-22;j<=22;j++){
      const X=x+j*w/44,Y=q-Math.abs(j/22)*h*.33;
      line(c,X,Y,X,Y-rnd()*r*.42,rnd()<.32?'#ff592b9c':'#c5d2ed65',.88);
    }
    break;
  }
  case 9:{ // hexagonal perspective corridor
    const portal=s=>[[x-w*s,y],[x-w*s*.5,y-h*s*.94],[x+w*s*.5,y-h*s*.94],[x+w*s,y],[x+w*s*.5,y+h*s*.94],[x-w*s*.5,y+h*s*.94]];
    const P=portal(u*.84);
    path(B,P);
    position(A,ax*F,ay*F,1+u*.74,0);
    position(B,0,0,1+.23*v,0);
    for(let j=0;j<14;j++)stroke(portal(u*.84+j*j*.004),j%3?'#ff5028bc':'#ffe6d0',j%3?1:2.4,true);
    for(let j=0;j<145;j++){
     const a=rnd()*Math.PI*2,q=.47+rnd()*.45,d=.14*rnd();
     line(c,x+Math.cos(a)*w*q,y+Math.sin(a)*h*q,x+Math.cos(a)*w*(q+d),y+Math.sin(a)*h*(q+d),j%3?fire:white,rnd()*2);
    }
  }
 }
 c.restore();
}
