import * as T from './three.module.min.js';

// Same mesh and vertical extension as the thick tile study, normalized to unit width.
export function thickTile(art){
  const mesh=art.makeTile('#ffffff'),g=mesh.geometry.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    p.setY(i,y-(y<-.089?.265*.35:0)-.11);
  }
  g.scale(1/.956,1.17/(.991*.956),1/.956);
  g.computeVertexNormals();g.computeBoundingBox();
  return g;
}
const vertexShader=`
varying vec3 P,W,N;
void main(){
  P=position; W=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
}`;
const studio=`
varying vec3 P,W,N;
uniform vec3 eye;
float gauss(float d,float w){float a=d/w;return exp(-a*a);}
float boxLight(vec3 r, vec3 dir, float radius){
  return smoothstep(cos(radius*1.2),cos(radius*.73),dot(normalize(dir),r));
}
vec3 room(vec3 r){
  vec3 key=vec3(1.,.89,.77)*boxLight(r,vec3(-3.,5.,3.),.39);
  vec3 fill=vec3(.23,.68,1.)*boxLight(r,vec3(3.,3.,-3.),.37);
  return vec3(.06,.13,.38)*(.55+.45*r.y)+key*3.7+fill*2.7;
}
float fresnel(vec3 n,float ior){
  float f=(ior-1.)/(ior+1.);
  return f*f+(1.-f*f)*pow(1.-clamp(dot(eye,n),0.,1.),5.);
}
`;
// Snell refraction through a closed slab, Beer-Lambert absorption and a
// secondary internal side return. All colors below are in linear space.
export function slab(shared,depth){
 return new T.ShaderMaterial({vertexShader,uniforms:{...shared,depth:{value:depth},owner:{value:0}},
 fragmentShader:studio+`
 uniform mat4 projectionMatrix; uniform int owner;
 uniform vec3 players[2];
 uniform sampler2D mirror;
 uniform float depth;
 void main(){
   bool clear=owner==0;
   bool blue=owner==1;
   float ior=clear?1.46:1.48;
   vec3 body=clear?vec3(.067,.14,.505):blue?vec3(.001,.053,.72):vec3(.86,.13,.014);
   vec3 glow=clear?vec3(.28,.49,1.):blue?vec3(.004,.37,1.):vec3(1.,.48,.035);
   vec3 bright=clear?vec3(.94,.98,1.):blue?vec3(.10,.91,1.):vec3(1.,.82,.23);
   vec3 absorb=clear?vec3(.42,.24,.05):blue?vec3(3.,1.58,.07):vec3(.04,1.75,3.);
   vec2 a=abs(P.xz);
   float inner=min(a.x,a.y);
   float h=-P.y;float outer=max(a.x,a.y);
   float lid=1.-smoothstep(.028,.081,h);
   float aa=max(.001,fwidth(h)*.48);
   vec3 n=normalize(N);
   vec3 ray=refract(-eye,n,1./ior);
   vec3 inv=1./max(abs(ray),vec3(.0001));
   vec2 edge=(.5-sign(ray.xz)*P.xz)*inv.xz;
   float floorDist=(ray.y<0.?depth-h:h)*inv.y;
   float sideDist=min(edge.x,edge.y);
   float lengthIn=min(floorDist,sideDist);
   vec3 hit=P+ray*lengthIn;
   vec3 pass=exp(-absorb*max(.0,lengthIn));
   vec2 q=abs(P.xz+ray.xz*min(.10,lengthIn));
   float perimeter=max(q.x,q.y);
   float inside=smoothstep(.335,.359,perimeter);
   float farWall=1.-smoothstep(-.12,.12,mix(P.z,P.x,smoothstep(-.05,.05,q.x-q.y)));
   float split=gauss(q.x-q.y,.042);
   float corner=smoothstep(.315,.484,inner);
   float lip=gauss(h-.033,.0028+aa*.69);
   float foot=gauss(h-depth+.053,.0055+aa);
   float junction=gauss(inner-.449,.012+aa);
   float incidence=fresnel(n,ior);
   vec3 reflected=room(reflect(-eye,n));
   vec3 returnN=edge.x<edge.y?vec3(sign(ray.x),0.,0.):vec3(0.,0.,sign(ray.z));
   float wall=smoothstep(-.03,.045,floorDist-sideDist);
   vec3 internal=room(reflect(ray,returnN))*wall;
   vec3 top=body*(.40+.34*perimeter+.075*smoothstep(-.45,.45,P.x));
   top+=glow*(.009+.067*split*inside+.032*wall);
   top+=glow*inside*(.08+.034*farWall+.12*corner);
   top+=bright*(.016*inside+.105*corner+.008*gauss(perimeter-.35,.012));
   float waist=gauss(h-depth*.53,.137);
   vec3 flank=body*(.36+.13*smoothstep(-.03,.03,a.y-a.x))+glow*(.29-.265*waist+.31*corner);
   flank+=glow*(.11*gauss(h-.09,.066)+.19*gauss(depth-h,.087));
   flank+=bright*(.21*junction+.23*corner+.04*gauss(abs(hit.y)-depth,.035));
   vec3 c=mix(flank,top,lid)*(.54+.46*pass);
   
   c*=mix(.36,.85,lid);
   vec3 card=reflected*min(.28,incidence);
   if(!clear){
     // Match the curved upper bevel on the two occupied Unity tiles.
     vec2 arc=max(a-.429,vec2(0.));
     outer=min(outer,.429)+length(arc);
     float bevel=smoothstep(.424,.457,outer)*(1.-smoothstep(.036,.074,h));
     vec3 satin=bright*gauss(h-.014,.011)*(.099+.042*smoothstep(-.25,.25,P.z-P.x));
     card=mix(card,satin,bevel);
   }
   c+=internal*pass*.037+card;
   float back=1.-smoothstep(-.11,.09,P.x+P.z);
   float farEdge=gauss(outer-.46,.018+aa)*back*lid;
   float knee=gauss(inner-.438,.012)*gauss(h-depth*.5,.21);
   float innerEdge=gauss(h-.072,.021)*(1.-lid);
   c+=glow*(.16*knee+.12*innerEdge);
   c+=mix(vec3(1.,.84,.76),vec3(.25,.8,1.),step(P.z,P.x))*.70*farEdge;
   c+=glow*(.068*gauss(perimeter-.43,.105)*lid+.115*gauss(h-.066,.08));
   c+=bright*(.08*corner+.16*gauss(h-.03,.065))*gauss(.5-inner,.141);
   c+=body*.18*(1.-lid);
   c*=mix(vec3(1.),vec3(.77,.88,1.2),float(clear)*(1.-lid));
   c*=1.-.30*gauss(inner,.25)*gauss(h-.21,.137);
   
   // Sample the mirrored cube pass only at the upper interface.
   vec4 clip=projectionMatrix*viewMatrix*vec4(W,1.);
   vec2 uv=.5+.5*clip.xy/clip.w;
   float proximity=0., total=0.;
   for(int i=0;i<2;i++){
     vec3 gem=players[i];float lift=clamp(gem.y/.62,0.,1.);
     vec2 d=W.xz-gem.xz;
     vec2 delta=d-vec2(.17,-.59)*gem.y;
     float sigma=mix(.135,.178,lift);
     float shadow=exp(-dot(delta,delta)/(2.*sigma*sigma))*mix(.78,.69,lift);
     shadow+=gauss(max(abs(d.x),abs(d.y)),.19)*.44*(1.-lift);
     c*=1.-lid*min(.94,shadow);
     vec3 bounce=i==0?vec3(.005,.46,1.):vec3(1.,.23,.008);
     c+=bounce*lid*gauss(length(d),.36)*(.009+.014*lift);
     float weight=exp(-dot(d,d)*2.);
     proximity+=weight*lift;total+=weight;
   }

   // A polished interface displaces the return toward the footprint.
   // Compress the height of the virtual image by the transmitted angle.
   proximity/=max(.001,total);
   uv.y-=projectionMatrix[1][1]*.5*.62*proximity*(1.-1./ior)*sqrt(1.-eye.y*eye.y);
   vec2 b=vec2(.003+.009*proximity,0.);
   vec4 image=texture2D(mirror,uv,1.4)*.28;
   for(int j=0;j<8;j++){
     image+=texture2D(mirror,uv+b,1.4)*.09;
     b=mat2(.7071,.7071,-.7071,.7071)*b;
   }
   image.rgb=min(image.rgb,glow*image.a*1.26+vec3(.04));
   
   c=mix(c,image.rgb/max(image.a,.025),lid*image.a*mix(.27,.21,proximity));
   float flare=gauss(h-.035,.056)*gauss(.5-inner,.105);
   c+=glow*(.25*flare+.19*gauss(h-depth+.052,.046)+.18*gauss(h-.033,.016));
   c+=bright*(.93*lip+.7*foot+.14*corner*gauss(h-.03,.10)+.09*incidence);
   c+=vec3(1.)*lip*(.28+.18*corner);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`});
}

