// Cycles rendered the same object and camera every two degrees.
export function turntable(host, refresh) {
 const surface=document.createElement('canvas')
 surface.className='cycles'
 surface.width=surface.height=960
 surface.hidden=true
 surface.setAttribute('aria-hidden','true')
 host.append(surface)
 const ctx=surface.getContext('2d')
 const cache=new Map(),pending=new Set(),failed=new Set()
 let current=-1,painted=-1
 const wrap=n=>(n+180)%180
 function load(n){
  if(cache.has(n)||pending.has(n)||failed.has(n)||pending.size>=5)return
  pending.add(n)
  const img=new Image()
  img.onload=()=>{
   pending.delete(n)
   cache.set(n,img)
   if(cache.size>28)cache.delete(cache.keys().next().value)
   if(current>=0){
    if(current===n||painted<0)refresh()
    else ahead()
   }
  }
  img.onerror=()=>{pending.delete(n);failed.add(n);if(n===current)refresh()}
  img.src=new URL('./blueveil/'+n+'.webp',import.meta.url)
 }
 function ahead(){
  for(const d of [0,1,-1,2,-2,3,4,5])load(wrap(current+d))
 }
 return function show(active,angle){
  current=active?wrap(Math.round(angle/2)):-1
  if(active)ahead()
  const image=cache.get(current)
  if(image&&current!==painted){
   ctx.drawImage(image,0,0,960,960)
   painted=current
  }
  surface.hidden=!active||painted<0||failed.has(current)
  return !surface.hidden
 }
}
