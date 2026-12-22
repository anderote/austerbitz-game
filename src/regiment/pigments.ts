// Small marks sit on the mesh in world space. The original field map still
// determines the exact roads, banks, snow, paving and mud under each boot.
export const patina = `
float stipple(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float mottling(vec2 p){
 vec2 q=floor(p),r=fract(p);
 r=r*r*(3.-r*2.);
 return mix(mix(stipple(q),stipple(q+vec2(1.,0.)),r.x),
            mix(stipple(q+vec2(0.,1.)),stipple(q+1.),r.x),r.y);
}
#ifdef LAND
vec3 fieldColour(vec2 point){
  float pixel=max(fwidth(point.x),fwidth(point.y));
  float scale=max(.048,exp2(floor(log2(max(.047,pixel*.64)))));
  vec2 p=floor(point/scale)*scale;
  float fine=stipple(floor(p*17.61));
  float pigment=mottling(p*.711);
  float tuft=mottling(p*3.62);
  float clod=stipple(floor(p*6.6));
  float close=1.-smoothstep(.17,.375,pixel);
  vec2 offset=(vec2(fine,clod)-.5)*.167+(vec2(pigment,tuft)-.5)*.13;
  vec4 groundSample=texture2D(groundMap,(point+offset*close)/landSize+.5);
  vec3 base=groundSample.rgb;
  if(groundSample.a<.8){
    vec2 ripple=p*vec2(.46,1.82);
    float swell=sin(p.x*.48+p.y*.63+clock*.85+pigment*.64);
    float gleam=mottling(ripple+vec2(clock*.38,-clock*.51));
    float crest=step(.87,gleam+.088*swell);
    return base+vec3(.077,.114,.131)*(gleam-.42+swell*.18)
      +vec3(.34,.39,.32)*crest*step(.37,tuft);
  }
  float green=smoothstep(-.032,.054,base.g-base.r)*smoothstep(.094,.21,base.g-base.b);
  float earth=smoothstep(.059,.17,base.r-base.g)*smoothstep(.04,.149,base.g-base.b);
  float brightness=(.44*pigment+.32*tuft+.24*fine-.5);
  vec3 pasture=vec3(.564,.597,.243)+floor(brightness*10.)*.032;
  pasture+=vec3(.138,.077,.01)*(mottling(p*.082)-.29);
  pasture+=(fine-.5)*.094;
  float blades=smoothstep(.53,.71,tuft)*step(.76,clod);
  pasture+=vec3(.14,.121,.054)*blades;
  pasture*=1.-.195*step(.778,fine)*step(tuft,.35);
  float sun=clamp(dot(base,vec3(.28,.62,.10))/.593,.15,1.32);
  base=mix(base,pasture*sun,green*(.48+.25*close));
  base=mix(base,mix(base,vec3(.85,.689,.476),.341)+.169*brightness,earth*.82);
  float pebble=step(.852,clod)*step(.62,tuft);
  base+=(pebble*.081+floor((fine*.42+clod*.24+tuft*.34-.5)*9.)*.018)*(.4+.6*close);
  return base;
}
#elif !defined(ACTORS)
vec3 surfaceColour(vec3 p,vec3 n,vec3 colour,float kind){
  vec3 dir=abs(n);
  vec2 point=dir.y>.67?p.xz:vec2(dir.x>dir.z?p.z:p.x,p.y);
  float scale=max(fwidth(point.x),fwidth(point.y));
  float close=1.-smoothstep(.11,.33,scale);
  vec2 grain=floor(point*18.);
  float speck=stipple(grain);
  float light=.936+.041*floor(4.*speck);
  if(kind>1.98&&kind<2.1){
    vec2 m=point*vec2(1.59,3.39);
    m.x+=mod(floor(m.y),2.)*.5;
    float tile=stipple(floor(m));
    float edge=step(.924,fract(m.x))+step(.93,fract(m.y));
    light*=.82+.34*tile-.232*min(1.,edge)+.09*step(fract(m.y),.147);
  }else if(kind>2.9&&kind<3.1){
    vec2 ridge=normalize(vec2(n.z,-n.x)+vec2(.00001));
    vec2 roof=vec2(dot(p.xz,ridge)*3.61,p.y*4.9);
    float fired=stipple(floor(roof));
    vec2 tile=fract(roof);
    float edge=step(.866,tile.x)+step(.869,tile.y);
    light*=.956+fired*.281-.32*min(1.,edge)+step(tile.x,.24)*.156;
    colour+=vec3(.074,.031,.008)*fired;
  }else if(kind>3.9&&kind<4.1){
    float shade=mottling(floor(point*7.)*.31);
    light*=.54+.148*floor((shade*.76+speck*.24)*6.);
    colour+=vec3(.16,.14,.03)*smoothstep(.738,.873,shade);
  }else if(kind>4.9&&kind<5.1){
    float pigment=mottling(grain*.094);
    light*=.934+.156*pigment;
    colour*=1.-.094*step(.8,pigment);
  }else if(kind>5.9&&kind<6.1){
    vec2 weave=point*vec2(18.,3.);
    light*=.898+stipple(floor(weave))*.188;
  }else if(colour.r>colour.b+.07){
    light*=.928+stipple(floor(point*vec2(3.1,18.)))*.142;
  }
  return colour*mix(1.,light,close);
}
#endif
`;
