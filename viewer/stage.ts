import {companyPiece} from '../src/regiment/orchard/field'
import {fallFrame} from '../src/regiment/orchard/poses'
import {duration} from '../src/regiment/falls'
import {issue} from '../src/regiment/orchard/wardrobe'
import {ground} from '../src/regiment/world'
export const shots={
 teams:['Team ink','Yours · Selected · Ally · Enemy · Undead',10,.04,.28,1,6],
 hats:['Hats off','One knee · Knocked backwards · Shoulder tumble',9.6,.29,.34,.8,3.35],
 falls:['Infantry falls','Shoulder · Brace · Slump · Spin · Skid · Spread',15,.1,.64,.42,3.2],
 crew:['Gun drill','Report · Run up · Ram · Return',9,-1.95,.35,.94,5.8],
 fire:['Fire & ash','Embers · Flame · Cooling bed',10,.25,.27,1.56,8]
}
export const centre={x:0,z:5}
export function stage(c,b){
 const {shot,t}=globalThis.demo
 c.begin()
 const put=(f,x,z,ink,frame=0,down=0,face=Math.PI)=>{
   c.ink=ink;c.put(f,x,ground(x,z,b.map),z,face,frame,1,down,1+.22*down)
 }
 if(shot==='teams'){
  ;['fusilier','guard','austrian','prussian','runner'].forEach((f,i)=>{
    put(f,(i-2)*1.65,5,i+1,Math.floor(t*8)%48)
    put('fusilier',(i-2)*1.65,6.4,0,fallFrame(i,1),-1,1.44)
  })
 }else if(shot==='falls'||shot==='hats'){
  const hats=shot==='hats'
  for(let i=0;i<(hats?3:6);i++){
   const style=(hats?13:7)+i
   const k=Math.min(1,Math.max(0,(t-.35-.114*i)/duration[style]))
   const x=hats?[-2.48,-.52,3.36][i]:(i-2.5)*2.32
   put('fusilier',x,hats?5:4.18,k?0:1,fallFrame(style,k),-k,hats?3.75:3.43)
  }
 }else if(shot==='crew'){
   const a=Math.max(0,t-.52)
   c.ink=1;companyPiece(c,b,17,ground(17,10,b.map),10,0,'piece',Math.min(63,a<.37?a*7/.37:7+(a-.37)*12.5),-1,issue,1)
 }else if(shot==='fire'){
   put('fusilier',-2.62,5.2,0,fallFrame(2,1),-1,1.6)
   put('fusilier',2.4,5.2,0,fallFrame(7,1),-1,1.6)
 }
 c.flush()
}
export function flames(f,b,night){
 const {shot,t}=globalThis.demo
 if(shot!=='fire')return
 for(const [x,z,size,age] of [[0,5,3.8,t],[2.44,5.16,2.2,t+3],[-2.6,5.2,1.2,t+6]]){
   f.fire(x,ground(x,z,b.map)+.49,z,size,age,night,Math.max(0,Math.min(1,(8-age)*.74)))
 }
}
