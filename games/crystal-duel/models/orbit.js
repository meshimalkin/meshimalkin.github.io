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
   float behind=(1.-smoothstep(-.156,-.124,outerRay))*smoothstep(.03,.25,abs(eye.x*eye.z));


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
   inset+=vec3(.22,.67,1.)*(.67*gauss(frame-.144,.005)*(1.-outward)+.45*gauss(across,.006)*behind);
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
 jewel.material=new T.ShaderMaterial({
  uniforms:{facets:{value:planes}},
  vertexShader:`
   varying vec3 pt,f;
   void main(){
    pt=position;f=normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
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
    vec3 ink=vec3(.032,.028,.259),sky=vec3(.22,.34,1.),white=vec3(1.,.99,1.);
    float fold=abs(rear.y+.38*abs(rear.x));
    float cut=spot(fold,.096);
    float secondary=spot(farHit.x+.36*farHit.y-.05,.135);
    float soft=spot(bounce.x+.4,.36);
    float strip=spot(farHit.y+.56*farHit.x-.16,.043);
    float deep=spot(h-.32,.31);
    float intensity=.45+.118*crown-.074*n.x-.25*path+.125*cut+.092*secondary+.052*soft-.30*deep*lower;
    vec3 c=mix(ink,sky,smoothstep(.045,.49,intensity));
    c=mix(c,white,smoothstep(.33,.94,intensity));
    float band=1.-smoothstep(.094,.123,abs(w-.245)*.48+h*.51);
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
    c+=white*lower*(.58*skim+.14*spot(rim-.73,.074));
    c+=vec3(.28,.35,1.)*lower*.12*spot(h-.49,.077)*secondary;
    float prism=spot(h-.43*w,.051);
    float outer=spot(w-.39,.08);
    c+=vec3(.50,.55,1.)*(.14*prism+.026*outer*lower+.11*strip);
    c+=white*(.073*spot(fold,.013)+.083*spot(rear.x-.48*rear.y,.034)+.47*edge);
    float ribs=spot(min(abs(pt.x),abs(pt.z)),.008);
    float belt=spot(pt.y,.009);
    c+=white*(.74*ribs+.67*belt+.36*smoothstep(.65,1.,h));
    c+=vec3(.48,.61,1.)*(.18*spot(h-.24,.04)*secondary);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
}
