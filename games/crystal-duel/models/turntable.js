import * as T from './three.module.min.js'

// Object-space intersections and view-space studio lights for the rotating assets.
export function glassTurntable(stone){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:`
   varying vec3 P,N,E;
   varying float lightness,hue;
   attribute float transmission,spectrum;
   void main(){
    P=position;
    N=normalMatrix*normal;
    E=vec3(modelViewMatrix[0][2],modelViewMatrix[1][2],modelViewMatrix[2][2]);
    lightness=transmission;hue=spectrum;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 P,N,E;
   varying float lightness,hue;
   float band(float t,float width){return exp(-t*t/(width*width));}
   float bevel(vec3 p){
    vec3 a=abs(p);
    return max(min(a.x,a.y),min(a.z,max(a.x,a.y)));
   }
   void main(){
    vec3 n=normalize(N);if(n.z<0.) n=-n;
    vec3 R=reflect(vec3(0.,0.,-1.),n);
    float rim=pow(clamp(1.-n.z,0.,1.),3.);
    float key=pow(max(dot(R,normalize(vec3(-.81,.71,.44))),0.),7.);
    float fill=pow(max(dot(R,normalize(vec3(.76,.28,-.60))),0.),8.);
    vec3 c;
    ${stone ? `
     float strength=clamp(.74*lightness+.21*n.y-.10*n.x+.12+.23*key,.0,1.);
     vec3 ink=vec3(.043,.039,.30),ice=vec3(.245,.32,1.);
     c=mix(ink,ice,smoothstep(.0,.56,strength));
     c=mix(c,vec3(.99,.98,1.),smoothstep(.42,1.,strength));
     c=mix(c,vec3(.16,.46,1.),max(hue,0.)*.48);
     c+=vec3(.68,.8,1.)*(.36*fill+.17*rim+key*.44);
     c+=vec3(.70,.77,1.)*(.27*band(P.y-.065,.042)+.37*smoothstep(.38,.64,abs(P.y)));
    ` : `
     vec3 eye=normalize(E);
     vec3 norm=normalize((vec4(n,0.)*viewMatrix).xyz);
     vec3 ray=refract(-eye,norm,1./1.52);
     vec3 d=(vec3(.23)-sign(ray)*P)/max(abs(ray),vec3(.00001));
     float path=max(0.,min(d.x,min(d.y,d.z)));
     vec3 hit=P+ray*path;
     float corner=bevel(P);
     float edge=smoothstep(.208,.228,corner);
     float back=bevel(hit);
     float cap=smoothstep(.45,.95,norm.y);
     vec3 blue=vec3(.003,.057,.77),cyan=vec3(.025,.73,1.);
     c=blue*vec3(.9,.58+.3*n.x,.49+.25*n.y);
     c+=cyan*(.035+.12*cap+.19*exp(-path*4.)+.085*n.x+.09*fill);
     c+=cyan*(.24*band(back-.21,.024)+.14*band(abs(P.y)-.19,.038));
     c+=cyan*(.26*band(hit.y+.16,.026)+.1*band(back-.11,.05));
     c+=vec3(.65,.94,1.)*(.25*band(back-.214,.007)+.31*key+.36*rim+edge);
     c+=cyan*(.16*band(corner-.207,.024)+.08*(P.y+.23));
    `}
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
}
