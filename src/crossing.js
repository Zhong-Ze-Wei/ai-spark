/* 1536 by 1024 scene, timed from one throw to the next. Coordinates are in paper units. */
function createCrossing(canvas){
  const W=1536,H=1024,T=7.8,liftOff=1.12,receive=6.36
  const {sin,cos,PI,hypot,min,max,atan2,sqrt}=Math, tau=PI*2
  const wrap=(n,m=1)=>n>=0?n%m:(n%m+m)%m,clamp=(a,lo=0,hi=1)=>min(hi,max(lo,a))
  const mix=(a,b,t)=>a+(b-a)*t, blend=t=>t*t*(3-2*t),ease=t=>blend(clamp(t))
  const plus=(o,x,y)=>[o[0]+x,o[1]+y],lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
  const ray=(o,a,d)=>plus(o,d*cos(a),d*sin(a))
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  // Jacket, highlights, hair and spectacles echo the chapter's drawings.
  const coats=[
    ['#3a5b70','#728e99',1],['#354458','#697987',2],['#323d46','#687477',0],['#895c36','#c49966',3],
    ['#3f645c','#728b7b',0],['#37465d','#6e8695',1],['#5d4943','#9b7b6b',2],['#374b59','#668092',0],
    ['#36536a','#6a91ac',0],['#3e3c45','#716a74',2],['#535643','#82876b',2],['#7d4b30','#ad805a',3],
    ['#3d4a5d','#6c798f',2],['#314c49','#5f7d76',1],['#5d4c3c','#957656',0],['#345069','#577c91',3],
    ['#253947','#576879',0],['#5c4a34','#90775a',2],['#3f5060','#8296a0',1],['#404d55','#738287',3],
    ['#4a6177','#8094a7',3],['#57533d','#87856d',0],['#444450','#82786a',2],['#2d4458','#6c7e8b',1],
    ['#365466','#618490',3],['#42495d','#76859b',2],['#354150','#966533',0],['#45454a','#817679',1],
    ['#405d7a','#8197b3',1],['#243749','#b5a996',4],['#635b43','#a9966d',3],['#354e63','#83909a',0],
    ['#334650','#788d95',5],['#2f475a','#668894',6],['#506683','#92adbd',2],['#755431','#c39856',3],
    ['#45434b','#7f7b85',7],['#30364e','#626d84',2],['#37565b','#587677',0],['#393943','#6e7680',3],
    ['#3a464c','#708089',2],['#877c67','#d0c2a4',7],['#4e6472','#8397a1',8],['#3b576b','#77949c',1],
    ['#485879','#8b97af',4],['#2d3841','#565c6b',0],['#455c74','#7590a4',0],['#394d64','#637f9a',6]
  ]
  let actorIndex=0
  let seed=81743
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const paper=document.createElement('canvas')
  paper.width=paper.height=164
  const gn=paper.getContext('2d')
  for(let n=0;n<6600;n++){
    const x=random()*164,y=random()*164,w=random()*2+.3
    gn.fillStyle=random()<.42?'rgba(100,51,17,'+(.08*random())+')':'rgba(255,252,235,'+(.107*random())+')'
    gn.fillRect(x,y,w*(random()<.07?3.8:1),w)
  }
  const grain=ctx.createPattern(paper,'repeat')
  function path(v){
    ctx.beginPath()
    v.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})
  }
  function fill(colour,pts,texture=false){
    path(pts);ctx.closePath();ctx.fillStyle=colour;ctx.fill()
    if(texture){ctx.fillStyle=grain;ctx.fill()}
  }
  function line(colour,w,pts){
    path(pts);ctx.lineWidth=w;ctx.strokeStyle=colour;ctx.stroke()
  }
  function dot(colour,x,y,a,b=a,angle=0){
    ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,tau)
    ctx.fillStyle=colour;ctx.fill()
  }
  function band(colour,a,b,top,low=top){
    const theta=atan2(b[1]-a[1],b[0]-a[0])+PI/2
    fill(colour,[ray(a,theta,top),ray(b,theta,low),ray(b,theta,-low),ray(a,theta,-top)],true)
  }
  function wash(p,q,colors){
    const g=ctx.createLinearGradient(...p,...q)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  // Body weight, pelvis, spine inclination, arm joints and neck. All joint
  // angles interpolate with monotone Hermite tangents to avoid overshooting.
  const neutral=[-1,-80,.10,1.75,1.29,1.19,1.26,-.03]
  const together=[1,-78,.13,.86,-.63,1.02,-.67,.095]
  const sends=[
    [0,...together],[.24,1,-78,.12,.9,-.69,1.14,-.76,.08],
    [.63,-12,-75,-.19,1.16,-.93,.68,-.16,-.08],
    [.79,-9,-77,-.09,.82,-1.13,.83,-.12,-.13],
    [.98,6,-76,.18,.49,-1.18,1.97,1.61,-.22],
    [liftOff,13,-73,.46,-.21,-.54,2.63,2.68,-.21],
    [1.32,15,-72,.49,-.36,-.44,2.78,2.84,-.24],
    [1.92,11,-74,.42,-.23,-.35,2.72,2.76,-.20],
    [3.61,9,-75,.37,-.29,-.43,2.67,2.64,-.16],
    [4.55,5,-77,.24,.20,-.33,2.31,2.13,-.12],
    [5.6,-2,-80,.12,1.82,1.15,1.53,1.48,.03],
    [6.24,-3,-80,.08,1.79,1.39,1.56,1.28,.06],
    [7.18,...neutral],[T,...neutral]
  ]
  const catches=[
    [0,...neutral],[1.0,-1,-80,.12,1.72,1.22,1.47,1.22,.01],
    [1.85,-3,-79,.17,1.61,.95,1.24,.87,-.14],
    [3.4,4,-75,.42,.96,-.28,1.01,.04,-.21],
    [4.2,6,-74,.45,.81,-.38,.83,-.13,-.18],
    [5.45,9,-72,.49,.48,-.42,.35,-.07,-.16],
    [6.14,12,-71,.57,.19,-.49,-.09,.05,-.07],
    [receive,13,-71,.57,.23,-.42,.17,-.12,0],
    [6.56,7,-73,.44,.56,-.49,.52,-.45,.11],
    [6.9,-2,-76,.17,.77,-.69,.86,-.73,.17],
    [7.3,1,-78,.16,.68,-.69,.87,-.74,.15],
    [T,...together]
  ]
  function jointPose(keys,t){
    let j=1
    while(j<keys.length-1&&t>keys[j][0])j++
    const a=keys[j-1],b=keys[j],d=b[0]-a[0],u=clamp((t-a[0])/d)
    const tangent=(i,k)=>{
      if(!i||i===keys.length-1)return 0
      const [p,q,r]=[keys[i-1],keys[i],keys[i+1]]
      const left=(q[k]-p[k])/(q[0]-p[0]),right=(r[k]-q[k])/(r[0]-q[0])
      return left*right>0?2*left*right/(left+right):0
    }
    const pose=[]
    for(let k=1;k<a.length;k++){
      pose.push(mix(a[k],b[k],blend(u))+d*u*(1-u)*((1-u)*tangent(j-1,k)-u*tangent(j,k)))
    }
    return pose
  }
  function skeleton(t,side,throwing){
    const [x,y,lean,alpha,beta,gamma,delta,look]=jointPose(throwing?sends:catches,t)
    const origin=side===1?[443,495]:[1254,563]
    const spine=lean-PI/2,hip=[x,y],chest=ray(hip,spine,47)
    const arm=(shoulder,a,b)=>{
      const elbow=ray(shoulder,a,34),wrist=ray(elbow,b,30),tip=ray(wrist,b,6)
      return {shoulder,elbow,wrist,tip,angle:b}
    }
    const front=arm(plus(chest,-4,0),alpha,beta)
    const back=arm(plus(chest,1,3),gamma,delta)
    const grip=plus(origin,side*front.tip[0],front.tip[1]-1.2)
    return {origin,side,hip,chest,lean,look,front,back,grip,spine}
  }
  function drawActor(actor,clock){
    const {origin,side,hip,chest,lean,look,front,back,spine}=actor
    const far=side===1,skin=far?'#bd8060':'#a16f54',lit='#e3b68e'
    const ink='#1c2b33',pants=far?'#404d54':'#263a46'
    const [coat,washLight,hair]=coats[actorIndex+(far?0:1)]
    const gust=sin(clock*tau*7/(T*2)+side)*1.6+sin(clock*tau*12/(T*2))*.8
    ctx.save();ctx.translate(...origin);ctx.scale(side,1)
    const foreFoot=[32,far?-6:-5],otherFoot=[-37,far?0:2]
    for(const foot of [otherFoot,foreFoot]){
      dot('#1323361c',foot[0]+1,foot[1]+1,17,3.3,-.04)
      fill('#16263317',[plus(foot,-5,-2),plus(foot,15,-1),plus(foot,30,6),plus(foot,4,4)])
    }
    function hand(a,unlit){
      ctx.save();ctx.translate(...a.wrist);ctx.rotate(a.angle)
      fill(unlit?skin:lit,[[-4,-3],[5,-3],[12,-1.6],[11,1.2],[4,3],[-3,2]])
      line(skin,1.8,[[3,0],[6,-4],[8,-4]])
      line('#744933',.75,[[7,.6],[12,-.2]])
      ctx.restore()
    }
    function sleeve(a,shade){
      const {shoulder:s,elbow:e,wrist:w}=a
      const c=shade?ink:coat
      hand(a,shade)
      band(c,s,e,9,6.4);dot(c,...e,6.4)
      band(c,e,lerp(e,w,.91),6.2,4.4)
      band('#ebe0d1',lerp(e,w,.88),lerp(e,w,.98),4.2,3.7)
      line(shade?'#476069aa':washLight,2.2,[plus(s,-2,-2),plus(lerp(s,e,.68),-2,0),e])
      line('#12263185',1.5,[plus(e,-3,-2),plus(e,3,1)])
      line('#e8e1cf4c',1.4,[e,lerp(e,w,.77)])
    }
    function leg(foot,z){
      const up=plus(hip,z?4:-5,0),heel=z?0:.46*clamp((lean-.06)*2.7)
      const ankle=plus(foot,14-15*cos(heel)+7*sin(heel),-7*cos(heel)-15*sin(heel))
      const distance=hypot(ankle[0]-up[0],ankle[1]-up[1])
      const flex=sqrt(max(0,40*40-distance*distance*.25))
      const knee=ray(lerp(up,ankle,.5),atan2(ankle[1]-up[1],ankle[0]-up[0])-PI/2,flex*(z?.58:.23))
      const c=z?'#25353d':pants
      band(c,up,knee,10.6,7.2);dot(c,...knee,7.2)
      band(c,knee,ankle,7.2,5.2)
      line('#121d25aa',2.6,[plus(up,-5,0),plus(knee,-4,2),plus(ankle,-3,0)])
      line('#d3d8c653',1.6,[plus(lerp(up,knee,.3),3,0),plus(knee,4,-1)])
      line('#12253175',1.8,[plus(knee,-3,0),plus(knee,4,3)])
      ctx.save();ctx.translate(...foot);ctx.translate(14,0);ctx.rotate(heel);ctx.translate(-14,0)
      fill('#182729',[[-6,-9],[4,-8],[7,-4],[13,-3],[15,0],[-6,0]],true)
      line('#c5c1aa',.7,[[0,-3],[11,-2]]);ctx.restore()
    }
    leg(foreFoot,true);leg(otherFoot,false)
    // Collared shirt, a windblown jacket with a moving hem and angular lapels.
    const neck=ray(chest,spine,10),core=lerp(hip,chest,.56)
    const rear=plus(hip,-21-34*lean,8-23*lean+gust)
    fill('#ddd8ca',[plus(chest,-8,-6),plus(neck,5,1),plus(chest,14,5),plus(hip,16,6),plus(hip,-10,1)])
    fill(coat,[rear,plus(hip,-16,-8),plus(core,-14,-3),plus(chest,-10,-2),plus(neck,-6,2),plus(neck,1,8),plus(core,4,8),plus(hip,4,9),plus(hip,-3,7)],true)
    fill(washLight,[rear,plus(hip,-13,-15),plus(chest,-11,-3),plus(chest,-5,-4),plus(core,-7,0),plus(hip,-11,1)],true)
    fill('#1b3039',[plus(neck,-2,5),plus(chest,6,5),plus(core,4,8),plus(chest,-4,12),plus(chest,-1,7)])
    line('#1d2a34',1.1,[rear,plus(hip,-6,3),plus(hip,4,9)])
    sleeve(back,true)
    band(skin,plus(chest,0,-1),plus(neck,.5,-6),4.8)
    const head=plus(neck,2,-7.7)
    ctx.save();ctx.translate(...head);ctx.rotate(look)
    fill(lit,[[-7,-4],[-4,-9],[5,-9],[9,-5],[9,-1],[11,1],[9,2],[7.9,8],[1,9],[-5,4]],true)
    fill(skin,[[-6,-1],[-1,4],[6,8],[1,9],[-5,6]])
    const silver=[4,6].includes(hair)
    if(hair!==8)fill(silver?'#838787':'#162831',[[-9,-6],[-5,-10],[-7,-12],[0,-11],[4,-12],[9,-9],[10,-6],[5,-5],[2,-1],[0,1],[-3,5],[-7,4],[-8,0],[-10,-1]],true)
    if(hair!==8)line(silver?'#d6d2bf':'#64727a',1,[[-7,-7],[0,-10],[5,-8]])
    if(hair===1){
      dot('#18272b',-10,-7,6,5,-.5)
      line('#c6532a',1.65,[[-8,-6],[-14,-15]])
      line('#263437',1,[[-6,-4],[-13,3],[-20,6+gust]])
    }else if(hair===2||hair===4){
      line(hair===4?'#8b3424':'#1c232b',1.25,[[1,-3],[10,-3],[10,0],[6,.6],[5,-2]])
      line('#dedacf',.6,[[6,-2],[9,-2]])
    }else if(hair===3){
      fill('#142632',[[-11,-5],[-5,-9],[1,-4],[-2,3],[-2,8],[-12,10],[-17,7+gust],[-12,4]])
    }else if(hair===5){
      fill('#1d3045',[[-11,-4],[-10,-10],[-4,-14],[4,-13],[9,-10],[10,-6],[18,-5],[17,-4],[2,-6]])
      line('#677e91',1.1,[[0,-14],[3,-11],[4,-7],[15,-6]])
    }else if(hair===7){
      for(let k=0;k<6;k++)dot('#202b34',-7-k*2.5,-1+k*3.6+gust*k/5,3-k*.22,3.7,-.5)
      line('#bd4321',2,[[-18,14+gust],[-22,11+gust]])
    }else if(hair===8){
      line('#6a5d4b',2.4,[[-1,8],[4,10],[7,9]])
      line('#dfb389',.9,[[-6,-4],[-4,-8],[0,-8.4]])
    }
    dot('#c79069',.3,1.6,1.6,2.2)
    dot(ink,7,-1.5,.95,.68)
    line('#875748',.72,[[6,5],[8,4.5]])
    ctx.restore()
    fill('#fbf0d8',[plus(neck,-5,3),plus(neck,6,4),plus(chest,7,6)])
    sleeve(front,false)
    dot(coat,...front.shoulder,8.2,8)
    line('#72858e',1,[plus(front.shoulder,-8,0),plus(front.shoulder,-5,-6),plus(front.shoulder,3,-6)])
    ctx.restore()
  }
  // A single folded sheet in local XYZ. Angles rotate the actual creases, then
  // project all corners through the same lens. Under the wing is a second fold.
  const sheet=[
    [.771,-.003,0],[-.263,-.024,-.366],[-.227,-.022,-.047],
    [-.328,.147,.004],[-.19,-.005,.070],[-.263,-.002,.373]
  ]
  const faces=[
    [1,2,'#ff8143','#e35019','#ff611f'],[2,3,'#d24716','#9a2b10','#db481a'],
    [3,4,'#7f230e','#b42b0b','#cb380f'],[4,5,'#f1430e','#ff661f','#d1380c']
  ]
  function project({scale,roll,pitch,yaw,tilt=0}){
    const c=cos(yaw),s=sin(yaw),ca=cos(roll),sa=sin(roll),cb=cos(pitch),sb=sin(pitch)
    return sheet.map(([i,j,k])=>{
      const along=i*cos(tilt)-j*sin(tilt),down=i*sin(tilt)+j*cos(tilt)
      const vertical=down*ca+k*sa,transverse=k*ca-down*sa
      const lateral=along*c-transverse*s,depth=along*s+transverse*c
      const factor=scale/(1-depth*scale/1220)
      return [(lateral*cb-vertical*sb)*factor,(lateral*sb+vertical*cb)*factor,depth]
    })
  }
  function plane({x,y,scale,roll,pitch,yaw,tilt}){
    ctx.save();ctx.translate(x,y)
    const pts=project({scale,roll,pitch,yaw,tilt})
    const p=pts.map(k=>k.slice(0,2))
    const layers=faces.map(([a,b,...colours],i)=>({a,b,colours,i,z:pts[a][2]+pts[b][2]+(i===3||i===0 ? .014 : 0)})).sort((a,b)=>a.z-b.z)
    for(const {a,b,colours,i} of layers){
      const face=[p[0],p[a],p[b]]
      const upper=i===0||i===3
      const mid=lerp(p[a],p[0],.61)
      const g=wash(p[b],lerp(p[a],p[0],.33),colours)
      fill(g,face,true)
      line(colours[1],.56,[p[0],p[a],p[b],p[0]])
      if(upper){
        fill('#ffe9b817',[lerp(p[a],p[b],.38),p[0],lerp(p[a],p[b],.6)])
        line('#fff8df7e',.88,[p[a],mid,p[0]])
        line('#ffddbd99',1.05,[p[b],p[0]])
      }else{
        line('#6b150c69',.9,[lerp(p[a],p[b],.7),p[0]])
      }
    }
    ctx.restore()
  }
  const depart={},arrive={}
  for(const side of [-1,1]){
    depart[side]=skeleton(liftOff,side,true).grip
    arrive[side]=skeleton(receive,-side,false).grip
  }
  function flight(t,dir,from,to,gust,weather){
    let [x,y]=t<=liftOff?from.grip:to.grip
    const u=clamp((t-liftOff)/(receive-liftOff)),air=sin(PI*u)
    const turn=ease((t-receive-.53)/.82)
    const startYaw=dir===1?0:PI
    const push=ease((t-.55)/.52)-ease((t-liftOff)/1.3)
    let roll=.55+.09*sin(u*tau*2-.4)
    let pitch=-.05-.21*push+.15*ease((t-5.2)/1)-.15*ease((t-receive)/.48)
    let yaw=0, tilt=0
    let scale=78
    if(t>=liftOff&&t<receive){
      const a=depart[dir],b=arrive[dir]
      // A glider comes close to the observer, banks, then settles into the
      // other actor's outstretched hands. The plane is larger at near depth.
      const f=u+.044*sin(u*tau),z=air*air*(.82+.18*air)
      const focus=1220,depth=focus*(1-1/(1+3.16*air**1.21))
      const magnification=focus/(focus-depth)
      scale*=magnification
      x=mix(a[0],b[0],f)+7*z+dir*(8*sin(2*tau*u-.5)*air-8*gust*air)
      // The rain cell pushes the sheet down once it clears the ledge.
      // Match pitch to the gradient of the gust and fade it at both hands.
      const down=weather.rain*(dir===1?128:74)
      const airPocket=v=>Math.sin(v*PI)**2*(
        down*Math.exp(-((v-.54)**2)/.039) +
        weather.gold*(dir===1?-20:26)*sin(v*tau) +
        weather.night*(dir===1?61:42)*sin(v*PI))
      const dip=airPocket(u)
      const grade=(airPocket(u+.001)-airPocket(u-.001))/1.31
      const rise=93*air-7*sin(tau*u)-6*sin(2*tau*u+.52)*air + 19*weather.gold*z - dip
      scale*=1-.116*weather.rain*z
      y=mix(a[1],b[1],f)-rise-32*gust*air+6*sin(3*tau*u)*z
      yaw=air*(.41*cos(PI*u)-.323+.107*sin(tau*u+.45))
      roll+=z*(.10*cos(3*tau*u)+.122 + weather.rain*.22*sin(2*tau*u)+weather.gold*.16)+gust*.45*air
      pitch=mix(-.26,.10,ease(u))-.1*sin(PI*u)+.091*sin(tau*u+.27)*air-.24*gust*air
      // Near the hand the narrow point dips. The wing banks toward the lens.
      pitch+=.16*ease((u-.65)/.18)*(1-ease((u-.85)/.15))+.61*atan2(grade,1)*air
      roll+=air*(weather.night*.18*sin(u*PI*3)+down/530*sin(u*tau-.5))
    }else if(t>=receive){
      roll=.516*cos(PI*turn)+.27*sin(PI*turn)
      pitch=pitch*(1-2*turn)-sin(turn*PI)*.13
      yaw=PI*turn
      tilt=.245*sin(PI*turn)**2
    }else{
      roll=.516+.18*sin(t*PI/liftOff)**2
      pitch-=sin(t*PI/liftOff)**2*.34
    }
    const pose={scale,tilt,roll:dir*roll,pitch:dir*pitch,yaw:startYaw+dir*yaw}
    const corners=project(pose)
    const grip=lerp(corners[3],corners[0],mix(.164,.668,ease((u-.64)/.36)*(1-turn)))
    const inHand=1-ease(min(u,1-u)/.27)
    return {x:x-inHand*grip[0],y:y-inHand*grip[1],...pose}
  }

  // Cross sections follow BOTH painted banks. Sampling them independently
  // keeps the current inside the tight foreshortened turns, even at the weir.
  function stream(sections){
    const n=sections.length-1
    function spline(t,k){
      const s=clamp(t)*n,i=min(n-1,Math.floor(s)),v=s-i
      const a=sections[max(i-1,0)][k],b=sections[i][k],c=sections[i+1][k],d=sections[min(i+2,n)][k]
      return b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)))
    }
    const N=1024
    const samples=Array.from({length:N+1},(_,i)=>{
      const t=i/N,x=spline(t,0),y=spline(t,1)
      return [x,y,spline(t,2)-x,spline(t,3)-y]
    })
    const point=(t,w)=>{
      const p=clamp(t)*N,j=min(N-1,Math.floor(p)),s=p-j,a=samples[j],b=samples[j+1]
      return [mix(a[0]+w*a[2],b[0]+w*b[2],s),mix(a[1]+w*a[3],b[1]+w*b[3],s)]
    }
    // Project a finger onto a painted cross section. Testing a sparse
    // subset keeps pointer movement cheap even on a dense canvas.
    point.project=(x,y,radius)=>{
      let distance=radius*radius,hit=null
      for(let i=0;i<=N;i+=8){
        const [a,b,dx,dy]=samples[i],u=x-a,v=y-b
        const w=clamp((u*dx+v*dy)/(dx*dx+dy*dy||1))
        const d=(u-dx*w)**2+(v-dy*w)**2
        if(d>=distance)continue
        distance=d
        hit={t:i/N,w:clamp(w,.16,.84),width:hypot(dx,dy),point}
      }
      return hit
    }
    return point
  }
  const headwater=stream([
    [309,201,303,205],[400,222,368,225],[430,242,393,239],[397,260,373,250],
    [302,275,293,264],[232,301,214,282],[195,329,164,309],[184,355,131,350],
    [204,378,146,388],[240,402,203,420],[308,430,277,443],[380,457,344,454]
  ])
  const river=stream([
    [547,521,538,534],[653,543,644,558],[740,560,723,584],[833,582,771,608],
    [910,616,803,637],[947,664,800,664],[914,711,774,689],[806,757,691,706],
    [773,804,558,731],[813,835,449,781],[920,862,424,855],[1083,901,507,944],
    [1236,966,655,1004],[1366,1042,837,1050],[1440,1095,1026,1116]
  ])
  const lanes=Array.from({length:368},(_,i)=>{
    const near=i<300,w=.04+.91*random(),broad=i%9===0
    return {flow:near?river:headwater,near,w,offset:random(),period:(near?9.3:17)+4*random()+Math.abs(.5-w)*5,
      span:(.006+random()**2*.052)*(broad?2.3:1),strength:random(),broad,
      beat:random()*5+2,depth:random(),light:random()>.22}
  })
  const spray=Array.from({length:145},()=>[random(),random(),random(),random(),random()])
  const landing=Array.from({length:58},()=>[random(),random(),random()])
  function ring(x,y,size,age,color,opacity){
    ctx.strokeStyle=color
    ctx.lineWidth=1.45
    for(let i=0;i<2;i++){
      const f=age-.21*i
      if(f<=0||f>1)continue
      const r=size*Math.sqrt(f)
      ctx.globalAlpha=opacity*(1-f)
      ctx.beginPath();ctx.ellipse(x,y,r,r*.27,-.04,.19+i,5.95+i);ctx.stroke()
    }
    ctx.globalAlpha=1
  }
  const wakes=[]
  function disturb(time,x,y,press=false){
    if(!press&&wakes.length&&time-wakes.at(-1).born<.115)return
    const flow=y<500?headwater:river
    const hit=flow.project(x,y,press?36:15)
    if(!hit)return
    if(wakes.length>=10)wakes.shift()
    wakes.push({...hit,born:time,press})
    return hit
  }
  function water(time,env){
    const {night,gold,rain}=env
    const light='rgb('+[255-62*night-30*rain,248-24*gold-6*rain-12*night,223-60*gold+30*night+26*rain].map(Math.round).join(',')+')'
    // Broad washes, then break the highlights into grains moving along
    // adjacent streamlines. Friction at the edges slows the outer tracks.
    for(const v of lanes){
      const {flow,near,offset,period,broad,span,strength}=v
      const t=wrap(time/period+offset)
      if(t>.973||t<.02)continue
      const d=near?(.32+.92*t):.47
      const weight=ease(t*5)*ease((.97-t)*7)
      const w=v.w+.014*sin(35*t+time*1.08)+.009*cos(29*t+offset*61)
      const strengthNow=.25+.75*sin(time*v.beat*.28+offset*84)**4
      ctx.globalAlpha=weight*(near?1:.66)*(broad?.064+.048*strength:.18+.45*strength)*strengthNow
      ctx.strokeStyle=v.light?(broad?'#add9de':light):'#0a263e'
      ctx.lineWidth=(broad?7+v.depth*10:.9+v.depth*2.25)*d
      ctx.beginPath()
      const steps=broad?10:5
      for(let i=0;i<=steps;i++){
        const f=i/steps,q=t+span*(f-.5)
        const [x,y]=flow(q,w+sin(q*144+time*1.4)*.008+v.depth*.007*sin(i*5+time))
        if(i)ctx.lineTo(x,y)
        else ctx.moveTo(x,y)
      }
      ctx.stroke()
    }
    // Horizontal broken reflections on the water, most visible at sunset.
    for(const [p,w,a,g,h] of spray){
      const t=.215+wrap(p+time*(.061+g*.031))*.69
      const [x,y]=river(t,.09+.84*w+.025*sin(g*17+time*1.8))
      const sparkle=sin(t*PI*1.14)**2*sin(time*(1.6+2*h)+a*80)**8
      const reflection=gold*max(0,1-Math.abs(x-840)/235)+night*max(0,1-Math.abs(x-966)/226)
      const s=(1.3+h*6+reflection*10)*(.6+t)
      ctx.globalAlpha=clamp(sparkle*(.65+.45*g+reflection*.9))
      dot(light,x,y,s,1.1+.82*a,.09*sin(time*1.2+g*32))
      if(h>.72)dot(light,x-s*.58,y+3.8,s*.45,.81)
    }
    ctx.globalAlpha=1
    while(wakes.length&&time-wakes[0].born>1.55)wakes.shift()
    for(const wave of wakes){
      const {t,w,width,point,press}=wave
      const age=(time-wave.born)/(press?1.55:.97)
      if(age<0||age>=1)continue
      const [x,y]=point(t+age*(point===headwater ? .019 : .034),w)
      const size=clamp(width*.38,9,press?91:48)
      ring(x,y+1.6,size,age,'#194355',press ? .67 : .4)
      ring(x,y-1.2,size,age,'#fff9db',press?1:.83)
    }
    if(rain>.28){
      for(const [p,w,j] of landing){
        const t=.25+p*.62,[x,y]=river(t,.07+w*.86)
        ring(x,y,7+t*19,wrap(j*20+time*(1.15+j*.92)),'#e7faff',(rain-.28)*.76)
      }
    }
  }
  function birds(time,{night,rain}){
    for(let i=0;i<4;i++){
      const f=wrap(time/21.3+.30-i*.051)
      const x=1025+f*461,y=264-76*f+25*sin(f*7+.5*i)+i*10
      const wing=(sin(time*6.9+.9*i)*.66-.34)*6
      const l=i===1?7:11
      ctx.beginPath();ctx.moveTo(x-l,y+wing)
      ctx.quadraticCurveTo(x-4,y-3,x,y+1.6)
      ctx.quadraticCurveTo(x+2,y-4,x+l*.84,y+wing-3)
      ctx.lineWidth=1.8;ctx.strokeStyle='#2a4755';ctx.globalAlpha=.76*sin(f*PI)*(1-night)*(1-rain)
      ctx.stroke()
    }
    ctx.globalAlpha=1
  }
  const boats=[]
  function boat(age,time,w,accent,start=.294){
    const f=age/11.7
    const t=start+f*.624
    if(t>=.918||f<0)return
    const lane=w+.026*sin(22*t)+.019*cos(14*t)
    const [x,y]=river(t,lane), [aheadX,aheadY]=river(t+.012,lane)
    const scale=(.56+1.12*t)*(.84+.16*ease(age/.62))
    const roll=.054*sin(time*4+lane*12)+.22*atan2(aheadY-y,Math.abs(aheadX-x)+13)*Math.tanh((aheadX-x)*.3)
    if(age<1.3)ring(x,y,54,age/1.3,'#fff9db',.8)
    ctx.save()
    const opacity=ease(age/.26)*ease((.918-t)*9.62)
    ctx.globalAlpha=opacity
    for(const sign of [-1,1]){
      const v=[]
      for(let i=0;i<11;i++){
        const p=i/10
        v.push(river(t-min(f,.048)*p,lane+sign*(.041+.105*p)+.014*sin(time*4+i)))
      }
      line('#fffae88a',1.9*scale,v)
    }
    ctx.translate(x,y+1.6*sin(time*3.6+x*.007))
    ctx.rotate(roll);ctx.scale(scale,scale)
    dot('#0a19289c',0,5,35,5)
    for(let i=0;i<5;i++){
      ctx.globalAlpha=opacity*(.24-i*.04)
      dot(accent?'#ff873f':'#ffeec3',sin(i*16+time*5)*4,9+i*3.1,22-i*1.65,1.3)
    }
    ctx.globalAlpha=opacity
    fill('#987560',[[-31,-9],[3,-4],[31,-12],[1,0]])
    fill(accent?'#df995c':'#fff6cf',[[-17,-5],[2,-24],[17,-5],[0,2]],true)
    fill(accent?'#a26444':'#e8bd88',[[2,-24],[17,-5],[4,-2]])
    fill('#fff6e0',[[-32,-11],[18,-1],[-18,4]],true)
    fill(accent?'#b0623a':'#f7d8ae',[[-19,4],[32,-13],[20,4]],true)
    line('#fffbe6',.88,[[-19,3],[32,-13]])
    ctx.restore()
  }
  function paint(elapsed,sky,tilt=0,index=0,air=null){
    actorIndex=index
    const {rain}=sky
    while(boats.length&&elapsed-boats[0].born>15.1)boats.shift()
    const phase=elapsed+3.70,clock=phase+.35*sin(phase*tau/T)
    const t=wrap(clock,T),dir=wrap(clock,2*T)<T?1:-1
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
    ctx.clearRect(0,0,W,H)
    ctx.save()
    if(air)air(ctx,elapsed,sky)
    ctx.restore()
    ctx.lineJoin=ctx.lineCap='round'
    water(elapsed,sky);birds(elapsed,sky)
    boat(wrap(elapsed+4,29.8),elapsed,.42,false)
    for(const item of boats)boat(elapsed-item.born,elapsed,item.w,true,item.start)
    const a=skeleton(t,dir,true),b=skeleton(t,-dir,false)
    drawActor(a,clock);drawActor(b,clock)
    const breeze=tilt+(sin(elapsed*1.7)*.11+.075*cos(elapsed*3))*rain
    const pose=flight(t,dir,a,b,breeze,sky)
    plane(pose)
    if(sky.night>.1){
      // A handful of fireflies follow the throwing hand, then disperse.
      const age=t-liftOff, hand=depart[dir]
      if(age>0&&age<3.6){
        for(let i=0;i<8;i++){
          const f=clamp((age-i*.06)/3)
          const s=sin(f*PI)*sky.night
          const x=hand[0]+dir*(39+8*i)*f+10*sin(f*7+i*17)
          const y=hand[1]-f*(24+i*10)+5*cos(f*7+i*12)
          ctx.globalAlpha=s*.23
          dot('#ffdf8a',x,y,5.8)
          ctx.globalAlpha=s
          dot('#fff6cd',x,y,1.75)
        }
        ctx.globalAlpha=1
      }
    }
    // The sheet comes to rest in one hand and leaves from that same
    // person's hand in the next pass. Positive values denote the west bank.
    return t>=receive?-dir:t<liftOff?dir:0
  }
  function launch(elapsed,w,hit){
    if(boats.length>=4)boats.shift()
    const nearby=hit?.point===river
    boats.push({born:elapsed,w:nearby?hit.w:w,start:nearby?clamp(hit.t,.12,.53):.294})
  }
  return {paint,launch,disturb}
}