// Project a subdivided box to a rounded boundary. Keep the faces planar.
export function cubeGeometry(){
 const g=new T.BoxGeometry(.46,.46,.46,4,4,4),p=g.attributes.position,n=g.attributes.normal;
 const v=new T.Vector3(),b=v.clone();
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);
   for(const k of ['x','y','z'])v[k]=Math.sign(v[k])*([0,.213,.23][Math.round(Math.abs(v[k])/.115)]);
   b.copy(v).clampScalar(-.213,.213);
   v.sub(b).normalize();n.setXYZ(i,...v);
   b.addScaledVector(v,.017);p.setXYZ(i,...b);
 }
 return g;
}
export function gem(eye,warm){
 return new T.ShaderMaterial({vertexShader,uniforms:{eye,warm:{value:warm}},fragmentShader:studio+`
 uniform bool warm;
 void main(){
   vec3 n=normalize(N);
   vec3 ray=refract(-eye,n,1./1.52);
   vec3 travel=(.23-sign(ray)*P)/max(abs(ray),vec3(.0001));
   float path=min(min(travel.x,travel.y),travel.z);
   vec3 hit=P+ray*path;
   vec3 v=abs(P);
   vec3 base=warm?vec3(1.,.078,.002):vec3(.001,.084,.90);
   vec3 hot=warm?vec3(1.,.51,.024):vec3(.005,.70,1.);
   vec3 pass=exp(-path*(warm?vec3(.1,2.4,4.2):vec3(5.,2.,.15)));
   float facet=max(max(min(v.x,v.y),min(v.y,v.z)),min(v.x,v.z));
   float bevel=smoothstep(.209,.228,facet);
   float cap=smoothstep(.35,.90,n.y);
   float farY=smoothstep(.06,.12,P.y);
   float flank=step(v.z,v.x);
   float along=mix(P.x,P.z,flank);
   float returnY=P.y+.084;
   float under=1.-smoothstep(-.009,.006,returnY);
   float rib=gauss(returnY,.009);
   vec3 c=base*(.18+.61*pass)+hot*(.01+.008*flank+.012*farY+.045*under);
   c+=hot*(.23*gauss(abs(along)-.208,.08)+.055*gauss(P.y-.19,.095));
   c+=hot*.022*gauss(hit.y+.205,.025);
   float back=min(P.x,P.z);
   float inner= smoothstep(-.095,-.083,back);
   vec3 table=hot*(.12+.12*step(P.x,P.z)+(.21+.44*smoothstep(-.08,.34,P.x+P.z))*inner)+.46*base;
   table+=vec3(.60,.86,1.)*(.52*gauss(back+.09,.006));
   table+=hot*.28*smoothstep(-.08,.23,max(P.x,P.z))*inner;
   table+=vec3(.3,.27,.21)*gauss(P.x+P.z+.23,.16)*smoothstep(.02,.21,P.z-P.x);
   c=mix(c,table,cap);
   c+=vec3(.85,.92,1.)*.51*gauss(P.x+.20,.034)*gauss(P.z-.087,.11)*cap;
   c+=room(reflect(-eye,n))*fresnel(n,1.52)*.55;
   c+=hot*(.58*gauss(.23-facet,.024)+.34*rib*(1.-cap)*smoothstep(-.12,-.07,along));
   c+=hot*.56*gauss(along+.086,.005)*(1.-cap)*smoothstep(-.095,-.08,P.y);
   c+=vec3(1.)*(1.25*bevel+.13*rib*(1.-cap)*smoothstep(-.12,-.07,along)+.8*gauss(P.x-P.z,.009)*cap*smoothstep(.09,.10,-min(P.x,P.z)));
   // At normal incidence the rear interface is centered and the four
   // internal planes form a symmetric square, with no diagonal parallax.
   float axial=smoothstep(.84,.995,max(eye.y,eye.z));
   vec2 projected=mix(P.xy,P.xz,step(eye.z,eye.y));
   float inset=max(abs(projected.x),abs(projected.y));
   float core=1.-smoothstep(.119,.126,inset);
   vec3 normalView=base*.74+hot*(.16+.4*core+.25*(projected.x-projected.y));
   normalView+=hot*.48*gauss(inset-.122,.007)+vec3(1.)*bevel;
   c=mix(c,normalView,axial);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`});
}
