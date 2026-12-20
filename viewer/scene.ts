import {Battle} from '../src/regiment/battle'
import {customArmy,compileAlbum} from '../src/regiment/workshop-field'
import {workshopExample,makeCompany} from '../src/regiment/workshop-data'
import {workshop} from '../src/regiment/road'
export function start(){
 const a=workshopExample('blank'),f=a.fields[0]
 a.seed=1805
 a.units=['line','grenadier','twelve','hussar','light','line'].map((k,i)=>({...makeCompany(k,i),count:[72,72,3,24,48,48][i],files:[18,18,8,8,12,12][i]}))
 f.positions=[{x:-13,z:10},{x:13,z:10},{x:0,z:5},{x:28,z:13},{x:-29,z:14},{x:0,z:19}]
 f.marks=[{kind:'mill',x:-31,z:-5,size:1},{kind:'grove',x:52,z:-8,size:1},{kind:'village',x:-48,z:-24,size:1},{kind:'grove',x:56,z:-46,size:1}]
 f.terrain=1
 f.waves=[{men:240,dead:0,guns:0,side:1,delay:3},{men:160,dead:0,guns:0,side:1,delay:3}]
 compileAlbum(a);workshop.stages[0].orders=undefined
 const c=customArmy()
 c.companies.forEach((co,i)=>{co.order={...f.positions[i],files:a.units[i].files,angle:0,spread:[.97,.97,3.6,1.3,1,1][i]};co.fireMode='volley'})
 const b=new Battle(c);b.objective='closed';b.begin();return b
}
