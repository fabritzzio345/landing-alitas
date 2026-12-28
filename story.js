const scene = document.querySelector('.stage');
const story = document.querySelector('.story');
const canvas = scene.querySelector('canvas');
const ctx = canvas.getContext('2d');
const photo = document.querySelector('#food');
const intro = scene.querySelector('.intro');
const side = scene.querySelector('.side');
const title = scene.querySelector('.build');
const lineup = scene.querySelector('.lineup');
const flavorPhoto = lineup.querySelector('.flavor-photo');
const seeFlavors = scene.querySelector('.see-flavors');
const surroundings = [document.querySelector('header'), intro, side, scene.querySelector('.controls')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = n => Math.max(0, Math.min(1, n));
let progress = 0, start = 0, lastFrame = 0, dirty = true;
const seg = (a,b) => clamp((progress-a)/(b-a));

function replay(){
  start = reduced ? 0 : performance.now();
  dirty = true;
}
document.querySelector('#replay').onclick = () => {
  window.scrollTo({top:0, behavior:'instant'});
  replay();
};
const sections = document.querySelectorAll('main section');
const links = document.querySelectorAll('header nav a');
function onScroll(){
  const distance = story.offsetHeight - scene.offsetHeight;
  progress = clamp(-story.getBoundingClientRect().top / Math.max(1,distance)) * 100;
  if(progress > 0) start = 0;
  let active = 0;
  sections.forEach((section,i)=>{
    if(section.getBoundingClientRect().top <= innerHeight*.35) active = i;
  });
  if(window.scrollY + innerHeight >= document.documentElement.scrollHeight-2) active = sections.length-1;
  links.forEach((link,i)=>{
    if(i === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  dirty = true;
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
function shake(t){
 const decay=(1-clamp(t/.36))**2
 const x=3.5*Math.sin(t*46)*decay
 const y=7*Math.sin(t*32)*decay
 for(const el of surroundings)el.style.translate=decay?x+'px '+y+'px':''
 return [x,y]
}
// Follow the rising vapor back through the moving air, then mix it with fresh vapor.
const columns=192,rows=144
function newSteam(seed){
 const layer=document.createElement('canvas')
 layer.width=columns;layer.height=rows
 const surface=layer.getContext('2d')
 return {seed,layer,surface,image:surface.createImageData(columns,rows),
 field:new Float32Array(columns*rows),next:new Float32Array(columns*rows),clock:0}
}
const vapors=[newSteam(1),newSteam(6),newSteam(3.5)]
function advance(state){
 const {field,next,seed}=state
 const time=state.clock+=1/30
 const eddies=[]
 for(let k=0;k<4;k++){
 const phase=(time*.295+k*.25+seed*.14)%1
 const sign=k%2?1:-1
 eddies.push([96+sign*(14+phase*28)+10*Math.sin(time+seed+k),132-phase*129,
 sign*1.85*Math.sin(Math.PI*phase),14+phase*22])
 }
 const breath=.72+.18*Math.sin(time*2.2+seed)+.1*Math.sin(time*3.7)
 for(let y=1;y<rows-1;y++){
 const h=1-y/rows
 const wind=.31*Math.sin(6*h-time*1.2+seed)+.12*Math.cos(18*h-time*2)
 for(let x=1;x<columns-1;x++){
 const k=y*columns+x
 const dx=x-96
 let vx=wind+dx*.006+.31*Math.sin(y*.14+time*2.1+seed)*Math.cos(x*.09-time)
 let vy=-1.8+.72*h-.24*Math.cos(dx*.09+time*1.8)
 for(const [cx,cy,spin,r] of eddies){
 const a=x-cx,b=y-cy
 const rotation=spin*r/(r*r+a*a+b*b)*1.22
 vx-=rotation*b
 vy+=rotation*a
 }
 const sx=Math.max(0,Math.min(columns-1.01,x-vx))
 const sy=Math.max(0,Math.min(rows-1.01,y-vy))
 const ix=sx|0,iy=sy|0,i=iy*columns+ix
 const fx=sx-ix,fy=sy-iy
 const top=field[i]*(1-fx)+field[i+1]*fx
 const bottom=field[i+columns]*(1-fx)+field[i+columns+1]*fx
 let density=(top*(1-fy)+bottom*fy)*(.992-.012*h)
 if(y>131){
 const flicker=Math.sin(time*2.6+seed)*5
 const d=dx-flicker
 const source=Math.exp(-d*d/94)+.58*Math.exp(-((d+26)**2)/51)+.43*Math.exp(-((d-21)**2)/34)
 density+=source*breath*.19*(y-131)/11
 }
 next[k]=density
 }
 }
 state.field=next
 state.next=field
}
function renderVapor(state){
 const data=state.image.data
 for(let y=0;y<rows;y++){
 const h=1-y/rows
 const fade=clamp(h*12)*clamp((1-h)*3.3)
 for(let x=0;x<columns;x++){
 const k=y*columns+x,i=k*4
 const density=state.field[k]
 const edge=clamp((1-Math.abs(x-96)/96)*4)
 const rim=clamp((x-80)/80)
 data[i]=228+26*rim
 data[i+1]=224-8*rim
 data[i+2]=218-32*rim
 data[i+3]=255*fade*edge*clamp(density*1.25)
 }
 }
 state.surface.putImageData(state.image,0,0)
}
let steamClock=0
function updateSteam(){
 const now=performance.now()
 if(steamClock&& (reduced||now-steamClock<32))return
 const steps=steamClock?Math.min(3,Math.round((now-steamClock)/33)):35
 steamClock=now
 for(const state of vapors){
 for(let i=0;i<steps;i++)advance(state)
 renderVapor(state)
 }
}
function warmSteam(x,y,width,rise,variant,opacity){
 updateSteam()
 ctx.save()
 ctx.globalAlpha*=opacity
 ctx.globalCompositeOperation='screen'
 ctx.translate(x,y)
 if(variant>=2)ctx.scale(-1,1)
 ctx.drawImage(vapors[variant%3].layer,-width/2,-rise,width,rise)
 ctx.restore()
}
function steam(){
 const sources=[[711,489,450,290],[377,402,270,175],[1291,337,298,205],[195,620,285,195],[1350,630,285,201]]
 sources.forEach(([x,y,w,h],i)=>{
 warmSteam(x,y,w,h,i,i===0?.61:.49)
 })
}

const plate = new Path2D('M463 570 Q466 483 627 448 L663 436 689 421 738 404 758 392 788 370 822 377 848 351 866 358 882 340 909 356 941 348 971 367 1005 374 1057 425 Q1220 466 1220 570 C1220 678 1050 738 841 738 C635 738 463 670 463 570Z');
function drawPlate(split) {
  if (!split) {
    ctx.clip(plate);
    ctx.drawImage(photo, 0, 0, 1672, 941);
    return;
  }
  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.translate(direction * split * 95, -split * 18);
    ctx.rotate(direction * split * .035);
    ctx.clip(plate);
    ctx.beginPath();
    ctx.rect(direction < 0 ? 0 : 841, 0, 841, 941);
    ctx.clip();
    ctx.drawImage(photo, 0, 0, 1672, 941);
    ctx.restore();
  }
}

function draw(now){
  const mobile = matchMedia('(max-width: 820px) and (orientation: portrait), (max-width: 620px)').matches;
  const w = scene.clientWidth, h = scene.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  const cw = Math.round(w*ratio), ch = Math.round(h*ratio);
  if(canvas.width !== cw || canvas.height !== ch){
    canvas.width = cw;
    canvas.height = ch;
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  const end = seg(72,90);
  const elapsed = start ? clamp((now-start)/1850) : 1;
  const fall = start ? clamp((elapsed-.09)/.32) : 1;
  const impact = start ? clamp((elapsed-.41)/.53) : 1;
  const [dx,dy] = shake(impact);
  const height = 1-fall*fall;
  const bounce = 48*Math.abs(Math.sin(impact*3*Math.PI))*(1-impact)**4;
  for(const [el,alpha] of [[intro,1-seg(5,20)],[side,1-seg(5,20)],[title,seg(18,31)*(1-seg(60,73))]]){
    el.hidden = alpha === 0;
    el.style.opacity = alpha;
  }
  lineup.hidden = end === 0;
  lineup.style.opacity = end;
  lineup.inert = end < .8;
  seeFlavors.hidden = end > .8;
  const frame = flavorPhoto.getBoundingClientRect();
  const full = frame.width / 1672;
  const top = frame.top - scene.getBoundingClientRect().top;
  if(end){
    ctx.save();
    ctx.translate((w-frame.width)/2,top);
    ctx.scale(full,full);
    ctx.globalAlpha = end;
    steam();
    ctx.restore();
  }
  if(end<1){
    const base = mobile ? Math.min(w/890,h/1060) : Math.min(w/1840,h/850);
    const land = seg(55,72);
    const split = reduced ? 0 : Math.sin(Math.PI * seg(25,55));
    const zoom = mobile ? .08 : .25;
    const size = Math.min(base*(1+zoom*seg(22,52)), w/(820+split*210))*(1-land)+full*land;
    const cy = h*(mobile?.53:.51)*(1-land)+(top+540*full)*land;
    ctx.save();
    ctx.translate(w/2+dx,cy+dy);
    ctx.scale(size,size);
    ctx.translate(-841,-540);
    ctx.globalAlpha = 1-end;
    ctx.fillStyle = '#080603';
    ctx.beginPath();
    ctx.ellipse(841,742,378-95*height,27-9*height,0,0,Math.PI*2);
    ctx.fill();
    ctx.save();
    ctx.translate(841,738-height*(mobile ? 160 : 440)-bounce);
    ctx.rotate(-.075*height+.018*Math.sin(impact*15)*(1-impact));
    ctx.translate(-841,-738);
    drawPlate(split);
    ctx.restore();
    const steamIn = seg(32,45)*(1-seg(64,72));
    if(steamIn) warmSteam(711,490,438,258,0,steamIn*.58);
    ctx.restore();
  }
  if(elapsed===1) start=0;
}
function tick(now){
  if(dirty || start || (!reduced && now-lastFrame>33 && progress>=32 && story.getBoundingClientRect().bottom > 0)){
    draw(now);
    lastFrame = now;
    dirty = false;
  }
  requestAnimationFrame(tick);
}
photo.addEventListener('load',()=>{dirty=true});
photo.decode().then(()=>{
  document.body.classList.add('ready');
  onScroll();
  if(!progress) replay();
  requestAnimationFrame(tick);
});
