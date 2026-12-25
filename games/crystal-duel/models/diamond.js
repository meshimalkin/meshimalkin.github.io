import * as T from './three.module.min.js';

// A single bipyramid. The crown and pavilion meet along a continuous V.
// Smaller cuts share their endpoints with the large facets.
function cutStone() {
  const vertices=[], transmission=[], spectrum=[], seams=[];
  function face(a,b,c,values,blues=[0,0,0]) {
    vertices.push(...a,...b,...c);
    transmission.push(...values);
    spectrum.push(...blues);
  }
  const tip=[0,.64,0], point=[0,-.60,0];
  for(const side of [-1,1]){
    const corner=[side*.414,.082,0];
    seams.push(...tip,...corner,...point,...corner);
    for(const depth of [-1,1]){
      const waist=[0,-.047,depth*.39];
      const ridge=[0,.294,depth*.244];
      const crown=[side*.164,.16,depth*.244];
      const lower=[side*.259,.034,depth*.146];
      const base=[side*.132,-.234,depth*.194];
      const heart=[side*.093,-.126,depth*.267];
      const bevel=[side*.313,-.084,depth*.052];
      const left=side<0;
      const key=left ? .19 : 0;
      // Two small shoulder cuts return light toward the central ridge.
      const shoulder=[side*.156,.323,depth*.135];
      const flank=[side*.278,.207,depth*.104];
      face(tip,corner,flank,[.81,.99,.52+key]);
      face(tip,flank,shoulder,left ? [.69,.46,.28] : [.52,.16,.62]);
      face(tip,shoulder,crown,left ? [.71,.47,.17] : [.45,.15,.025],left ? [0,0.44,-0.15] : [0,0.04,0.61]);
      face(shoulder,flank,crown,left ? [.24,.65,.41] : [.105,.75,.078]);
      face(flank,corner,crown,left ? [.41,.81,.26] : [.33,.75,.065]);
      face(tip,crown,ridge,[.72,.055+key,.23+2.5*key],left ? [0,0.72,-0.18] : [0,0.42,0.12]);
      face(ridge,crown,waist,left ? [.24,.25,.72] : [.055,.14,.43],left ? [0.62,-0.12,-0.43] : [0.14,0.32,-0.22]);
      face(crown,corner,lower,left ? [.27,.78,.15] : [.14,.69,.47],left ? [-0.44,0,0.58] : [0.63,0,-0.25]);
      const glint=[side*.176,.052,depth*.254];
      face(crown,lower,glint,left ? [.27,.068,.51] : [.035,.19,.18],left ? [0.22,0.89,-0.32] : [0.84,0.18,0.48]);
      face(lower,waist,glint,[.11,.62,.66+key],left ? [0.74,-0.4,0.35] : [0.2,-0.29,-0.5]);
      face(waist,crown,glint,[.46,.018,.14+key],left ? [-0.4,0.8,0.18] : [0.34,0.68,-0.4]);
      // The recessed kite reflects the crown into the darker pavilion.
      face(waist,lower,heart,[.26,.014,.44+key],left ? [0.38,0.11,-0.14] : [0.61,0.04,0.44]);
      face(heart,lower,base,[.16+key,.022,.042],left ? [0.88,0,0.23] : [0.15,0.03,0.62]);
      face(waist,heart,base,left ? [.045,.38,.07] : [.03,.115,.02],left ? [0.74,1,0.28] : [0.8,0.62,0.08]);
      face(lower,corner,bevel,[.02,.92,.65]);
      face(lower,bevel,base,[.012,.27,.045]);
      const inner=[side*.067,-.31,depth*.166];
      face(waist,base,inner,left ? [.24,.14,.49] : [.07,.13,.34],left ? [0.1,0.65,-0.36] : [0.61,0.05,0.53]);
      face(base,point,inner,[.025,.55,.16]);
      face(waist,inner,point,[.055,.23,.64],left ? [0.6,-0.44,0] : [0.85,0.37,0]);
      face(base,bevel,point,[.10,.39,.51],left ? [0.53,-0.47,0] : [-0.34,0.47,0]);
      face(bevel,corner,point,[.09,.46,.45]);
      if(depth>0) seams.push(...corner,...waist);
    }
  }
  seams.push(...tip,0,.294,.244,0,.294,.244,0,-.047,.39,0,-.047,.39,...point);
  const solid=new T.BufferGeometry();
  solid.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  solid.setAttribute('transmission',new T.Float32BufferAttribute(transmission,1));
  solid.setAttribute('spectrum',new T.Float32BufferAttribute(spectrum,1));
  solid.computeVertexNormals();
  const edges=new T.BufferGeometry();
  edges.setAttribute('position',new T.Float32BufferAttribute(seams,3));
  return {solid,edges};
}

