import {shots,centre,stage,flames} from './stage'
import {Table} from '../src/regiment/view'
import {start} from './scene'
const $=s=>document.querySelector(s),cv=$('canvas'),load=$('#load')
function run(){
let b=start(),view=new Table(cv,b),style=2,angle=0,paused=false,pan=false,dirty=true,prev=0
view.studio=true;const r=view.paint.resolve
globalThis.showCast=stage;globalThis.showFire=flames
let offset=0
function show(shot=''){
 globalThis.demo=shot?{shot,t:0}:null
 $('aside small').textContent=shots[shot]?.[1]??'French line  /  Prussian advance'
 $('h2').textContent=shots[shot]?.[0]??'The mill road'
 document.querySelectorAll('#study button').forEach(el=>el.classList.toggle('on',el.id===shot))
}
$('#inks').onclick=()=>{r.inks.value=1-r.inks.value;$('#inks').classList.toggle('on',!!r.inks.value);$('#inks').setAttribute('aria-pressed',String(!!r.inks.value));dirty=true}
for(const [shot,[title,desc,span,yaw,pitch,lift]] of Object.entries(shots)){
 $('#'+shot).onclick=()=>{
  show(shot);restart();custom();view.compose(shot==='crew'?{x:17,z:10}:centre,span,yaw,pitch,lift);$('#speed').value='1'
 }
}
view.effects.hitStyle='dots'
$('#blood').onchange=()=>{view.gore=$('#blood').value!=='off';view.effects.hitStyle=$('#blood').value;dirty=true}
$('#impact').onclick=()=>{show();restart(4.55);view.compose({x:12,z:-14},15,1.05,.47);custom();$('#speed').value='.25'}
view.effects.powderEnabled=2
$('#powder').onchange=()=>{view.effects.powderEnabled=+$('#powder').value;dirty=true}
function mark(id,n){document.querySelectorAll('#'+id+' button').forEach((el,i)=>{el.classList.toggle('on',i===n);el.setAttribute('aria-pressed',String(i===n))})}
function look(n){
style=n;mark('styles',n);$('#bar').hidden=$('#divider').hidden=n!==1
r.cut.value=n===1?+$('#divider').value/100:n===2?0:1
$('#bar').style.left=(r.cut.value*100)+'%';r.block.value=+$('#size').value;$('#size').disabled=!n;dirty=true
}
function preset(i){
if(globalThis.demo){show();restart()}angle=i;mark('views',i)
const [x,z,span,yaw,pitch]=[[0,-3,89,.22,.68],[-13,10,19,2.66,.34],[0,5,18,-2.48,.38],[28,13,22,-2.74,.39],[-5,7,47,2.64,.225],[-12,7,26,2.11,.14]][i]
view.compose({x,z},span,yaw,pitch);dirty=true
}
function pause(){paused=!paused;$('#play').textContent=paused?'Play':'Pause';dirty=true}
function restart(at=0){
 offset=at; if(globalThis.demo)globalThis.demo.t=0;
 b=start();
 if(globalThis.demo){
   b.time=47.5
   if(globalThis.demo.shot==='fire') for(const x of [-2.6,0,2.44])b.pyres.ash.push({x,z:5,angle:.45,time:47.5-(x<0?8:x>0?3:0)})
 }else b.step(47.5+offset);b.effects.length=0;dirty=true;prev=0
 if(paused)pause()
}
function custom(){dirty=true;mark('views',-1)}
function zoom(f){view.focus(view,view.zoom*f);custom()}
$('#plus').onclick=()=>zoom(1.3);$('#minus').onclick=()=>zoom(1/1.3)
$('#pan').onclick=()=>{$('#pan').classList.toggle('on',pan=!pan)}
$('#play').onclick=pause;$('#again').onclick=()=>restart(offset);$('#salvo').onclick=()=>{preset(2);restart(7.7)}
$('#size').onchange=$('#divider').oninput=()=>look(style)
for(const [id,fn] of [['styles',look],['views',preset]])document.querySelectorAll('#'+id+' button').forEach((el,i)=>el.onclick=()=>fn(i))
let fingers=new Map(),distance=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
cv.onlostpointercapture=e=>fingers.delete(e.pointerId)
cv.onpointermove=e=>{let a=fingers.get(e.pointerId);if(!a)return;const dx=e.x-a.x,dy=e.y-a.y,d=fingers.size===2?distance():0;fingers.set(e.pointerId,e)
if(d){zoom(distance()/d);view.pan(-dx/2,-dy/2)}
else if(pan||e.shiftKey||e.buttons===2)view.pan(-dx,-dy)
else view.orbit(-dx*.006,dy*.005)
custom()}
cv.oncontextmenu=e=>e.preventDefault()
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))}
window.onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return
if(e.key==='Tab'&&!e.shiftKey){
 e.preventDefault()
 if(!e.repeat)$('#inks').click()
 return
}
if(e.repeat)return
if(e.key.toLowerCase()==='a')look(style===2?0:2)
if(e.code==='Space'){e.preventDefault();pause()}}
new ResizeObserver(()=>{view.resize();dirty=true}).observe(cv)
b.step(47.5);b.effects.length=0;look(2);preset(4)
function tick(t){
let dt=prev?Math.min(.1,(t-prev)/1000):0;prev=t
if(!paused||dirty){
let demo=globalThis.demo
const seconds=dt*+$('#speed').value
if(!paused && demo){
 const last=demo.t;demo.t+=seconds;b.time+=seconds
 if(demo.shot==='crew'&&last<.52&&demo.t>=.52)b.effects.push({kind:'shot',x:17,z:10,size:3,angle:0})
 if(demo.t>=shots[demo.shot][6])restart()
}else if(!paused){b.step(seconds);if(b.time>=69.5)restart()}
r.lowView.value=Math.min(1,Math.max(0,(.47-view.pitch)/.29))
r.focal.value=view.camera.position.distanceTo(view.target)-view.camera.near
view.draw(b,paused?0:dt*+$('#speed').value);b.effects.length=0
$('#status').textContent=(paused?'Paused':'Live')+'  ·  '+(b.time-47.5).toFixed(1)+' / '+(demo?shots[demo.shot][6]:22)+' s'
load.hidden=true;dirty=false
}
requestAnimationFrame(tick)}
requestAnimationFrame(tick)
}
try{run()}catch(e){load.textContent='Could not start the battle. '+e.message;throw e}
