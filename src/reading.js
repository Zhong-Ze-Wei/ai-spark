// A single map drives the river walk, the six reading lists and all original URLs.
function createReadingRoom(api){
  const {data,page,entry,index,ico,plain,to,out,more,back,action,face,shortName,
    section,list,intro,toolsBar,disclosure,indexPage,notify}=api
  const {lessons,paths,citations,exchanges,issue,guides,references,verified}=data
  const labs=createExperiments(api)
  const site='https://www.zz-home.site/ai-spark/'
  const two=n=>String(n).padStart(2,'0')
  const pathsById=new Map(paths.flatMap(p=>p.ids.map(id=>[id,p])))
  const routeOf=id=>entry(id).href
  const heading=id=>id==='R05'?issue.title:entry(id).title
  const titleBreaks=id=>{
    const title=heading(id)
    const cut=title.indexOf('，')+1
    if(!cut||title.length-cut<4)return plain(title)
    return `<span>${plain(title.slice(0,cut))}</span><wbr><span>${plain(title.slice(cut))}</span>`
  }
  const inOrder=(items,key)=>[...items].sort((a,b)=>citations[key(a)].time.localeCompare(citations[key(b)].time))
  const stroke='<span class="water" aria-hidden="true"></span>'
  const boat=`<svg class="skiff" aria-hidden="true" viewBox="0 0 46 30"><path d="M2 14 15 17 23 3 31 17 44 14 35 27H11Z" fill="#f6e1b4" stroke="#816642" stroke-width="1.25" stroke-linejoin="round"/><path d="M23 3v14M15 17h16" stroke="#856542"/></svg>`
  const prettyDate=s=>s.replace(/^2026-/,'').replaceAll('-','.').split(' ')[0]
  const weekDay=s=>s.split('.').map(Number).join(' 月 ')+' 日'
  const joined=s=>s.filter(Boolean).join('')
  const link=(url,label)=>to(url,plain(label),'inklink')
  const anchored=(q,part,title)=>to(q.href+'/'+part,plain(title))
  const field=q=>exchanges[q==='R18'?'R05':q]
  const display=(key,cut='')=>{
    const source=citations[key],checked=verified[key]
    const isRecord=source.origin==='archive'
    const raw=Boolean(checked||isRecord)
    const value=checked?.text||cut||source.excerpt||source.text
    return {...source,time:checked?.time||source.time,value,raw,
      kind:checked?'群聊原文节选':isRecord?(value!==source.text?'逐条档案节选':'逐条档案'):'公开整理版'}
  }
  const scenarios=[...paths,{id:'review',tool:'五行交接单',fields:issue.form,ids:['R05'],intro:'每份稿子只附五行，接手的人可以直接从最需要判断的地方看起。'}]
  index(guides.map(g=>({...g,task:g.pages+' 页 · '+g.type})),'导读','guide')
  for(const g of guides)if(g.product)entry(g.id).search+=' 订阅 会员 下载 安装 教程 '+(g.id==='P03'?'gemini ':'')+g.product.toLowerCase()
  index(scenarios.map(g=>({id:g.id,title:g.tool,lead:g.intro,fields:g.fields,task:'可填写 · 可打印'})),'工具','sheet')
  for(const [id,l] of Object.entries(lessons)){
    const q=entry(id)
    const material=l.quotes.map(z=>display(z.key,z.cut))
    q.reading=l
    q.search+=' '+JSON.stringify([l,field(id),material.map(s=>[s.speaker,s.value]),pathsById.get(id).title]).toLocaleLowerCase()
    if(id==='R05'){
      q.title=issue.title
      q.search+=' 审稿 审查 并行 排队 '+issue.steps.flat().join(' ')+' '+issue.records.map(key=>display(key).value).join(' ').toLocaleLowerCase()
    }
    q.search+=' '+q.title.toLocaleLowerCase()
  }
  for(const [id,profile] of Object.entries(data.profiles)){
    const q=entry(id)
    q.profile=profile
    q.lead=profile.title
    q.search+=' '+[profile.title,...profile.paragraphs].join(' ').toLocaleLowerCase()
  }
  const articleArt={
    D11:'p_beiyu',R18:'s_ruler',R05:'s_wire',R07:'s_toolbox',R16:'s_lunch',T09:'p_shudu',
    D02:'p_linshiyu',R08:'s_eraser',R15:'s_ruler',R04:'s_toolbox',D05:'p_llllxr',R14:'s_puzzle',
    D06:'p_kyrie',T05:'p_j1hee',R09:'s_bookmark',R10:'s_clip',D14:'p_jiayue',D03:'p_ida',
    R01:'s_swatches',R12:'s_pencil',D12:'p_xunfeng',R11:'s_envelope',R06:'s_boat',D10:'s_marble',
    D07:'p_ste',R13:'s_button',R03:'s_pad',R02:'s_alarm',D01:'p_recover',D13:'p_niy',
    R17:'s_question',D04:'p_akiii',D08:'p_yehe',D09:'s_calendar',T17:'p_stars',T21:'p_129'
  }
  const routes=new Map(paths.map(p=>[p.id,p]))
  function course({at=2,compact=false,advance=false}={}){
    const tag=advance?'div':'nav'
    const target=advance?Math.min(at+1,issue.stops.length-1):at
    return `<${tag} ${advance?'role="group" ':''}class="course${compact?' ferry':''}" style="--at:${Math.max(0,at)};--to:${Math.max(0,target)}" aria-label="沿河读五篇">${stroke}${boat}
      ${issue.stops.map((s,i)=>`<a href="#${routeOf(s.id)}"${i===at?' class="here"':''}${advance&&i===at?' aria-current="step"':''}>
        <b><span>${plain(s.label.slice(0,2))}</span><span>${plain(s.label.slice(2))}</span></b>${compact?'':`<span>${plain(s.intro)}</span>`}</a>`).join('')}
    </${tag}>`
  }
  const sail='IntersectionObserver' in window?new IntersectionObserver(rows=>{
    for(const row of rows)if(row.isIntersecting){
      row.target.classList.add('sail')
      sail.unobserve(row.target)
    }
  },{threshold:.85}):null
  function followBoat(){
    sail?.disconnect()
    const ferry=page.querySelector('.next-reading .ferry:not(.sail),.gl-boat:not(.sail)')
    if(!ferry)return
    if(sail)sail.observe(ferry)
    else ferry.classList.add('sail')
  }
  function home(){
    return `<section class="stuck"><div><h2>你现在卡在哪儿？</h2>${more('read','找其他难题')}</div>
      <ul>${issue.shortcuts.map(([id,t])=>`<li>${to(routeOf(id),plain(t)+ico('right'))}</li>`).join('')}</ul></section>
      <section class="way"><h2>也可以从上游读起</h2><p>沿着一件事往下走。从还没想清楚，一直读到交到别人手里。</p>${course()}</section>
      <section class="take"><div><h2>谁说的这句话？</h2><p>从群友常说的一句话，读到他们怎么拿主意，又会在哪儿犯难。</p>
        <div>${more('people','读群友画像') }${more('tools','会员教程 PDF')}</div></div>
        <a class="gather" href="#people" aria-label="读群友画像">${['p_ste','p_linshiyu','p_beiyu','p_ida'].map(face).join('')}</a>
      </section><p class="meta">观澜 · AI Sparks　整理至 2026 年 12 月 26 日　${link('about','怎样核对引语')}</p>`
  }
  function skim(ids,detail=false){
    return `<ol class="read-list">${ids.map((id,i)=>{
      return `<li>${to(routeOf(id),`<span class="list-no">${two(i+1)}</span><div><b>${titleBreaks(id)}</b>
        ${detail?`<span>${plain(lessons[id].answer)}</span>`:''}</div>${ico('right')}`)}</li>`
    }).join('')}</ol>`
  }
  function directory(){
    return `<div class="catalogue">${back('overview','本期封面') }${intro('你现在卡在哪儿？','挑一个眼熟的问题，或跟着纸船读完这五篇。')}
      <label class="query">${ico('search')}<input type="search" id="filter-book" aria-label="找难题" autocomplete="off" placeholder="试试「审稿」「交接」或一位群友的名字" maxlength="80"></label>
      <div class="meta" role="status" id="filter-count">六个主题，36 篇。${link('search','也可以搜全部档案')}</div>
      <section class="journey"><h2>沿河读五篇</h2>${course({at:-1,compact:true})}</section>
      <div class="stations">${paths.map(p=>`<section data-shelf="${p.id}">
        <div class="station-head"><h2>${to('path/'+p.id,plain(p.title))}</h2>${more('path/'+p.id,'按顺序读')}</div>
        ${skim(p.ids)}</section>`).join('')}</div>
      <div class="endlinks">${more('recent','近期讨论') }${more('topics','全部旧专题') }${more('tools','会员教程 PDF')}</div></div>`
  }
  function pathPage(id){
    const p=routes.get(id)
    if(!p)return ''
    return `<article class="column">${back('read','找难题') }${intro(p.title,p.intro)}${skim(p.ids,true)}
      <div class="endlinks">${more('sheet/'+id,p.tool) }${more('read','其他主题')}</div></article>`
  }
  let filterTerm=''
  function filter(input){
    filterTerm=input.value
    const words=input.value.trim().toLocaleLowerCase().split(/\s+/)
    let count=0
    for(const group of page.querySelectorAll('[data-shelf]')){
      const p=routes.get(group.dataset.shelf)
      let n=0
      group.querySelectorAll('li').forEach((li,i)=>{
        const q=entry(p.ids[i])
        li.hidden=!words.every(w=>(q.search+' '+p.label+' '+p.intro).includes(w))
        if(!li.hidden)n++
      })
      group.hidden=!n
      count+=n
    }
    page.querySelector('.stations').hidden=!count
    page.querySelector('.journey').hidden=!!words[0]
    page.querySelector('#filter-count').innerHTML=(count?'找到 '+count+' 篇。':'这里没有匹配的读物。')+link('search','搜全部档案')
  }
  function isContinuation(a,b){
    const first=citations[a],second=citations[b]
    return first.person&&first.person===second.person&&first.time.slice(0,10)===second.time.slice(0,10)
      &&Math.abs(Date.parse(second.time.replace(' ','T'))-Date.parse(first.time.replace(' ','T')))<=5*60000
  }
  function sourceLine(z,{portrait=true,mark='',comment=true,follows=false}={}){
    const {key,cut,why}=z
    const s=display(key,cut),person=entry(s.person)
    const when=prettyDate(s.time),at=s.time.slice(11,16)
    const glyph=portrait&&person?face(s.person):boat
    const who=portrait?(person?link(person.href,person.name):'匿名群友')+' · ':''
    const origin=s.origin==='archive'?out(site+s.route,s.kind+' '+key):s.kind
    const full=s.raw&&s.value!==s.text&&s.origin==='archive'?disclosure('展开这条记录',`<p>${plain(s.text)}</p>`):''
    return `<li class="moment${follows?' follows':''}">${glyph}<time datetime="${s.time.replace(' ','T')}">${weekDay(when)}${mark?' · '+plain(mark):''}</time>
      <figure class="said">${s.raw?`<blockquote>${plain(s.value)}</blockquote>`:`<p class="edited">${plain(s.value)}</p>`}
        <figcaption>${who}${at?at+' · ':''}${origin}</figcaption>
      </figure>${(why||s.context)&&comment?`<p class="annotation">${plain(why||s.context)}</p>`:''}${full}</li>`
  }
  function sequence(rows,cls=''){
    return `<ol class="river ${cls}"><li aria-hidden="true" class="river-art">${stroke}</li>${rows.join('')}</ol>`
  }
  // Only label a pair as a reply when it has been explicitly verified.
  function exchange(id,{notes={},replies=[]}={}){
    const group=field(id)
    if(!group)return ''
    const dates=group.items.reduce((a,v)=>{(a[v.day]??=[]).push(v);return a},{})
    return joined(Object.entries(dates).map(([day,items])=>`<li class="moment">${boat}<time datetime="2026-${day.replace('.','-')}">${weekDay(day)}</time>
      ${replies.includes(day)?'<div class="reply-pair">':''}
      ${joined(items.map(item=>`<figure class="said anonymous">
        <figcaption>群友${plain(item.by)} · ${item.text?'原文节选':'编辑转述'}</figcaption>
        ${item.text?`<blockquote>${plain(item.text)}</blockquote>`:`<p>${plain(item.note)}</p>`}
      </figure>`))}
      ${replies.includes(day)?'</div>':''}
      ${notes[day]?`<p class="annotation">${plain(notes[day])}</p>`:''}
    </li>`))
  }
  function archive(q){
    let detail=''
    if(q.id.startsWith('R')){
      const original=data.recent.items.find(d=>d.id===q.id)
      detail=`<h3>${plain(original.title)}</h3>${original.paragraphs.map(s=>`<p>${plain(s)}</p>`).join('')}`
    }else if(q.id.startsWith('D')){
      detail=`<p>${plain(q.lead)}</p>${[[q.a,q.av],[q.b,q.bv]].map(([title,text])=>`<h3>${plain(title)}</h3><p>${plain(text)}</p>`).join('')}
      <p class="meta">两面都由编辑归纳。归纳的意见不一定对应两位实际发言者。</p>`
    }else{
      detail=`<p>${plain(q.lead)}</p>
      ${q.quotes.map(v=>`<p>${link('voice/'+data.PEOPLE.find(p=>p.name===v.speaker).id,v.speaker)}　${plain(v.time)}<br>${plain(v.excerpt)}${v.context?'<br>'+plain(v.context):''}</p>`).join('')}`
    }
    return disclosure('翻看早期整理',detail+`<p class="meta">上方笔记按话题归纳，群友的个人表述见带日期的选录。</p>`)
  }
  const external=(id,expanded=true)=>{
    const [name,author,url,note]=references[id]
    return `<div class="source-note"><span>${plain(author)}</span>${out(url,name)}${expanded?`<p>${plain(note)}</p>`:''}</div>`
  }
  const side=(id)=>`<aside class="margin-ref" aria-label="相关出处">${external(id)}</aside>`
  function evidence(q){
    const l=lessons[q.id],g=field(q.id)
    const named=inOrder(l.quotes,z=>z.key).map((z,i,rows)=>sourceLine(z,{
      follows:i>0&&isContinuation(rows[i-1].key,z.key)
    }))
    const count=l.quotes.length
    return `<section id="voices-part" tabindex="-1" class="reading-part">
      <h2>${g?'那天，群里怎么说':'话是怎么说的'}</h2>
      ${g?`<p class="editorial">${plain(g.context)}</p>${sequence([exchange(q.id)])}
        <p class="caption">甲乙丙丁只在这一场里指同一个人。引号内是连续节选，其余为转述。</p>
        ${count?disclosure('另有 '+count+' 条相关发言',sequence(named,'subriver')):''}`:
        `<p class="caption">按时间排列。跨日对读由编辑选编，未必互为回复。</p>${sequence(named)}`}
      </section>`
  }
  const verdict=body=>`<div class="verdict"><span>编者判断</span><p>${body}</p></div>`
  const slip=()=>`<div class="slip"><ol>${issue.form.map(field=>`<li>${plain(field)}</li>`).join('')}</ol>
    ${action('clip-five','复制这五行','copy')}</div>`
  function feature(){
    return `<section id="example-part" tabindex="-1" class="reading-part"><h2>先算一笔账</h2>
      ${labs.clock()}
    </section>
    <section id="voices-part" tabindex="-1" class="reading-part">
      <h2>从七月到十二月，卡在哪儿？</h2>
      <p class="caption">引号内是群聊节选。上面的三份稿子是编者举例，下面几次讨论没有共用同一张计时表。</p>
      ${sequence([
        sourceLine({key:'s43',cut:'代码还得审查，之前写代码的时间转换成了审代码的时间',why:'说完这句，临诗予马上又补了一句。'}),
        sourceLine({key:'s44',why:'46 秒之后的说明很重要。这里转述的是团队讨论，没有个人实测数据。'},{follows:true}),
        sourceLine({key:'s45',why:'同一天，另一位群友把问题放回整段交付时间。'}),
        sourceLine({key:'s72',why:'已经有人同时开着四个窗口。'}),
        sourceLine({key:'s71',why:'这是九秒后的下一句。多开能不能省下精力，仍是另一回事。'},{follows:true}),
        sourceLine({key:'s98',why:'切换窗口后，还得记清哪一边做到了哪一步。'}),
        exchange('R05',{replies:['11.19'],notes:{
          '11.19':'甲建议把重复检查交出去，乙提醒还有等人核实的时间。',
          '12.22':'丙随后介绍了怎样调度几个助手，但没解释为什么觉得太快。丁讲的是自己的文件。'
        }})
      ])}
      ${verdict('把丙和丁的经历放在一起，才有了开头那道算术题。当你审一份比它写一份还久，最慢的那一步就移到了你手里。')}
    </section>
    <section class="reading-part" id="counter-part" tabindex="-1">
      <h2>有人把几个助手用成了接力</h2>
      ${sequence([
        sourceLine({key:'s39',cut:'我现在是KIMI PLAN + GLM PLAN +KIMI 复审+GLM执行',why:'同一件事，在几个工具之间先后流转。'}),
        sourceLine({key:'T053',why:'能互相读到进度，接手的人才能从中途开始。'})
      ])}
      ${verdict('一份作品需要不同的眼光，可以接力。三份互不影响的活，如果你看得比它写得快，同时做就更省时间。'+link('topic/T05','看看交接时要留什么'))}
    </section>
    <section class="reading-part" id="method-part" tabindex="-1"><h2>下一次，怎么分这几份活？</h2>
      <ol class="editor-steps">${issue.steps.map(([title,body],i)=>`<li><h3>${plain(title)}</h3><p>${plain(body)}</p>${i===0?side('limit'):i===2?slip():i===3?side('small'):''}</li>`).join('')}</ol>
      <div class="today"><h3>先拿两份不相干的稿子试一次</h3><p>分别记下交稿和审完的时间。如果你的桌上已经堆了第二份，先别发第三份。</p>
        ${more('sheet/review','在线填，或打印')}</div>
      ${labs.choice('R05',lessons.R05)}
      <section class="study"><h2>有人真的掐过表吗？</h2>
        <div class="near"><p>2025 年，研究机构 METR 请 16 位开发者，在熟悉的开源项目里完成 246 个任务。允许使用当时的 AI 工具时，实际平均多花了 19% 的时间。研究结束后，参与者自己估计平均快了 20%。</p>${side('study')}</div>
        <div class="near"><p>2026 年 2 月，研究者公布后续观察，方向偏向提速，同时指出新的估计不够可靠。有人不愿再接不能用 AI 的任务，有人等助手工作时又去做别的事，每个任务花了多久很难算准。</p>${side('update')}</div>
        <p>这两轮比较的都是用与不用 AI，回答不了开一个和开三个的差别。要判断自己的情况，把交给工具的时刻和真正验完的时刻都记下来。</p>
      </section>
      <aside class="unknown"><h3>这件事还缺一段记录</h3><p>交到手里的文件，实际等了多久才有人看？多加一道机器检查，替人省了几分钟，又漏过什么？现有发言里还没有可比的数字。</p></aside>
    </section>`
  }
  function chapterBody(q){
    const id=q.id,l=lessons[id],first=l.refs[0]
    const [heading,opening,explanation]=l.example
    return `<section class="reading-part">
      <p class="body-text">${plain(l.scene)}</p>
      <div class="near">${verdict(plain(l.insight))}${first?side(first):''}</div></section>
      <section class="reading-part case" id="example-part" tabindex="-1">
        <span class="rubric">编者举例</span><h2>${plain(heading)}</h2><p>${plain(opening)}</p><p>${plain(explanation)}</p>
      </section>
      <aside class="unknown" id="counter-part" tabindex="-1"><h3>用之前，留意这一点</h3><p>${plain(l.limit)}</p></aside>
      ${evidence(q)}
      <section class="reading-part" id="method-part" tabindex="-1">
        <h2>换个条件试试</h2>
        ${labs.choice(id,l)}
        <div class="today"><h3>下次可以这样做</h3><p>${plain(l.kit)}</p>
        <div>${action('clip-tip','复制这段','copy',`data-key="${id}"`) }${more('sheet/'+pathsById.get(id).id,'填一张表')}</div></div>
      </section>`
  }
  function conclusion(q){
    const id=q.id,l=lessons[id],series=pathsById.get(id)
    const i=series.ids.indexOf(id)
    const stop=issue.stops.findIndex(s=>s.id===id)
    const nextWalk=stop>=0?issue.stops[stop+1]:null
    const other=series.ids[i+1]
    const group=new Set([...(q.more||[]), ...l.related])
    group.delete(id)
    const readings=guides.filter(g=>g.article===id)
    const extra=id==='R05'?issue.refs:l.refs
    const last=stop===issue.stops.length-1
    const tail=last?null:nextWalk?.id||other
    const second=[other,...group].find(k=>k&&k!==tail&&k!==q.id)
    const follows=(label,k)=>to(routeOf(k),`<span>${plain(label)}</span><b>${titleBreaks(k)} ${ico('right')}</b>`)
    const bank=[...data.banks,...data.sketches].findIndex(b=>b.read===id)
    return `<section class="closing" id="notes-part" tabindex="-1">
      <h2>出处与延伸</h2>
      ${readings.map(g=>more('guide/'+g.id,`${g.title} · 第 ${g.at} 页`)).join('')}
      ${extra.length?disclosure('外部资料 · '+extra.length+' 份',extra.map(k=>external(k)).join('')):''}
      ${archive(q)}
      ${group.size?disclosure('同题讨论',list([...group])):''}
      ${bank<0?'':more('bank/'+(bank+1)+'/1','回到这幅画里')}
      <p class="caption">观澜编辑整理 · 引语仅代表当时的发言。${link('about','整理说明与更正')}</p>
    </section>
    <nav class="next-reading" aria-label="继续阅读">
      ${stop>=0?course({at:stop,compact:true,advance:true}):''}
      ${last?to('tools','<span>群里分享的 PDF</span><b>下载和订阅 AI 会员 '+ico('right')+'</b>'):tail?follows(nextWalk?'沿河下一站 · '+nextWalk.label:'同一主题，下一篇',tail):to('read','<span>这组读完了</span><b>再选一个问题 '+ico('right')+'</b>')}
      ${second?follows('也可以读',second):more('read','其他主题')}
    </nav>`
  }
  function article(q){
    const l=lessons[q.id],p=pathsById.get(q.id)
    const i=p.ids.indexOf(q.id)
    const special=q.id==='R05'
    const stop=issue.stops.findIndex(s=>s.id===q.id)
    const rubric=stop<0?`${link('path/'+p.id,p.label)}<i></i>${two(i+1)} / ${two(p.ids.length)}　${plain(l.concept)}`:
      `${link('read','沿河读五篇')}<i></i>第 ${stop+1} 站，${plain(issue.stops[stop].label)}`
    const jumps=[['example',special?'算一笔账':'看例子'],['voices','看原话'],['counter',special?'另一种做法':'适用条件'],['method',special?'直接看办法':'试一试'],['notes','出处']]
    if(!special)jumps.splice(1,2,jumps[2],jumps[1])
    else jumps.unshift(jumps.splice(3,1)[0])
    return `<article class="reading">
      ${toolsBar(q,'read','找难题')}
      <header class="opening"><div><div class="rubric">${rubric}</div>
        <h1 tabindex="-1">${titleBreaks(q.id)}</h1>
        <p class="lead">${plain(special?'写可以同时写，看却得一份一份看。如果一个人审一份比助手写一份还久，多开的两个窗口，可能只是让第二份稿子更早开始等。':l.answer)}</p></div>
        ${face(articleArt[q.id])}</header>
      <nav class="jump" aria-label="这一篇里">${jumps.map(([slug,t])=>anchored(q,slug,t)).join('')}</nav>
      ${special?feature():chapterBody(q)}
      ${conclusion(q)}</article>`
  }
  const stream='<span class="gl-river" aria-hidden="true"></span>'
  const excerpts=p=>(p.quotes||[]).filter(q=>!p.quotes.some(v=>
    q.time.slice(0,16)===v.time.slice(0,16)&&v.excerpt.length>q.excerpt.length&&v.excerpt.includes(q.excerpt)))
    .sort((a,b)=>a.time.localeCompare(b.time))
  const attribution=s=>`<time datetime="${plain(s.time.replace(' ','T'))}">${plain(s.time.replace(/^2026-/, '').replaceAll('-','.').slice(0,11))}</time>
    ${s.origin==='archive'?out(site+s.route,'逐条档案'):'群聊原文节选'}`
  function evidenceNote(s){
    return `<figure><blockquote>${plain(s.excerpt)}</blockquote><figcaption>${attribution(s)}</figcaption>
      ${s.context?`<p>${plain(s.context)}</p>`:''}</figure>`
  }
  const quoteText=s=>/^“.*”$/s.test(s)?plain(s):'“'+plain(s)+'”'
  function conversation(keys,active){
    return `<ol class="gl-chat" aria-label="当时的讨论节选">${keys.map(k=>{
      const s=citations[k]
      return `<li${k===active?' class="gl-here"':''}><div>${s.person===citations[active].person?`<b>${plain(s.speaker)}</b>`:link('voice/'+s.person,s.speaker)}
        <time datetime="${plain(s.time.replace(' ','T'))}">${plain(s.time.slice(11))}</time>
        ${out(site+s.route,'出处')}</div><blockquote>${plain(s.excerpt)}</blockquote></li>`
    }).join('')}</ol>`
  }
  function perspective(p,next,backRoute){
    const {title,kind,paragraphs,read}=p.profile
    const refs=excerpts(p)
    const cue=p.profile.pull
    const highlight=cue&&citations[cue.key]
    const rest=refs.filter(s=>!highlight||s.time!==highlight.time||s.excerpt!==highlight.excerpt)
    const path='bank/'+(p.g+1)+'/'+(Math.floor(p.i/2)+1)
    const turns=cue&&data.dialogues?.find(group=>group.includes(cue.key))
    const pull=highlight?`<details class="gl-pull"><summary><span>${quoteText(highlight.excerpt)}</span>
      <small>${turns?'看当时的对话':'原话出处'} ${ico('right')}</small></summary><div>${turns?
        `<span>${plain(prettyDate(highlight.time))} · 群聊节选</span>${conversation(turns,cue.key)}`:
        attribution(highlight)+(highlight.context?`<p>${plain(highlight.context)}</p>`:'')}</div></details>`:''
    const body=paragraphs.map((s,i)=>`<p>${plain(s)}</p>${i+1===cue?.after?pull:''}`).join('')
    const note=p.profile.basis==='topics'?(p.kind==='小像'?
      'AI 根据核对过的几场讨论重写，原话已转述，物件是这位群友的代称。':
      'AI 根据核对过的几场讨论重写。文中转述了对话，引语限已公开的部分。'):
      ['quiet','unmatched'].includes(kind)?'':p.kind==='小像'?'用画里的物件代称这位群友，文中转述了当时的对话。':'AI 根据群内发言和上下文撰写。文中叙述是解读，插画为虚构。'
    return `<article class="profile${p.kind==='小像'?' drawing':''}">
      ${toolsBar(p,backRoute,'群友画像')}
      <header class="gl-open">${stream}${face(p.id)}<h1 tabindex="-1">${plain(p.name)}</h1>
        <p>${plain(title)}</p></header>
      <div class="gl-essay">${body}</div>
      <div class="gl-sign">
        ${rest.length?`<details class="gl-sources"><summary>${highlight?'再读':'读读'} ${rest.length} 段原话 ${ico('right')}</summary>${rest.map(evidenceNote).join('')}</details>`:''}
        ${read?to(routeOf(read),`<span>接着读</span><b>${plain(heading(read))}</b>${ico('right')}`,'gl-take'):''}
        ${note?`<p>${note} ${link('about','如何解读与更正')}</p>`:''}
        ${more(path,'回到这幅画里')}
      </div>
      <a class="gl-ferry" href="#${next.href}">${face(p.id)}
        <span>${stream}<span class="gl-boat">${boat}</span></span>${face(next.id)}
        <span class="gl-next"><b>${plain(next.name)} ${ico('right')}</b><span>${plain(next.profile.title)}</span></span>
      </a></article>`
  }
  // PDFs are separate public files. Absolute links keep the offline reader useful.
  const material=g=>site+'materials/'+g.file
  const cleanName=g=>(g.product?g.product+' · '+g.subject+(g.id==='P05'?'（初版）':g.id==='P04'?'（修订版）':''):g.title).replaceAll(' / ',' · ')+'.pdf'
  function pdfActions(g){
    const title=plain(cleanName(g)),url=plain(material(g))
    return `<div class="gl-acts"><a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="打开 PDF · ${title}">打开 PDF</a>
      <a href="${url}" download="${title}" aria-label="下载 ${title}">${ico('download')}下载</a></div>`
  }
  function guide(q){
    const url=q.file?material(q):''
    const pages=q.at.split(/[–、]/)
    const nav=`<div class="file-links">${url?pdfActions(q):''}
      ${q.ref?external(q.ref,false):''}</div>`
    return `<article class="column guide">
      ${q.product?toolsBar(q,'tools','会员教程'):toolsBar(q,'shelf','资料架')}
      <div class="kicker">群内分享 · 2026 年 ${plain(q.date)} · 共 ${q.pages} 页</div>
      ${intro(q.title,q.lead)}
      ${url||q.ref?nav:''}
      ${q.id==='P05'?more('guide/P04','看 10 月 29 日的修订版'):''}
      <h2>翻到第 ${plain(q.at)} 页</h2>
      <p>${plain(q.kit)}</p>
      ${url?`<div class="page-links">${pages.map(i=>out(url+'#page='+i,'第 '+i+' 页')).join('')}</div>
        <p class="caption">若浏览器从封面打开，请输入上面的页码。</p>`:''}
      ${q.ref==='life'?disclosure('查版本和授权说明',external('lifeRepo')+external('license')):''}
      <aside class="unknown"><h3>读这份资料时</h3><p>${plain(q.limit)}</p>
      <p>${url?'这里提供群内分享文件的公开副本。':q.ref?'页码对应群内分享版。链接指向作者或机构的公开页面。':'保留阅读方法和原件页码，群内原件没有在这里公开。'}</p></aside>
      <div class="endlinks">${action('clip-tip','复制练习','copy',`data-key="${q.id}"`) }${action('print','打印导读','download')}</div>
      ${section('读一个例子',list([q.article]))}
      ${more('shelf','找其他资料')}</article>`
  }
  const card=g=>`<div class="guide-line">
    ${to('guide/'+g.id,`<div><small>${plain(g.date)}　·　${g.pages} 页　·　${g.file?'公开 PDF':g.ref?'作者发布页':'方法摘记'}</small>
      <b>${plain(g.title)}</b><p>${plain(g.lead)}</p></div>${ico('right')}`,'gl-entry')}
    ${g.file?pdfActions(g):''}</div>`
  let guideQuery='',guideType='全部',onlyPdf=false
  function library(){
    const types=['全部',...new Set(guides.map(g=>g.type))]
    return `<div class="catalogue library">${back('tools','会员教程') }${intro('资料架','群里分享过的 13 份 PDF。每份都标了可以从哪一页读起。')}
      <label class="query">${ico('search')}<input type="search" id="filter-guides" maxlength="80" aria-label="搜资料" autocomplete="off" placeholder="搜资料、用途或月份"></label>
      <div class="library-filters"><nav class="album" aria-label="资料用途">${types.map(t=>action('filter-type',t,'',`aria-pressed="${t===guideType}" data-type="${t}"`)).join('')}</nav>
        <label class="pdf-only"><input type="checkbox" id="pdf-only"${onlyPdf?' checked':''}>只看可打开的 PDF</label></div>
      <p class="caption" id="file-count" role="status">${guides.length} 份导读，其中 ${guides.filter(g=>g.file).length} 份可直接读 PDF。</p>
      <section class="guide-list" aria-label="资料列表">${guides.map(card).join('')}</section>
      <div class="endlinks">${more('tools','会员教程 PDF') }${more('archive','术语与早期档案')}</div></div>`
  }
  function filterGuides(){
    guideQuery=page.querySelector('#filter-guides').value
    onlyPdf=page.querySelector('#pdf-only').checked
    const text=guideQuery.toLocaleLowerCase().trim().split(/\s+/)
    guideType=page.querySelector('[data-type][aria-pressed="true"]').dataset.type
    let n=0,files=0
    page.querySelectorAll('.guide-line').forEach((node,i)=>{
      const g=guides[i]
      const months=(g.date.match(/\d\d\.\d\d/g)||[]).map(d=>parseInt(d,10)+'月')
      const search=[g.product,g.subject,g.product?'会员 订阅 下载 安装':'',g.id==='P03'?'Gemini':'',g.title,g.lead,g.date,...months,g.kit,g.limit,g.type,'pdf',g.file?'公开 原件 可下载':g.ref?'作者发布页':'方法摘记',g.ref?references[g.ref][1]:''].join(' ').toLocaleLowerCase()
      node.hidden=(onlyPdf&&!g.file)||(guideType!=='全部'&&g.type!==guideType)||!text.every(w=>w==='公开'?!!g.file:search.includes(w))
      if(!node.hidden){n++;if(g.file)files++}
    })
    page.querySelector('#file-count').textContent=n?n+' 份导读'+(files?'，其中 '+files+' 份可直接读 PDF。':'。'):'没有合适的资料。试试清空搜索或放宽筛选。'
  }
  function tools(){
    const heading=g=>`<h2>${to('guide/'+g.id,plain(g.product))}</h2>`
    const details=g=>`<p class="gl-task">${plain(g.subject)}</p><p>${plain(g.label)} · ${g.pages} 页</p>`
    const feature=id=>{
      const g=entry(id)
      return `<li data-guide="${id}">
        <a class="gl-cover" href="${material(g)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><span></span></a>
        <div>${heading(g)}${details(g)}${pdfActions(g)}</div></li>`
    }
    const extra=id=>{
      const g=entry(id)
      return `<li data-guide="${id}"><div>${heading(g)}${details(g)}</div>${pdfActions(g)}</li>`
    }
    return `<div class="gl-manuals">${back('overview','本期封面')}
      <header class="gl-head"><h1 tabindex="-1">会员教程</h1>${more('shelf','全部资料')}</header>
      <ul class="gl-shelf" aria-label="安装与订阅">${['P01','P04','P03'].map(feature).join('')}</ul>
      <h2 class="gl-more">Claude 补充资料与旧版</h2>
      <ul class="gl-older">${['P02','P05'].map(extra).join('')}</ul>
      <p class="caption">群里分享的五份 PDF。公开副本隐去了部分个人信息和推广入口。套餐、价格和可用地区请以订阅页为准。</p>
      <div class="endlinks">${more('shelf','浏览全部 13 份资料') }${more('skills','群友的开源工具')}</div></div>`
  }
  // Keep drafts only while this document is open. Never put them in storage,
  // URLs, analytics, saved items or the shared offline edition.
  const drafts=new Map()
  function sheet(q){
    const p=scenarios.find(s=>s.id===q.id)
    const values=drafts.get(p.id)||[]
    return `<article class="column worksheet" data-form="${p.id}">${toolsBar(q,'read','找难题')}
      <div class="kicker">观澜 · 随文练习</div>${intro(p.tool,p.intro)}
      <p class="caption">只在当前标签页临时保留，刷新后清空。请勿填写密码、个人身份信息或内部资料。</p>
      <label class="show-example"><input type="checkbox" id="show-example">对照示例填写 · 亲子活动改期</label>
      <ol>${p.fields.map((name,i)=>`<li><label for="worksheet-${i}"><span>${plain(name)}</span></label><p class="sample-answer" id="hint-${i}" hidden>例　${plain(data.examples[p.id][i])}</p><textarea id="worksheet-${i}" autocomplete="off" rows="2" maxlength="1500" data-row="${i}" placeholder="在这里写，或留空打印">${plain(values[i]||'')}</textarea>
        <p class="on-paper">${plain(values[i]||'')}</p></li>`).join('')}</ol>
      <div class="sheet-actions">${action('clip-form','复制整张','copy') }${action('markdown','下载文字','download') }${action('print','打印或存 PDF')}</div>
      <div class="sheet-extra">
      <div class="endlinks">${more(routeOf(p.ids[0]),'读这张表的用法') }${more('practice','其他实践办法')}</div></div>
      <p class="on-paper">观澜 · AI Sparks　${site}#sheet/${q.id}</p></article>`
  }
  function formText(){
    const id=page.querySelector('[data-form]').dataset.form
    const q=entry(id),values=drafts.get(id)||[]
    return '# '+q.title+'\n\n'+q.fields.map((line,i)=>`${i+1}. ${line}\n${values[i]?.trim()||'________________________'}`).join('\n\n')+'\n\n'+site+'#'+q.href+'\n'
  }
  function file(href,filename){
    const a=document.createElement('a')
    a.download=filename;a.href=href;document.body.append(a);a.click();a.remove()
  }
  async function clip(text){
    try{await navigator.clipboard.writeText(text);notify('已复制，可以粘贴使用')}
    catch{window.prompt('复制这段文字',text)}
  }
  labs.connect(page,lessons)
  page.addEventListener('input',e=>{
    const field=e.target
    if(field.id==='filter-book')filter(field)
    if(field.id==='filter-guides'||field.id==='pdf-only')filterGuides()
    if(field.id==='show-example'){
      for(const hint of page.querySelectorAll('.sample-answer')){
        hint.hidden=!field.checked
        const input=hint.nextElementSibling
        if(field.checked)input.setAttribute('aria-describedby',hint.id)
        else input.removeAttribute('aria-describedby')
      }
    }
    if(field.matches('textarea[data-row]')){
      const form=field.closest('[data-form]').dataset.form
      const values=drafts.get(form)||[]
      values[Number(field.dataset.row)]=field.value
      drafts.set(form,values)
      field.closest('li').querySelector('.on-paper').textContent=field.value
    }
  })
  page.addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]')
    if(!b)return
    const {act,key}=b.dataset
    switch(act){
      case 'clip-five':clip('交稿时，请逐行回答这五个问题。\n'+issue.form.map((v,i)=>`${i+1}. ${v}`).join('\n'));break
      case 'clip-tip': clip((lessons[key]||entry(key)).kit);break
      case 'clip-form': clip(formText());break
      case 'markdown': {
        const url=URL.createObjectURL(new Blob([formText()],{type:'text/markdown;charset=utf-8'}))
        file(url,'观澜-'+page.querySelector('h1').textContent+'.md')
        setTimeout(()=>URL.revokeObjectURL(url),5000)
        break
      }
      case 'print':window.print();break
      case 'filter-type':
        for(const node of page.querySelectorAll('[data-type]'))node.setAttribute('aria-pressed',String(node===b))
        filterGuides()
        break
    }
  })
  function exportLines(q){
    if(q.reading){
      const l=q.reading,g=field(q.id)
      const items=q.id==='R05'?issue.records.map(key=>({key})):l.quotes
      const sources=inOrder(items,z=>z.key).map(z=>display(z.key,z.cut)).map(s=>s.time+' · '+s.speaker+' · '+s.kind+'\n> '+s.value+(s.context?'\n\n'+s.context:'')+(s.origin==='archive'?'\n\n'+site+s.route:''))
      const exchanges=g?g.items.map(v=>v.day+' 群友'+v.by+' · '+(v.text?'“'+v.text+'”':'转述 · '+v.note)):[]
      const extra=(q.id==='R05'?issue.refs:l.refs).map(k=>references[k][0]+' '+references[k][2])
      return [l.answer,l.scene,l.insight,'### 编者举例 · '+l.example[0],...l.example.slice(1),l.limit,'### 可以试试',l.kit,
        '### 群内依据',g?.context,...sources,...exchanges,...extra]
    }
    if(q.kind==='工具')return [q.lead,...q.fields]
    if(q.kind==='导读')return [q.lead,'第 '+q.at+' 页',q.kit,q.limit,q.file?site+'materials/'+q.file:q.ref?references[q.ref][2]:'']
    if(q.profile)return [q.profile.title,...q.profile.paragraphs,...excerpts(q).map(v=>
      v.time+' · '+(v.origin==='archive'?'逐条档案':'群聊原文节选')+'\n> '+v.excerpt+(v.context?'\n\n'+v.context:'')+(v.origin==='archive'?'\n\n'+site+v.route:''))]
    return null
  }
  return {home,article,library,directory,tools,guide,sheet,exportLines,pathPage,perspective,followBoat,
    apply:()=>{
      labs.init(page)
      const search=page.querySelector('#filter-book')
      if(filterTerm&&search){search.value=filterTerm;filter(search)}
      const guides=page.querySelector('#filter-guides')
      if(guides&&(guideQuery||onlyPdf||guideType!=='全部')){guides.value=guideQuery;filterGuides()}
    },lessonFor:id=>pathsById.get(id)}
}
