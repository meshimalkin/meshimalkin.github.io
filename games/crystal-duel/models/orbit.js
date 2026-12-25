// Keep the game palette and let parallax move the inner walls across each face.
export function orbitMaterials(tile,cube,jewel,geometry){
 const [slab,player,stone]=geometry
 tile.fragmentShader=tile.fragmentShader
 .replace('clear?1.46:', 'clear?'+slab.userData.ior+':')
 .replace('P.x+P.z);','dot(P.xz,normalize(eye.xz)));')
 .replace('step(P.z,P.x)','smoothstep(-.08,.08,dot(P.xz,vec2(eye.z,-eye.x)))')
 const src=cube.fragmentShader
 cube.fragmentShader=src.slice(0,src.indexOf('   float back=min'))+`
   vec3 innerPoint=P-ray*(-min(.205,path));
   vec2 box=abs(innerPoint.xz);
   float inset=max(box.x,box.y);
   float inside=1.-smoothstep(.147,.157,inset);
   float aa=max(.003,fwidth(inset));
   float line=gauss(inset-.151,.004+aa*.45);
   float side=dot(n.xz,vec2(eye.z,-eye.x));
   float across=dot(P.xz,normalize(vec2(eye.z,-eye.x)));
   float far=dot(P.xz,normalize(eye.xz));
   vec3 table=base*.43+hot*(.14+.53*inside+.24*smoothstep(-.25,.22,far));
   table+=vec3(.62,.89,1.)*(.38*line+.1*gauss(far+.197,.048));
   table+=hot*.2*gauss(box.x-box.y,.012)*(1.-inside);
   float alongInner=mix(box.x,box.y,flank);
   float border=gauss(alongInner-.15,.005);
   float height=P.y-.10*eye.y;
   float wall=1.-smoothstep(.142,.16,alongInner);
   float band=gauss(height+.15,.005)*wall+border*smoothstep(-.165,-.144,height);
   c+=hot*(.02+.032*side+.19*band+.07*wall*gauss(height+.15,.047));
   c+=vec3(.26,.79,1.)*.17*band;
   c=mix(c,table,cap);
   c+=room(reflect(-eye,n))*fresnel(n,1.52)*.46;
   c+=hot*.39*gauss(.23-facet,.023);
   c+=vec3(.81,.97,1.)*(1.16*bevel+.24*cap*gauss(across+.143,.025)*gauss(far+.12,.09));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`
 cube.fragmentShader=cube.fragmentShader.replaceAll('1.52',String(player.userData.ior))
 // Refract the softbox in camera space. Keep the chromatic cuts in object space.
 jewel.clear()
 const mat=jewel.material
 mat.vertexShader=mat.vertexShader.replace('local=position;', 'local=(modelViewMatrix*vec4(position,0.)).xyz;')
 mat.fragmentShader=mat.fragmentShader.replace('float central=', 'float aligned=pow(abs(viewMatrix[0].x),14.);float central=')
 .replace('(.75*central+.62*belt+.44*rim)','(aligned*(.75*central+.62*belt+.44*rim)+.49*pow(1.-abs(normalize(faceNormal).z),2.))')
 .replace('gl_FragColor=vec4(color,1.);',`
    vec3 n=normalize(faceNormal);
    vec3 ray=refract(vec3(0.,0.,-1.),n,1./${stone.userData.ior});
    float skyLight=exp(-pow(abs(ray.x+.19)*6.,2.));
    vec3 response=mix(shade,body,smoothstep(.0,.54,brightness));
    response=mix(response,shine,smoothstep(.29,.93,brightness+.12*skyLight));
    response+=shine*(.14*skyLight+.29*pow(1.-abs(n.z),2.)+.14*reflection);
    color=mix(response,color,.35+.65*aligned);
    gl_FragColor=vec4(color,1.);`)
}
