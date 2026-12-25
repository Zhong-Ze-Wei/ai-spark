function animateCrossing(onLetter,onTurn){
  const byId=id=>document.getElementById(id),face=byId('cover')
  const W=1536,T=7.8,min=Math.min,max=Math.max
  const mix=(a,b,t)=>a+(b-a)*t,wrap=(n,m)=>n%m
  const clamp=(x,low=0,high=1)=>max(low,min(high,x))
  const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
  const canvas=byId('view'),crossing=createCrossing(canvas)
  let actorIndex=0
  if(!crossing){
    byId('play').hidden=byId('change-hour').hidden=true
    byId('launch').addEventListener('click',onLetter)
    return {dress(){},refresh(){}}
  }
  // Four scenes, each lasting a round trip. The sun and sky can be
  // advanced independently of the throw, without teleporting the actors.
  const hours=['晨光','听雨','晚霞','月夜'],turn=2*T
  const toggle=byId('play'),dial=toggle.querySelector('circle'),glyph=toggle.querySelector('path')
  const hour=byId('hour'),change=byId('change-hour'),launch=byId('launch')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const stage=canvas.parentElement.parentElement
  let period=1000/60,due=0
  let paused=reduce.matches,elapsed=0,frame=0,visible=true,then=null,tilt=0,goal=0
  let season=reduce.matches?2*turn+4:0,seeking=null,lastHour=-1,lastDial=-1
  let held=0
  const west=byId('west'),east=byId('east')
  function render(){
    const progress=wrap(season/turn,4),i=Math.floor(progress)
    const w=ease((progress-i-.71)/.29)
    const weight=[0,0,0,0]
    weight[i]=1-w;weight[(i+1)%4]=w
    const [dawn,rain,gold,night]=weight,sky={dawn,rain,gold,night,feather:.20}
    const which=(i+(w>.5?1:0))%4
    if(which!==lastHour){
      lastHour=which
      hour.textContent=hours[which]
      change.title='切换到'+hours[(which+1)%4]
      change.setAttribute('aria-label',hours[which]+'，'+change.title)
      stage.dataset.hour=String(which)
    }
    const offset=Math.round(progress*25)
    if(lastDial!==offset){
      dial.style.strokeDashoffset=String(100-offset)
      lastDial=offset
    }
    const hand=crossing.paint(elapsed,sky,tilt,actorIndex,drawAtmosphere)
    if(held!==hand){
      held=hand
      west?.classList.toggle('received',hand===1)
      east?.classList.toggle('received',hand===-1)
    }
  }
  function active(){return visible&&!face.hidden&&!document.hidden&&!paused}
  function tick(now){
    frame=0
    if(!active())return
    // Keep the fractional frame budget. Discarding it makes a 50 Hz display
    // skip every other frame and causes stutter on variable-refresh phones.
    if(now<due-1){schedule();return}
    due=now-due>period?now+period:due+period
    const dt=then===null?0:clamp((now-then)/1000,0,.12)
    then=now;elapsed+=dt
    if(seeking){
      seeking.age+=dt
      season=mix(seeking.from,seeking.to,ease(seeking.age/1.18))
      if(seeking.age>=1.18)seeking=null
    }else season+=dt
    tilt+=(goal-tilt)*(1-Math.exp(-dt*6))
    render();schedule()
  }
  function schedule(){
    if(active()){
      if(!frame)frame=requestAnimationFrame(tick)
    }else{
      if(frame)cancelAnimationFrame(frame)
      frame=0;then=null;due=0
    }
  }
  function pause(value){
    paused=value
    toggle.title=value?'播放动画':'暂停动画'
    toggle.setAttribute('aria-label',toggle.title)
    toggle.dataset.state=value?'paused':'playing'
    glyph.setAttribute('d',value?'M15 12 28 20 15 28Z':'M14 13h4v14h-4zM22 13h4v14h-4z')
    schedule()
  }
  function fit(){
    const width=canvas.clientWidth
    if(!width)return
    const compact=width<870
    period=1000/(compact?30:60)
    const desired=clamp(Math.round(width*Math.max(devicePixelRatio,1.45)/3)*3,630,compact?885:W)
    if(canvas.width!==desired){canvas.width=desired;canvas.height=desired/3*2;render()}
  }
  toggle.addEventListener('click',()=>pause(!paused))
  change.addEventListener('click',()=>{
    const base=seeking?seeking.to:season
    const next=(Math.floor(base/turn+.145)+1.085)*turn
    if(paused||reduce.matches){season=next;seeking=null;render()}
    else seeking={age:0,from:season,to:next}
  })
  function ripple(e,press,box=canvas.getBoundingClientRect()){
    const scale=W/max(1,box.width)
    return crossing.disturb(elapsed,(e.clientX-box.left)*scale,(e.clientY-box.top)*scale,press)
  }
  launch.addEventListener('click',e=>{
    const hit=e.detail&&!paused?ripple(e,true):null
    crossing.launch(elapsed-(paused?2.3:.08),.5,hit)
    if(paused)render()
    onLetter()
  })
  reduce.addEventListener('change',()=>{
    if(reduce.matches){goal=tilt=0;seeking=null;render()}
    pause(reduce.matches)
  })
  document.addEventListener('visibilitychange',schedule)
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(stage)
  }
  if('ResizeObserver' in window)new ResizeObserver(fit).observe(canvas)
  else window.addEventListener('resize',fit)
  let swipe,justSwiped=false
  // A long swipe may begin over a drawn figure or the water button.
  // Do not also open that person's page on the synthetic click at release.
  stage.addEventListener('click',e=>{
    if(!justSwiped||!e.detail)return
    justSwiped=false
    e.preventDefault();e.stopPropagation()
  },true)
  stage.addEventListener('pointerdown',e=>{
    swipe=null;justSwiped=false
    if(!e.isPrimary||e.target.closest('.weather'))return
    if(e.pointerType==='touch'&&onTurn)swipe={x:e.clientX,y:e.clientY,id:e.pointerId}
    if(!paused&&!reduce.matches)ripple(e,true)
  },{passive:true})
  stage.addEventListener('pointercancel',()=>{swipe=null})
  stage.addEventListener('pointerup',e=>{
    if(swipe?.id!==e.pointerId)return
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
    swipe=null
    if(Math.abs(dx)>max(44,Math.abs(dy)*1.9,stage.clientWidth*.11)){
      justSwiped=true
      onTurn(dx<0?1:-1)
    }
  },{passive:true})
  stage.addEventListener('pointermove',e=>{
    if(paused||reduce.matches||!visible)return
    const rect=canvas.getBoundingClientRect()
    ripple(e,false,rect)
    if(e.pointerType!=='mouse')return
    goal=clamp((.44-(e.clientY-rect.top)/max(1,rect.height))*1.15,-.28,.28)
  },{passive:true})
  stage.addEventListener('pointerleave',()=>{goal=0})
  fit();render();pause(paused)
  return {
    dress(index){if(actorIndex!==index){actorIndex=index;render()}},
    refresh(){fit();schedule()}
  }
}
