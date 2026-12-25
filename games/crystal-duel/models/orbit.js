import * as T from './three.module.min.js'
export function orbitMaterials(tile,cube,jewel,[slab,player,stone]){
 tile.fragmentShader=tile.fragmentShader
 .replace('clear?1.46:', 'clear?'+slab.userData.ior+':')
 .replace('P.x+P.z);','dot(P.xz,normalize(eye.xz)));')
 .replace('step(P.z,P.x)','smoothstep(-.08,.08,dot(P.xz,vec2(eye.z,-eye.x)))')
 .replace('gl_FragColor=vec4(c,1.);',`
  vec2 right=normalize(vec2(eye.z,-eye.x));
  float softbox=gauss(dot(P.xz,right)+.18,.28);
  vec3 topGlass=vec3(.019,.047,.303)+vec3(.021,.039,.078)*softbox+vec3(.062,.12,.24)*smoothstep(.295,.402,perimeter);
  topGlass+=vec3(.51,.74,1.)*gauss(outer-.475,.026)+vec3(.032,.09,.17)*smoothstep(-.16,.36,dot(P.xz,eye.xz));
  c=mix(c,topGlass,.92*lid);
  c+=vec3(.35,.63,1.)*(.043*softbox+.05*corner+.044*inside)*lid;
  c+=vec3(.44,.72,1.)*(.46*foot+.29*lip+.07*softbox*(1.-lid));
  gl_FragColor=vec4(c,1.);`)
 const src=cube.fragmentShader
 cube.fragmentShader=src.slice(0,src.indexOf('   float back=min'))+`
   // The inner cube in the Blender scene measures 0.288 across.
   // Trace its entrance and exit independently through the outer shell.
   vec3 inv=sign(ray)/max(abs(ray),vec3(.00001));
   vec3 t0=(-.144-P)*inv,t1=(.144-P)*inv;
   vec3 lo=min(t0,t1),hi=max(t0,t1);
   float enter=max(lo.x,max(lo.y,lo.z));
   float leave=min(hi.x,min(hi.y,hi.z));
   vec3 core=P+ray*clamp(enter,0.,path);
   float span=leave-enter;
   float mask=smoothstep(-.022,.016,span)*smoothstep(0.,.025,leave);
   vec3 sideMask=exp(90.*clamp(lo-enter,vec3(-1.),vec3(0.)));
   sideMask/=max(dot(sideMask,vec3(1.)),.001);
   float vertical=sideMask.y;
   float side=dot(n.xz,vec2(eye.z,-eye.x));
   float across=dot(P.xz,normalize(vec2(eye.z,-eye.x)));
   float far=dot(P.xz,normalize(eye.xz));
   float sheen=gauss(across+.12,.16);
   float internal=max(min(abs(core.x),abs(core.y)),min(abs(core.z),max(abs(core.x),abs(core.y))));
   float key=gauss(internal-.144,.006)*mask;
   float outerRay=dot(P.xz,normalize(eye.xz));
   // Project the rear vertical bevel through the lid along the refracted ray.
   vec2 backCorner=-.228*sign(eye.xz);
   vec2 offset=P.xz-backCorner;
   vec2 forward=normalize(eye.xz);
   float rearDistance=abs(dot(offset,vec2(forward.y,-forward.x)));
   float reach=dot(offset,forward);
   float behind=smoothstep(-.006,.006,reach)*(1.-smoothstep(.166,.198,reach))
                *smoothstep(.04,.26,abs(eye.x*eye.z));


   float border=gauss(span,.038);
   float deep=smoothstep(.01,.26,span);
   vec3 lining=mix(vec3(.001,.025,.32),vec3(.0,.215,.95),.43+.25*side+.26*core.y/.144);
   lining+=hot*(.12*sheen+.08*gauss(span-.14,.07));
   vec3 sky=mix(vec3(.003,.26,.89),vec3(.01,.74,.96),smoothstep(-.21,.15,far));
   vec3 belly=mix(lining,sky,vertical);
   vec3 table=base*.6+hot*(.19+.21*smoothstep(-.22,.2,far)+.12*sheen);
   c=mix(c,table,cap);
   c=mix(c,belly,mask*(.71-.22*deep));
   vec2 projected=abs(P.xz-ray.xz*(-.194));
   float frame=max(projected.x,projected.y);
   float outward=smoothstep(.03,.21,outerRay);
   vec3 inset=mix(vec3(.002,.17,.54),sky,smoothstep(-.014,.004,.144-frame));
   inset=mix(inset,sky,outward);
   inset+=vec3(.22,.67,1.)*(.67*gauss(frame-.144,.005)*(1.-outward)+.45*gauss(rearDistance,.006)*behind);
   inset+=vec3(.25,.53,.81)*1.08*gauss(across+.153,.12)*gauss(outerRay+.117,.08);
   c=mix(c,inset,cap*.92);
   float width=mix(P.x*sign(eye.x),P.z*sign(eye.z),flank);
   float seam=gauss(P.y+.115,.005)*smoothstep(.095,.158,width)*smoothstep(.025,.24,abs(eye.x*eye.z));
   c+=vec3(.12,.33,.47)*seam*(1.-cap);
   c+=vec3(.14,.38,.68)*.28*gauss(P.y+.113,.043)*(1.-cap);
   c+=vec3(.36,.95,1.)*(key*.08+border*.069)*(1.-cap);
   c+=vec3(.10,.38,.82)*.18*gauss(P.y+.16,.048)*(1.-cap);
   c+=vec3(.06,.27,.46)*.2*sheen*gauss(P.y-.19,.08);
   c+=hot*(.062*gauss(span,.061)+.045*sheen);
   c+=room(reflect(-eye,n))*min(.29,fresnel(n,1.52))*.52;
   c+=hot*.49*gauss(.23-facet,.023);
   c+=vec3(.81,.97,1.)*(1.16*bevel+.19*cap*gauss(across+.143,.025)*gauss(far+.12,.09));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`
 cube.fragmentShader=cube.fragmentShader.replaceAll('1.52',String(player.userData.ior)).replace('vec3 inv=sign(ray)/','vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),ray))/')
 // Convex hull planes in object space. The back hit moves with the refracted ray.
 jewel.clear()
 const planes=[]
 const {position,normal}=stone.attributes
 for(let i=0;i<position.count;i+=3){
  const n=new T.Vector3().fromBufferAttribute(normal,i)
  const p=new T.Vector3().fromBufferAttribute(position,i)
  planes.push(new T.Vector4(n.x,n.y,n.z,n.dot(p)))
 }
 // Pack the Blender core into a small array of triangle origins and edge vectors.
 const triangles=[]
 const {inner,tones}=stone.userData
 for(let i=0;i<tones.length;i++){
  const a=new T.Vector3().fromArray(inner,i*9)
  const e=new T.Vector3().fromArray(inner,i*9+3).sub(a)
  const g=new T.Vector3().fromArray(inner,i*9+6).sub(a)
  triangles.push(new T.Vector4(...a,tones[i]),new T.Vector4(...e,0),new T.Vector4(...g,0))
 }
 jewel.material=new T.ShaderMaterial({
  uniforms:{panels:{value:triangles},facets:{value:planes},phase:{value:0}},
  vertexShader:`
   varying vec3 pt,f;
   void main(){
    pt=position;f=normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform vec4 panels[${triangles.length}];
   uniform float phase;
   uniform vec4 facets[${planes.length}];
   varying vec3 pt,f;
   float spot(float d,float w){return exp(-d*d/(w*w));}
   vec4 exitCut(vec3 p,vec3 ray){
    float dist=4.;vec3 hit=vec3(0.);
    for(int j=0;j<${planes.length};j++){
     vec4 plane=facets[j];float speed=dot(plane.xyz,ray);
     if(speed>.0001){
      float t=(plane.w-dot(plane.xyz,p))/speed;
      if(t>0.00001&&t<dist){dist=t;hit=plane.xyz;}
     }
    }
    return vec4(hit,dist);
   }
   // Find the first internal cut on the refracted path.
   vec3 innerReturn(vec3 p,vec3 dir,vec3 base,mat3 camera){
    float distanceAlong=3.,tone=0.;
    vec3 face=vec3(0.),weights=vec3(0.);
    for(int j=0;j<${triangles.length};j+=3){
     vec3 a=panels[j].xyz,e=panels[j+1].xyz,g=panels[j+2].xyz;
     vec3 crossRay=cross(dir,g);
     float det=dot(e,crossRay);
     if(det<.000001)continue;
     vec3 delta=p-a;
     float u=dot(delta,crossRay)/det;
     vec3 q=cross(delta,e);
     float v=dot(dir,q)/det;
     float t=dot(g,q)/det;
     if(min(min(u,v),1.-u-v)>=-.00001&&t>0.&&t<distanceAlong){
      distanceAlong=t;face=cross(e,g);weights=vec3(1.-u-v,u,v);tone=panels[j].w;
     }
    }
    if(distanceAlong>2.)return base;
    vec3 normal=normalize(face);
    vec3 refl=camera*reflect(dir,normal);
    vec3 pt2=camera*(p+dir*distanceAlong);
    float panel=spot(refl.x+.29*refl.y-.24+.24*sin(phase),.29);
    float ribbon=spot(pt2.y-.62*pt2.x+.36*refl.x+.13*cos(phase),.039);
    float shine=smoothstep(.08,.96,weights.y+.44*weights.z+.39*panel);
    vec3 ink=vec3(.009,.022,.32),azure=vec3(.045,.21,1.);
    vec3 ice=vec3(.34,.70,1.),bright=vec3(.68,.865,1.);
    vec3 result=tone<.5?mix(ink,azure,shine):
                tone<1.5?mix(vec3(.21,.37,1.),bright,shine):
                tone<2.5?mix(ink,vec3(.092,.10,.83),shine):mix(azure,ice,shine);
    float rim=spot(min(weights.x,min(weights.y,weights.z)),.027);
    result+=vec3(.32,.66,1.)*(.26*ribbon+.065*rim+.20*panel);
    float mask=(1.-smoothstep(.083,.183,distanceAlong));
    // Let the pale return spread across adjoining lower cuts.
    float lowerCut=1.-smoothstep(-.09,.02,p.y);
    float inside=smoothstep(.0,.16,min(weights.x,min(weights.y,weights.z)));
    float blend=mix(.46,.22+.105*inside,lowerCut);
    return mix(base,result,mask*blend);
   }
   void main(){
    mat3 camera=mat3(viewMatrix);
    vec3 toEye=vec3(camera[0].z,camera[1].z,camera[2].z);
    vec3 N=normalize(f),n=camera*N;
    vec3 ray=refract(-toEye,N,1./${stone.userData.ior});
    vec4 back=exitCut(pt,ray);
    vec3 hit=pt+back.w*ray;
    vec3 reflected=reflect(ray,back.xyz);
    vec3 bounce=camera*reflected;
    vec3 local=camera*pt;
    vec3 rear=camera*hit;
    // Follow the internal reflection to the next face. Weight the return by
    // incidence so bright panels slide across the cut as the stone rotates.
    vec4 second=exitCut(hit,reflected);
    vec3 farHit=camera*(hit+reflected*second.w);
    float lower=step(n.y,0.);
    float edge=1.-smoothstep(.05,.68,n.z);
    float path=smoothstep(.025,.69,back.w);
    float h=abs(pt.y)/.62;
    float u=abs(pt.x)/max(.001,abs(pt.x)+abs(pt.z));
    float w=min(u,1.-u);
    float crown=1.-lower;
    vec3 ink=vec3(.019,.039,.31),sky=vec3(.18,.32,1.),white=mix(vec3(.81,.89,1.),vec3(.43,.68,1.),lower);
    float fold=abs(rear.y+.38*abs(rear.x));
    float cut=spot(fold,.096);
    float secondary=spot(farHit.x+.36*farHit.y-.05,.135);
    float soft=spot(bounce.x+.4,.36);
    float strip=spot(farHit.y+.56*farHit.x-.16,.043);
    float deep=spot(h-.32,.34);
    float intensity=.45+.118*crown-.074*n.x-.25*path+.125*cut+.092*secondary+.052*soft-.30*deep*lower;
    vec3 c=mix(ink,sky,smoothstep(.045,.49,intensity));
    c=mix(c,white,smoothstep(.33,.94,intensity));
    float band=1.-smoothstep(.074,.146,abs(w-.245)*.48+h*.51);
    c=mix(c,mix(vec3(.16,.27,.87),vec3(.27,.44,1.),secondary),lower*band*.72);
    float midline=abs(h-.54+.74*w);
    float split=1.-smoothstep(-.02,.02,h-.54+.74*w);
    float glint=spot(w-.43+.45*h,.027);
    float ghost=spot(h-.28+.38*w,.028);
    c=mix(c,ink,.43*crown*split*(1.-smoothstep(.04,.35,w))*(1.-h));
    c+=white*crown*(.19*spot(midline,.032)+.11*ghost+.075*glint);
    c+=white*lower*(.115*smoothstep(.28,.49,w)+.067*spot(w-.36,.05));
    float rim=abs(local.x)/max(.05,.414*(1.-h));
    float skim=smoothstep(.44,.98,rim);
    c+=white*lower*(.49*skim+.12*spot(rim-.73,.104));
    c+=vec3(.28,.35,1.)*lower*.12*spot(h-.49,.077)*secondary;
    float prism=spot(h-.43*w,.051);
    float outer=spot(w-.39,.08);
    c+=vec3(.50,.55,1.)*(.14*prism+.026*outer*lower+.11*strip);
    c+=white*(.073*spot(fold,.013)+.083*spot(rear.x-.48*rear.y,.034)+.47*edge);
    // Moving studio cards are sampled on the back and second return.
    float shift=.072*sin(phase+.41);
    float mirror=rear.x-.57*rear.y+shift;
    float ribbon=farHit.y+.46*farHit.x-.19-.08*cos(phase);
    float keyLight=spot(mirror,.072)*(.47+.53*secondary);
    float cool=spot(ribbon,.041);
    float fracture=h+.64*w-.47-.022*sin(phase);
    float shard=smoothstep(-.02,.018,fracture)*(1.-smoothstep(.08,.16,fracture));
    float outside=smoothstep(.027,.16,w);
    float shadow=lower*(.28+.47*deep)*spot(w-.25,.245)*smoothstep(.11,.34,h);
    c=mix(c,vec3(.015,.042,.37),shadow);
    c=mix(c,vec3(.076,.112,.53),.60*crown*shard*outside);
    c+=vec3(.22,.54,1.)*lower*band*(.12+.13*secondary);
    c+=white*(.21*spot(fracture,.019)*outside*crown+.07*keyLight+.11*cool);
    c+=vec3(.34,.53,1.)*.08*spot(rear.y+.31*rear.x-shift,.038);
    float sweep=spot(local.y+.55*local.x-.56*sin(phase-.46),.048);
    c+=white*sweep*(.09+.19*secondary)*(.5+.5*cos(phase+1.15));
    c+=white*.45*spot(local.y-.57,.063)*pow(.5+.5*cos(phase),18.);
    float facetCut=h-.62*w-.064*n.x;
    float stepLight=spot(facetCut-.083,.024)*smoothstep(.16,.31,w);
    float flare=spot(farHit.x-.28*farHit.y+.06+shift,.035);
    c+=vec3(.57,.78,1.)*(.21*stepLight+.14*flare*secondary);
    c=mix(c,ink,.20*smoothstep(.006,.102,facetCut)*spot(h-.39,.118)*lower);
    c=innerReturn(pt,ray,c,camera);
    float whitePoint=smoothstep(.42,.89,max(c.r,c.g));
    c=mix(c,vec3(.003,.032,.40),.16*(1.-whitePoint));
    c+=vec3(.009,.026,.127)*(1.-whitePoint);
    c+=mix(vec3(.25,.32,.40),vec3(.12,.245,.43),lower)*whitePoint*whitePoint;
    // Keep the triangular blue return distinct from the white reflected rim.
    float kite=1.-smoothstep(.081,.158,abs(w-.226)*.48+h*.49);
    float pool=spot(h-.32,.236)*lower*(1.-smoothstep(.245,.52,w));
    c=mix(c,vec3(.019,.032,.32),.61*pool);
    c=mix(c,mix(vec3(.115,.265,1.),vec3(.42,.755,1.),.50*secondary+.27*keyLight),.74*kite*lower);
    // Cobalt to ice to cool white, with the hottest color limited to the rim.
    float returnLight=lower*(.40*skim+.34*smoothstep(.47,.93,h));
    c+=vec3(.38,.63,1.)*returnLight;
    c=mix(c,vec3(.70,.86,1.04),lower*.52*smoothstep(.67,.975,rim));
    c+=vec3(.15,.19,.32)*lower*spot(w-.37,.12)*spot(h-.58,.2);
    c+=white*crown*(.105*soft+.125*spot(midline,.051)+.115*outside*ghost);
    // A broad frosted key on the crown and an indigo return in the pavilion.
    float coolKey=spot(local.x+.115,.14)*smoothstep(.04,.5,h)*crown;
    c+=vec3(.27,.36,.53)*coolKey;
    c+=vec3(.33,.46,.82)*spot(midline,.039)*crown*(.39+.2*soft);
    float interior=lower*spot(h-.30,.19)*spot(w-.245,.17);
    c=mix(c,vec3(.017,.025,.29),interior*.42*(1.-kite));
    c+=vec3(.28,.48,.98)*.22*spot(h-.55,.135)*lower*skim;
    float keyEdge=smoothstep(.66,.96,rim)*lower;
    c+=vec3(.13,.19,.32)*keyEdge;
    c+=vec3(.11,.22,.45)*lower*spot(w-.22,.107)*spot(h-.18,.09);
    float ribs=spot(min(abs(pt.x),abs(pt.z)),.008);
    float belt=spot(pt.y,.009);
    c+=vec3(.64,.83,1.)*(.68*ribs+.58*belt+.38*smoothstep(.61,1.,h));
    c+=vec3(.38,.53,1.)*lower*(.13*spot(pt.y,.044)+.15*spot(min(abs(pt.x),abs(pt.z)),.033));
    c+=vec3(.25,.53,1.)*(.13*spot(h-.24,.077)*secondary);
    // Periwinkle bounce from the pavilion. Keep the narrow blue return under the belt.
    float veil=.28+.21*lower-.27*lower*band;
    c.r=mix(c.r,.82*c.g+.18*c.b,veil);
    c.g=mix(c.g,.82*c.g+.18*c.b,veil*.20);
    c.b*=1.-veil*.054;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
}

// A lens glint stays on a vertex. The depth buffer occludes the rear vertices.
export function crystalGlints(jewel){
 const quad=new T.PlaneGeometry(1,1)
 const marks=[[0,.62,0,.32,0],[.414,0,0,.22,1.04],[0,0,-.414,.21,3.16],[0,-.62,0,.185,4.83]]
 const sprites=marks.map(([x,y,z,size,delay])=>{
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
   uniforms:{intensity:{value:0}},
   vertexShader:`
    varying vec2 xy;
    void main(){
     xy=uv*2.-1.;
     vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
     v.xy+=position.xy*length(modelMatrix[0].xyz);
     v.z+=.009;
     gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`
    uniform float intensity;
    varying vec2 xy;
    void main(){
     vec2 p=abs(mat2(.998,.064,-.064,.998)*xy);
     float r=length(p);
     float rays=exp(-46.*min(p.x,p.y)-3.3*r);
     float glow=exp(-9.*r)+.18*exp(-4.4*r);
     float core=exp(-73.*r*r);
     float power=(1.-smoothstep(.72,1.,r))*intensity;
     vec3 c=vec3(.46,.67,1.)*glow+vec3(.86,.95,1.)*(core+2.7*rays);
     vec3 rgb=min(vec3(1.),c*power);gl_FragColor=vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
    }`
  })
  const sprite=new T.Mesh(quad,mat)
  sprite.position.set(x,y,z);sprite.renderOrder=4
  jewel.add(sprite)
  return {sprite,size,delay}
 })
 return (phase,visible)=>{
  for(const {sprite,size,delay} of sprites){
   const pulse=Math.pow(.5+.5*Math.cos(phase-delay),18)
   sprite.visible=visible&&pulse>.003
   sprite.scale.setScalar(size*(.34+.66*Math.sqrt(pulse)))
   sprite.material.uniforms.intensity.value=pulse
  }
 }
}