const stone=cutStone();
export function makeDiamond(tint) {
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{tint:{value:new T.Color(tint)}},
    vertexShader:`
      attribute float transmission;
      attribute float spectrum;
      varying float light, blue;
      varying vec3 local;
      varying vec3 faceNormal;
      void main(){
        light=transmission;
        blue=spectrum;
        local=position;
        faceNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying float light, blue;
      varying vec3 local;
      varying vec3 faceNormal;

      // Taper a reflected strip at both ends, filtering its narrow axis in screen pixels.
      float strip(vec2 p, vec2 start, vec2 end, float radius) {
        vec2 axis=end-start;
        vec2 delta=p-start;
        float t=clamp(dot(delta,axis)/dot(axis,axis),0.,1.);
        float width=radius*(.32+2.72*t*(1.-t));
        float dist=length(delta-t*axis);
        float aa=max(width*.76,.65*fwidth(dist));
        return (1.-smoothstep(width-aa,width+aa,dist))*min(1.,width/aa);
      }

      // Signed distance to a cut edge in the stone's local plane.
      float edgeDistance(vec2 p, vec2 a, vec2 b){
        vec2 d=normalize(b-a);
        return dot(p-a,vec2(-d.y,d.x));
      }
      float cut(vec2 p,vec2 a,vec2 b,vec2 c){
        float winding=sign(edgeDistance(c,a,b));
        vec3 edges=winding*vec3(edgeDistance(p,a,b),edgeDistance(p,b,c),edgeDistance(p,c,a));
        float aa=max(.004,.55*fwidth(p.y));
        return smoothstep(-aa,aa,min(edges.x,min(edges.y,edges.z)));
      }

      void main(){
        bool clear=tint.r>.65 && tint.g>.65;
        vec3 shade=clear ? vec3(.039,.038,.255) : tint*.14;
        vec3 body=clear ? vec3(.285,.341,1.) : tint;
        vec3 shine=clear ? vec3(1.,.96,1.) : mix(tint,vec3(1.),.76);
        float reflection=pow(abs(dot(normalize(faceNormal),normalize(vec3(.63,.47,.76)))),12.);
        float spineWidth=mix(.008,.013,smoothstep(-.16,.04,local.y));
        float central=exp(-pow(abs(local.x)/spineWidth,2.));
        float belt=exp(-abs(local.y+.047-abs(local.x)*.312)*58.);
        float outline=abs(local.x)/.414+max((local.y-.082)/.558,(.082-local.y)/.682);
        float rim=smoothstep(.94,1.,outline);
        // Keep the dim return facets distinct from the bright crown.
        float brightness=clamp((light-.30)*1.16+.30+.085*reflection,0.,1.);
        vec3 color=mix(shade,body,smoothstep(.0,.53,brightness));
        color=mix(color,shine,smoothstep(.35,.98,brightness));
        // Adjacent cuts return different amounts of blue sky and white key light.
        if(clear){
          vec3 sky=mix(vec3(.048,.078,.63),vec3(.21,.41,1.),smoothstep(.04,.46,brightness));
          color=mix(color,sky,max(blue,0.)*.79);
          color=mix(color,shine,max(-blue,0.)*.83);
        }
        color+=shine*(.75*central+.62*belt+.44*rim);
        // Continuous soft reflections follow the two cuts on either side of the spine.
        float x=abs(local.x);
        float y=local.y;
        float upperCut=abs(x-(.64-y)*.342);
        float shoulder=smoothstep(.13,.19,y);
        float innerEdge=abs(x-(y+.047)*.79);
        float crownLine=abs(y-(.294-.817*x));
        float innerLight=exp(-innerEdge*76.)*(1.-smoothstep(.15,.18,y));
        float crownLight=exp(-crownLine*68.)*(1.-smoothstep(.15,.175,x));
        float sheen=exp(-upperCut*62.)*shoulder;
        float keySide=1.-smoothstep(-.025,.025,local.x);
        float crownMask=smoothstep(.05,.18,y)*(1.-smoothstep(.45,.63,y));
        color+=shine*keySide*crownMask*.079;
        color=mix(color,body*.52,(1.-keySide)*crownMask*.085);
        color+=shine*(sheen*.34+mix(.31,.47,keySide)*innerLight+.51*crownLight);
        // Narrow highlights follow the shoulder and the lower lip of the crown.
        float lip = abs(y-(.211-.312*x));
        float lipMask = smoothstep(.13,.18,x)*(1.-smoothstep(.39,.414,x));
        float diagonal = abs(y-(.473-.96*x));
        float cutMask = smoothstep(.12,.16,x)*(1.-smoothstep(.25,.30,x));
        float flare = pow(max(0.,dot(normalize(faceNormal),normalize(vec3(-.32,.46,.83)))),20.);
        // A broad key on the left and a shorter reflected streak on the right.
        float keyWidth = mix(61.,44.,keySide);
        float returnCut = abs(y-(.425-.77*x));
        float returnMask = smoothstep(.068,.097,x)*(1.-smoothstep(.145,.18,x));
        float glimmer = exp(-lip*keyWidth)*lipMask;
        glimmer += exp(-diagonal*keyWidth)*cutMask*(.32+.64*keySide);
        glimmer += exp(-returnCut*64.)*returnMask*(1.-keySide);
        color+=shine*(mix(.72,.53,keySide)*glimmer+.09*flare*shoulder);
        if(clear){
          color+=vec3(.012,.008,.11)*crownMask*(1.-keySide);
        }
        // Trace the transmitted view to the inner bevel. Both reflections
        // converge at the point and respond to the slow rotation of the stone.
        float width=max(.012,.56*fwidth(x));
        float below = .312*x-.047-y;
        if(below>0.){
          vec3 normal=normalize(faceNormal);
          vec3 incident=vec3(0.,0.,-1.);
          vec3 ray=refract(incident,faceforward(normal,incident,normal),1./2.42);
          float span=max(.001,(y+.60)*.607);
          float across=x/span;
          float inset=across+.105*ray.x*sign(local.x)+.054*(keySide-.5);
          float fade=smoothstep(0.,.045,below);
          // The reflected girdle folds towards the spine above the bottom tip.
          float fold=(y+.329)*.721;
          float foldedEdge=x-fold+.024*ray.x*sign(local.x);
          float inKite=1.-smoothstep(-width,width,foldedEdge);
          float shadow=exp(-pow(abs(foldedEdge+.01)/.019,2.));
          vec3 violet=clear ? vec3(.062,.035,.253) : tint*.16;
          color=mix(color,violet,.78*shadow*fade*(1.-central));
          color+=body*inKite*fade*.12;

          // Two returns share the outside bevel, separating at the shoulder.
          float bend=smoothstep(.02,.19,below)*(1.-smoothstep(.19,.43,below));
          float innerGap=inset-.71+.103*bend;
          float outerGap=inset-.88-.044*bend;
          float innerRay=exp(-pow(abs(innerGap)*span/width,2.));
          float outerRay=exp(-pow(abs(outerGap)*span/(width*.67),2.));
          float tipFade=smoothstep(.02,.14,span);
          float returnMask=smoothstep(-.01,.045,foldedEdge);
          vec3 returnTint=mix(shine,body,.39+.18*keySide);
          float edgeLight=smoothstep(.48,.82,across)*(1.-smoothstep(.28,.54,below));
          vec3 reflected=returnTint*(.10+.51*innerRay)+shine*(.35*outerRay+.24*edgeLight);
          color+=reflected*fade*returnMask*tipFade;
          color+=shine*fade*(.21*central+.17*(1.-tipFade));
        }
        // The crown reflects the light in short, offset segments across the girdle.
        vec2 facet=vec2(x,y);
        float returnAngle=dot(normalize(faceNormal),normalize(vec3(.48,.15,.86)));
        float flash=.66+.34*pow(abs(returnAngle),6.);
        float shoulderFlash=strip(facet,vec2(.099,.374),vec2(.152,.307),.009);
        float lipFlash=strip(facet,vec2(.15,.192),vec2(.235,.135),.010);
        float waistFlash=strip(facet,vec2(.118,.062),vec2(.194,.024),.014);
        float crownFlash=strip(facet,vec2(.074,.147),vec2(.122,.115),.009);
        float keyFlash=strip(facet,vec2(.187,.148),vec2(.247,.234),.014);
        float returns=mix(.29*shoulderFlash+.49*lipFlash+.46*waistFlash+.21*crownFlash,
                          .34*keyFlash+.16*waistFlash,keySide);
        // The pavilion reflects the side light back through the long bevel.
        float outerFlash=strip(facet,vec2(.292,-.035),vec2(.156,-.213),.016);
        float tipFlash=strip(facet,vec2(.178,-.175),vec2(.078,-.421),.011);
        float blueFlash=strip(facet,vec2(.111,-.068),vec2(.073,-.168),.038);
        float crossFlash=strip(facet,vec2(.298,-.042),vec2(.235,-.203),.017);
        color+=shine*flash*(returns+.48*outerFlash+.42*tipFlash+.63*crossFlash);
        color+=(clear ? vec3(.14,.30,1.) : body)*blueFlash*mix(.08,.34,keySide);
        if(clear){
          // Short mirrored wedges on opposite sides of the crown catch different lights.
          vec2 p=local.xy;
          float recess=cut(p,vec2(.127,.219),vec2(.213,.029),vec2(.079,.105));
          float blueEdge=cut(p,vec2(-.185,.156),vec2(-.23,.019),vec2(-.114,.082));
          float depth=mix(.22,.67,smoothstep(.06,.17,y))*recess+.32*blueEdge;
          color=mix(color,vec3(.041,.055,.31),depth);
          float window=cut(p,vec2(-.37,.10),vec2(-.187,.165),vec2(-.10,.43));
          float ice=cut(p,vec2(.016,.296),vec2(.122,.215),vec2(.078,.409));
          float sliver=cut(p,vec2(.091,.094),vec2(.176,.043),vec2(.112,.039));
          float leftLip=cut(p,vec2(-.218,.024),vec2(-.175,.077),vec2(-.064,-.018));
          float key=.66*window+.33*ice*smoothstep(.23,.39,y)+.56*sliver+.59*leftLip;
          color=mix(color,shine,key*flash);
          // The lower cuts return blue at their wide ends and white near the point.
          float lapis=cut(p,vec2(.012,-.059),vec2(.104,-.174),vec2(.017,-.249));
          float frost=cut(p,vec2(-.135,-.033),vec2(-.017,-.059),vec2(-.092,-.159));
          color=mix(color,vec3(.044,.074,.51),.52*lapis);
          color=mix(color,vec3(.31,.57,1.),.53*frost);
          float glints=strip(p,vec2(.082,.37),vec2(.148,.304),.009)
                     +strip(p,vec2(.139,.202),vec2(.235,.144),.009)
                     +strip(p,vec2(-.192,.161),vec2(-.154,.306),.016)
                     +strip(p,vec2(-.095,-.281),vec2(-.028,-.512),.021)
                     +strip(p,vec2(.226,-.09),vec2(.134,-.346),.018);
          color+=shine*flash*.48*glints;
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const gem=new T.Mesh(stone.solid,material);
  const lines=new T.LineSegments(stone.edges,new T.LineBasicMaterial({
    color:'#f6f4ff',transparent:true,opacity:.51,depthWrite:false,
  }));
  lines.position.z=.004;
  gem.add(lines);
  return {gem,lines};
}
