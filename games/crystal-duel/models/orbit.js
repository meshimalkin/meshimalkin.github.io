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
 // Each flat cut has independent corner weights. The equator and ribs
 // follow the surface through the full orbit, including the back.
 jewel.clear()
 const coords=[]
 for(let j=0;j<stone.attributes.position.count;j++)coords.push(j%3===0?1:0,j%3===1?1:0,j%3===2?1:0)
 stone.setAttribute('corners',new T.Float32BufferAttribute(coords,3))
 jewel.material=new T.ShaderMaterial({
  vertexShader:`
   attribute vec3 corners;
   attribute float transmission,spectrum;
   varying vec3 v,f,pt,bc;
   void main(){
    pt=position;bc=corners;f=normalMatrix*normal;
    v=vec3(transmission,spectrum,0.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 v,f,pt,bc;
   float spot(float d,float w){return exp(-d*d/(w*w));}
   void main(){
    vec3 n=normalize(f);
    vec3 ray=refract(vec3(0.,0.,-1.),n,1./${stone.userData.ior});
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    float key=spot(r.x+.49,.28)*spot(r.y-.72,.43);
    float fill=spot(ray.x-.22,.1)*spot(ray.y-.23,.22);
    vec3 d=bc/max(fwidth(bc),vec3(.00001));
    float line=1.-smoothstep(.0,1.35,min(d.x,min(d.y,d.z)));
    float rib=spot(min(abs(pt.x),abs(pt.z)),.01);
    float waist=spot(pt.y+.024-abs(pt.x)*.205,.010)*smoothstep(.353,.38,length(pt.xz));
    float edge=pow(1.-clamp(n.z,0.,1.),2.);
    float cut=spot(pt.y+.16,.16);
    float intensity=clamp(.13+v.x*.61+.16*key+.105*fill-.06*n.x+.02*n.y-.18*cut,0.,1.);
    vec3 blue=mix(vec3(.049,.042,.33),vec3(.31,.42,1.),smoothstep(.04,.56,intensity));
    vec3 c=mix(blue,vec3(1.,.99,1.),smoothstep(.32,.91,intensity));
    c=mix(c,vec3(.18,.35,1.),max(0.,v.y)*.54);
    // Return a narrower, inverted kite inside each large cut.
    float band=bc.x-.48*bc.y+.2*bc.z;
    float inner=smoothstep(.015,.07,min(bc.x,min(bc.y,bc.z)));
    float shadow=smoothstep(.0,.12,band)*inner;
    float sliver=spot(band,.11)*inner;
    c=mix(c,vec3(.016,.013,.28),(.24*shadow+.42*cut)*(1.-edge));
    c+=vec3(.47,.66,1.)*(.095*sliver+.19*fill*inner+.045*spot(band-.18,.08)*inner);
    c+=vec3(.36,.43,.76)*.34*spot(length(pt.xz)-.33,.044)*edge;
    c+=vec3(.62,.63,1.)*.13*smoothstep(.25,.63,pt.y);
    c+=vec3(.92,.94,1.)*(.065*line+.58*rib+.59*waist+.84*edge+.14*key+.13*fill);
    c+=vec3(.36,.45,1.)*.10*smoothstep(.4,.62,abs(pt.y));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
}
