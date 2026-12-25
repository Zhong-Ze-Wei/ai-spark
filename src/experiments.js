// All inputs belong to the current reading session. No answers are sent or stored.
function createExperiments({plain,action,ico}){
  const range=(label,key,value,max,unit,min=1,step=1)=>`
    <label class="scale"><span>${label}</span><strong data-value="${key}">${value} ${unit}</strong>
      <input aria-label="${label}" data-unit="${unit}" type="range" name="${key}" min="${min}" max="${max}" value="${value}" step="${step}">
    </label>`
  const switcher=options=>`<div class="alternatives">${options.map((text,i)=>
    action('pick',text,'',`data-option="${i}" aria-pressed="false"`)).join('')}</div><div class="reply" role="status"></div>`
  const wrap=(id,prompt,body)=>`<div class="exercise" data-lab="${id}"><h3>${plain(prompt)}</h3>${body}</div>`
  const labs={
    clock:()=>wrap('clock','同时写三份，能早多久看完？',`
      <p>假设三份稿子互不依赖。第一份交来就能审，每次只看一份。拖动下面两个数试试。</p>
      <div class="sliders">${range('AI 写一份','writing',10,30,'分钟') }${range('你看一份','review',15,30,'分钟')}</div>
      <figure class="schedule"></figure>
      <p class="prediction" role="status"></p>
      <div class="presets">${action('preset','快点看 · 每份 5 分钟','','data-reading="5"') }${action('preset','恢复示例','','data-reading="15"')}</div>
      <p class="lab-caption">编者算例。假设随到随审、审完即交，无切换和返工。若必须等三份都写好才开审，结果会变。</p>`),
    time:()=>wrap('time','把自己的工作日放进去',`
      <p>把原先的时间拆成三段，按先后相接来算。假设第一段加快到原来的四倍。</p>
      <div class="sliders">${range('初稿','draft',2,12,'小时') }${range('等回复','wait',5,24,'小时',0) }${range('修改和确认','finish',1,10,'小时',0)}</div>
      <figure class="schedule"></figure><p class="prediction" role="status"></p>
      <p class="lab-caption">编者算例。每条依次是初稿、等待、修改与确认。</p>`),
    value:()=>wrap('value','每月做几份，结果会倒过来？',`
      <p>照上面的假设，两种工具都能交齐。月费固定，复核每一份都要花时间。</p>
      <div class="sliders">${range('每月合格件数','volume',20,60,'份') }${range('每小时按多少算','hour',60,300,'元',0,5)}</div>
      <figure class="schedule"></figure><p class="prediction" role="status"></p>
      <p class="lab-caption">每份成本 = 月费 ÷ 件数 + 每小时的折算金额 × 每份修改分钟 ÷ 60。数字只为讲算法。</p>`),
    proof:()=>wrap('proof','两条“报名成功”，名单里有几个人？',`
      <p>你是小周，名额充足。一边只管页面显示成功，另一边先查名单。试着连续报名两次。</p>
      <div class="alternatives">${action('register','报名一次','right') }${action('reset-proof','清空名单')}</div>
      <div class="registration" role="status"></div>
      <p class="lab-caption">这是纸上演练，名单只存在本页，刷新就消失。</p>`),
    relay:()=>wrap('relay','哪条便笺能让人独立接手？',`
      <p>下一个助手要交一份月报。你先递给它一张便笺，看看它能否判断要等什么。</p>
      ${switcher(['“总表做了八成”','“十月两行缺日期，别补零”'])}`),
    craft:()=>wrap('craft','换一位收信人',`
      <p>周六场地检修。活动改到周日下午两点，无法参加的家长请在周四前回复。选择收件人，看第一句怎样换。</p>
      ${switcher(['给家长','给排班同事','给值班门卫'])}`),
    learn:()=>wrap('learn','先预测，再翻开答案',`
      <p>新例子。班级表有 30 行，名单只有 29 个名字。把消失的那个人换到第一行，消失的仍是他。你会先查什么？</p>
      <label class="thought">写下你的猜测，也可以先在心里想想。<textarea rows="2" maxlength="320" placeholder="比如，另一个人也用了这个名字……"></textarea></label>
      <p class="lab-caption">不上传、不保存。离开本页前可复制自己的笔记。</p>
      <details class="fold"><summary>看一种解法</summary><div><p>先确认这一行跟别的行有什么相同或不同。比如系统按姓名合并了两个同名的人。保留表格的其他条件，临时给其中一位添一个不同的代号，再数一次。</p><p>也可能只是这一行缺少必填项。若改名后依旧少一人，就去查缺失的字段。能让两种解释得出不同结果的检查，才有助于选择。</p>
      <p><b>换个条件</b>　如果谁排在最后一行，谁就消失呢？再添一行无关的样本，看消失的位置会不会跟着移动。</p></div></details>`)
  }
  const variants={
    relay:[
      ['还缺什么？','“八成”没有标出边界。对方得重新翻表，才能知道哪一月能交、剩余两成要等谁。'],
      ['接下来怎么做？','先核实两行日期，未确认前不填零。再补上已确认月份、原表位置和联系人，接手的人才可以独立复查。']
    ],
    craft:[
      ['周六不用跑一趟了。','场地要检修，活动改在周日下午两点。来不了的话，请在周四前回复，我们好调整人数。'],
      ['周日下午两点，谁能来帮忙？','周六场地检修，活动顺延到周日。等周四收齐家长回复，再确认要留几个人手。'],
      ['周六如有家长来，请提醒他们活动改到了周日下午两点。','周六场地要检修。如果家长问起回复期限，请告诉他们周四前回复。']
    ]
  }
  const axis=(name,items,total,unit='分钟')=>{
    const bar=items.filter(a=>a[1]).map(([label,value,c])=>`<span class="segment ${c}" style="width:${100*value/total}%" title="${label} · ${value} ${unit}"></span>`).join('')
    const reading=items.map(([label,value])=>label+value+unit).join('，')
    return `<div class="strip"><span>${name}</span><div class="track" role="img" aria-label="${reading}">${bar}</div><strong>${items.reduce((n,it)=>n+it[1],0)} ${unit}</strong></div>`
  }
  function timeline(write,review,parallel,total){
    let cursor=0
    const segment=(i,start,duration)=>`<i style="left:${100*start/total}%;width:${100*duration/total}%" title="第 ${i+1} 份 · 第 ${start} 至 ${start+duration} 分钟">${duration/total>.075?i+1:''}</i>`
    let writers='',readers=''
    for(let i=0;i<3;i++){
      const start=parallel?0:i*write
      const read=Math.max(start+write,cursor)
      writers+=parallel?'':segment(i,start,write)
      readers+=segment(i,read,review)
      cursor=read+review
    }
    const label=parallel?'三个同时写':'一个接着写'
    const lanes=parallel?`<i style="width:${100*write/total}%">${write/total>.12?'×3':''}</i>`:writers
    return `<div class="duet"><p><b>${label}</b><strong>第 ${cursor} 分钟看完</strong></p>
      <div class="strip"><span>AI 写</span><div class="track" aria-hidden="true">${lanes}</div></div>
      <div class="strip"><span>你看</span><div class="track human" aria-hidden="true">${readers}</div></div></div>`
  }
  function update(el){
    const values={}
    for(const input of el.querySelectorAll('input[type="range"]')){
      values[input.name]=+input.value
      el.querySelector(`[data-value="${input.name}"]`).textContent=input.value+' '+input.dataset.unit
      input.setAttribute('aria-valuetext', input.value+' '+input.dataset.unit)
    }
    const plot=el.querySelector('.schedule'),answer=el.querySelector('.prediction')
    if(el.dataset.lab==='clock'){
      const {writing:w,review:r}=values
      const one=w+r+2*Math.max(w,r), many=w+3*r
      plot.innerHTML=timeline(w,r,false,one)+timeline(w,r,true,one)
      answer.textContent=one===many?
        '都是 '+one+' 分钟。第一份一到，你就一直在审。多开两个助手，只让后两份更早开始等。':
        '同时写能早 '+(one-many)+' 分钟看完。原来你看完一份，还要等 '+(w-r)+' 分钟才拿到下一份。这样的等待有两次。'
    }else if(el.dataset.lab==='time'){
      const {draft:d,wait:w,finish:f}=values
      const before=d+w+f
      const show=n=>[['初稿',n,'blue'],['等待',w,'grey'],['修改和确认',f,'vermillion']]
      plot.innerHTML=axis('原来',show(d),before,'小时')+axis('提速后',show(d/4),before,'小时')
      answer.textContent=`交付提前了 ${d*.75} 小时。即使初稿一瞬间写完，后面仍要用 ${w+f} 小时。`
    }else if(el.dataset.lab==='value'){
      const {volume:n,hour:v}=values
      const a=60/n+v/5,b=160/n+v/12,max=Math.max(a,b)
      const cost=(name,fee,work)=>{
        const feeWidth=100*fee/n/max,workWidth=100*work/max
        return `<div class="strip"><span>${name}</span><div class="track" role="img" aria-label="摊入月费 ${(fee/n).toFixed(2)} 元，复核 ${work.toFixed(2)} 元"><span class="segment blue" style="width:${feeWidth}%"></span><span class="segment vermillion" style="width:${workWidth}%"></span></div><strong>${(fee/n+work).toFixed(2)} 元</strong></div>`
      }
      plot.innerHTML=cost('甲',60,v/5)+cost('乙',160,v/12)+'<figcaption>每份分摊的月费在前，复核成本在后。</figcaption>'
      answer.textContent=Math.abs(a-b)<.005?'两种方案的平均成本相同。':'每份选'+(a<b?'甲':'乙')+'少花 '+Math.abs(a-b).toFixed(2)+' 元。'+(v===0?'现在只比较月费。':'月费摊到的份数越多，每次复核要花多久就越重要。')
    }else if(el.dataset.lab==='proof'){
      const n=Number(el.dataset.attempts||0)
      const count=n+' 次操作'
      el.querySelector('.registration').innerHTML=`<div><strong>旧版 · ${n} 条记录</strong><span>${n?'报名成功':'尚未提交'}</span></div>
        <div><strong>新版 · ${n?1:0} 条记录</strong><span>${n>1?'你已经报名了':n?'报名成功':'尚未提交'}</span></div>
        <p>${n>1?count+'，同一个人。旧版每次都说成功，却多了 '+(n-1)+' 条。新版只留下了一条。':n?'第一次，两边都通过。再按一次试试。':'先按一下“报名一次”。'}</p>`
    }
  }
  function choice(id,lesson){
    if(typeof lesson.choice==='string')return labs[lesson.choice]()
    const [prompt,a,,b]=lesson.choice
    return wrap(id,prompt,switcher([a,b]))
  }
  function select(el,btn,lessons){
    const key=el.dataset.lab
    const i=Number(btn.dataset.option)
    const exchange=variants[key]
    const [title,message]=exchange?exchange[i]:['',lessons[key].choice[2+i*2]]
    el.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)))
    el.querySelector('.reply').innerHTML=(title?' <strong>'+plain(title)+'</strong> ':'')+plain(message)
  }
  function connect(page,lessons){
    page.addEventListener('input',e=>{
      if(e.target.matches('.exercise input[type="range"]'))update(e.target.closest('.exercise'))
    })
    page.addEventListener('click',e=>{
      const el=e.target.closest('[data-lab]'),btn=e.target.closest('button')
      if(!el||!btn)return
      switch(btn.dataset.act){
        case 'pick': select(el,btn,lessons);break
        case 'preset':
          if(btn.dataset.reading==='15')el.querySelector('input[name="writing"]').value=10
          el.querySelector('input[name="review"]').value=btn.dataset.reading
          update(el);break
        case 'register':case 'reset-proof':
          el.dataset.attempts=btn.dataset.act==='register'?Number(el.dataset.attempts||0)+1:0
          update(el);break
      }
    })
  }
  return {choice,clock:labs.clock,connect,init:page=>page.querySelectorAll('[data-lab]').forEach(update)}
}
