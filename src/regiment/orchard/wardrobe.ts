import { Uint8BufferAttribute, type BufferGeometry } from 'three';
import { crests, standardKeys, standards, type Standard } from '../quartermaster';
import type { Company } from '../regiment';
import { Joint } from './joints';
import { type Figure, risen, dressedDead } from './figures';

// RGB integers are exact in float32. One extra vec4 per soldier keeps every
// livery and clothing tier in the same draw, including the opposing line.
export type Uniform = { coat: number; trim: number; flag: number; kit: number };
export const issue: Uniform = { coat: 0, trim: 0, flag: 0, kit: -1 };
export const braid = 1 << 14;
export const enemyFlag = 1 << 15;
export const darkLegs = 1 << 16;
// The last two exact bits in the packed float belong to this wearer.
export const medal=1<<22;
export const scarred=1<<23;
export function embroidery(gear: Company['gear'], standard: Standard = 'eagle') {
  return (
    gear.muskets +
    (gear.bayonets << 3) +
    (gear.armour << 5) +
    (gear.coats << 7) +
    (gear.boots << 9) +
    (standardKeys.indexOf(standard) << 11)
  );
}
export function coloursOf(co: Company, coat: number, trim: number, rank = 0): Uniform {
  return {
    coat,
    trim,
    flag: co.standard === 'eagle' ? coat : standards[co.standard].color,
    kit:
      embroidery(co.gear, co.standard) |
      (rank << 17) |
      ((co.pennant === 'national' ? 1 : co.pennant === 'company' ? 2 : co.pennant === 'arm' ? 3 : 0) << 20),
  };
}
const cloth = new Set([0x162b5a, 0x203969, 0x172546, 0x243854, 0x213868, 0x414955, 0x40455a, 0x374355]);
const facing = new Set([0xc33226, 0xed4024, 0x478534, 0x63a33c, 0x62a13a, 0xf0c046, 0x953e27]);
export function markCloth(g: BufferGeometry, f: Figure) {
  const colors = g.getAttribute('color').array,
    joints = g.getAttribute('tag'),
    coords = g.getAttribute('position');
  const slots = new Uint8Array(joints.count);
  const ragged = risen(f) && !dressedDead(f);
  for (let i = 0; i < slots.length; i++) {
    const c = (colors[i * 3] << 16) | (colors[i * 3 + 1] << 8) | colors[i * 3 + 2],
      joint = joints.getX(i);
    if (joint >= 32) {
      slots[i] = Math.floor(joint / 32);
      joints.setX(i, joint % 32);
    } else if (joint === Joint.Cloth) {
      slots[i] = c === 0xffda70 ? 9 : c === 0xfff3d5 ? 5 : c === 0x214593 || c === 0x1e4e9c ? 4 : 6;
    } else if (f === 'piece' || f === 'rotary') {
      if (c === 0x586045) slots[i] = 20;
      if (c === 0xffda70) slots[i] = 21;
    } else if (cloth.has(c) && !ragged) slots[i] = c === 0x203969 ? 2 : 1;
    else if (facing.has(c)) slots[i] = 3;
    else if (c === 0xe9dfca) slots[i] = 7;
    else if (
      (joint === Joint.LeftShin ||
        joint === Joint.RightShin ||
        joint === Joint.RightFoot ||
        joint === Joint.LeftFoot) &&
      !ragged
    )
      slots[i] = 8;
    else if (joint === Joint.Prop && [0x6c3821, 0x98562c, 0x54301e].includes(c)) slots[i] = 22;
    else if (joint === Joint.Prop && [0x30313c, 0x9fa7b4, 0xd1b78c].includes(c)) slots[i] = 23;
    else if (joint === Joint.Prop && coords.getY(i) > 1.08 && c === 0xd7dcea) slots[i] = 10;
    else if (c === 0xd2dae6 || c === 0xfff3db) slots[i] = 24;
    else if (joint === Joint.Coat && (c === 0xa5abb6 || c === 0x766c65)) slots[i] = 25;
  }
  g.setAttribute('fabric', new Uint8BufferAttribute(slots, 1));
}
// A shared 9×9 embroidered panel on the cloth, one bit per standard.
export function embroideryMask(x: number, y: number) {
  return standardKeys.reduce((a, k, i) => (crests[k][y]?.[x] === '#' ? a | (1 << i) : a), 0);
}
export const dyes = `
 vec3 thread(float packedRGB) {
   int k=int(packedRGB);
   return vec3(float((k>>16)&255),float((k>>8)&255),float(k&255))*(1./255.);
 }
 void tailor(inout vec3 p,inout vec3 c,float bone,float fabricSlot,vec4 dye) {
   int k=int(dye.w), arms=k&7, steel=(k>>3)&3, mail=(k>>5)&3, cape=(k>>7)&3, boot=(k>>9)&3;
   int standard=(k>>11)&7;
   bool foreign=(k&${enemyFlag})!=0;
   int id=int(fabricSlot);
   if(id==0)return;
   if(int(bone)==${Joint.Prop}&&(id==10||id==22||id==23||id>=26&&id<=29||id>=16&&id<=19)){
     if(p.y>.18)p.y=.18+(p.y-.18)*(arms==5?.81:arms==4?.881:arms==3?.956:1.);
   }
   if(id==1)c=thread(dye.x);
   else if(id==2)c=thread(dye.x)*1.16;
   else if(id==3)c=thread(dye.y);
   else if(id>=4&&id<=6){
     if(foreign||standard!=0)c=thread(dye.z)*(id==5?1.14:.91);
     else if(id==4)c=thread(dye.z);
     if(foreign&&id==5)c=thread(dye.y);
     // Foreign standards have no company crest. The Order of St John
     // uses a white cross reaching the edges of a red military colour.
     if(foreign&&standard==1)
       c=abs(p.x-.821)<.131||abs(p.y-1.761)<.131 ? vec3(1.,.96,.83) : thread(dye.z);
   }
   else if(id==7&&(k&${darkLegs})!=0)c=vec3(.26,.28,.32);
   else if(id==8&&boot>0) c=boot==1?vec3(.24,.19,.17):vec3(.116,.095,.095);
   else if(id==10){
     if(steel==0)p=vec3(0.);
     else if(steel==2){ p.y+=max(0.,p.y-.99)*.285;c=vec3(1.,.986,.88); }
   } else if(id==11||id==12){
     if(mail==0)p=vec3(0.);
     else c=id==11?(mail==1?vec3(.31,.33,.39):vec3(.68,.72,.81)):(mail==1?vec3(.75,.64,.44):vec3(1.,.75,.21));
   } else if(id==13){
     if(cape==0)p=vec3(0.);
     else{ p.y=1.4+(p.y-1.4)*(cape==1?.55:1.); c=(cape==1?vec3(.47,.41,.32):thread(dye.x)*.72)*c; }
   } else if(id==14){
     if(boot==0)p=vec3(0.);
     else c=boot==1?vec3(.53,.38,.21):vec3(.95,.76,.36);
   } else if(id==15&&(k&${braid})==0)p=vec3(0.);
   else if(id==16&&arms<1)p=vec3(0.);
   else if(id==17&&arms<3)p=vec3(0.);
   else if(id==18&&arms<4)p=vec3(0.);
   else if(id==19&&arms<5)p=vec3(0.);
   else if(id==20)c=mix(vec3(.34,.36,.24),thread(dye.x),.38+.1*float(arms));
   else if(id==21&&arms>0)c=arms>=4?vec3(1.,.88,.44):vec3(.87,.72,.34);
   else if(id==22&&arms>0)c=arms==1?vec3(.68,.36,.15):arms==2?vec3(.52,.18,.063):arms==3?vec3(.31,.176,.095):arms==4?vec3(.45,.26,.125):vec3(.195,.11,.09);
   else if(id==23&&arms>0){
     if(c.r>.6)c=arms==2?vec3(1.,.75,.23):arms==3?vec3(.55,.59,.65):arms==5?vec3(.96,.97,1.):c;
     else if(arms>=4)c=vec3(.18,.206,.237);
   } else if(id==24&&steel>0){
     c=steel==1?vec3(.88,.94,1.):vec3(1.,.9,.52);p.y*=1.15;
   } else if(id==25&&mail>0)c=mail==1?vec3(.44,.51,.6):vec3(.84,.8,.65);
   else if(id==26&&arms>0)c*=arms==1?vec3(1.18,1.17,.88):arms==2?vec3(.99,.67,.36):vec3(.63,.61,.48);
   else if(id==27)c=arms==1||arms==2?vec3(.98,.86,.61):arms>=3?vec3(.21,.16,.14):c;
   else if(id==28)c=arms==2?vec3(1.,.775,.23):arms==1?vec3(.97,.89,.74):arms>2?vec3(.59,.64,.67):c;
   else if(id==29&&arms>=4)p=vec3(0.);
   else if(id>=30&&id<36) {
     int grade=(k>>17)&7;
     if(foreign||grade<=id-30)p=vec3(0.);
   } else if(id>=36&&id<=39){
     int pennant=(k>>20)&3;
     if(foreign||pennant==0)p=vec3(0.);
     else if(id<39){
       if(pennant==1)c=id==36?vec3(.08,.22,.67):id==37?vec3(1.,.95,.81):vec3(.84,.105,.09);
       if(pennant==2)c=id==37?vec3(1.,.79,.25):thread(dye.x);
       if(pennant==3)c=id==37?thread(dye.y):vec3(.98,.91,.74);
     }
   }
   else if(id==40&&(k&${medal})==0)p=vec3(0.);
   else if(id==41&&(k&${scarred})==0)p=vec3(0.);
   else if(id>=64){
     if(foreign||((id-64)&(1<<standard))==0)p=vec3(0.);
     else c=standard==2?vec3(.45,.112,.103):standard==3||standard==4?vec3(1.,.97,.93):vec3(1.,.744,.179);
   }
 }`;
