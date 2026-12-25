// A static, local reader. No requests, trackers or outside state.
;(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  const data=JSON.parse($('edition').textContent)
  const {TOPICS,PEOPLE,DEBATES,PRACTICES,DOMAINS,TIMELINE,GLOSSARY,OPEN_QUESTIONS,
    SHARED_RESOURCES,MODELS_RADAR,banks,notes,recent,rhythm,stories}=data
  const cover=$('cover'),page=$('page'),root=document.documentElement
  const plain=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const two=n=>String(n).padStart(2,'0')
  const ico=name=>`<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`
  const to=(route,label,cls='')=>`<a class="${cls}" href="#${plain(route)}">${label}</a>`
  const out=(url,label)=>`<a href="${plain(url)}" rel="noreferrer" class="external">${plain(label)} ${ico('out')}</a>`
  const more=(route,label)=>to(route,plain(label)+' '+ico('right'),'more')
  const action=(name,label,icon,attr='',cls='')=>`<button type="button" class="${cls}" data-act="${name}" ${attr}>${icon?ico(icon):''}${plain(label)}</button>`
  const back=(route,label)=>to(route,ico('left')+' '+plain(label),'back')
  const voices=banks.flatMap((bank,g)=>bank.voices.map((v,i)=>({...v,g,i})))
  const publicNames=new Map(PEOPLE.map(p=>[p.name,p.id]))
  const portraits=new Map(voices.map(v=>[v.id,v]))
  const entries=new Map()
  function index(list,kind,slug){
    for(const item of list){
      const id=item.id
      const row={...item,...notes[id],kind,href:slug+'/'+id}
      if(slug==='voice'){
        Object.assign(row,portraits.get(id),{title:row.name,lead:portraits.get(id).line})
        row.selected=row.quotes.find(q=>q.text.includes(row.line))
      }
      const original=DEBATES.find(d=>d.id===id)
      row.search=JSON.stringify([row,item,original]).toLocaleLowerCase()
      entries.set(id,row)
    }
  }
  index(recent.items,'近况','recent')
  index(stories,'讨论','story')
  index(TOPICS,'专题','topic')
  index(PEOPLE,'群友','voice')
  index(PRACTICES,'实践','method')
  const entry=id=>entries.get(id)
  const face=id=>{
    const {g,i}=portraits.get(id)
    return `<span class="face" aria-hidden="true" style="--art:var(--face-${g});--pos:${i%2?'100%':'0%'} ${i>1?'100%':'0%'}"></span>`
  }
  const shortDate=s=>plain(s).replace(/^2026-/,'').replaceAll('-','.')
  const shortName=p=>p.id==='p_longnick'?'你想不想知道…':plain(p.name)
  let toastTimer
  function notify(text){
    clearTimeout(toastTimer)
    $('toast').textContent=text
    toastTimer=setTimeout(()=>{$('toast').textContent=''},2700)
  }
  function readSaved(){
    try{
      const list=JSON.parse(localStorage.getItem('aispark_saved_v2'))
      if(Array.isArray(list))return new Set(list.filter(id=>typeof id==='string'))
    }catch{}
    return new Set()
  }
  let saved=readSaved()
  const savedEntries=()=>Array.from(saved).map(entry).filter(Boolean).reverse()
  function showSaved(){
    const n=savedEntries().length
    $('count').textContent=n?' '+n:''
    for(const button of document.querySelectorAll('[data-act="save"]')){
      const on=saved.has(button.dataset.id)
      button.setAttribute('aria-pressed',String(on))
      button.innerHTML=ico(on?'check':'save')+(on?'已收藏':'收藏')
    }
  }
  function save(id){
    if(!entries.has(id))return
    if(saved.has(id))saved.delete(id)
    else saved.add(id)
    try{
      localStorage.setItem('aispark_saved_v2',JSON.stringify([...saved]))
      notify(saved.has(id)?'已收藏到这个浏览器':'已移出收藏')
    }catch{notify('浏览器未开启存储，这次更改只在本页有效')}
    showSaved()
    if(route==='saved')renderSaved()
  }
  const menu=$('menu'),menuBtn=$('menu-toggle')
  function drawMenu(){
    const links=[['overview','回到两岸'],['recent','近期手记',recent.items.length],['debates','讨论',stories.length],['people','群友',PEOPLE.length],['topics','专题',TOPICS.length],['practice','实践',PRACTICES.length],['skills','群友的工具'],['timeline','讨论编年'],['questions','未完的问题'],['shelf','资料架'],['saved','我的收藏',savedEntries().length],['about','关于观澜']]
    const dark=root.classList.contains('dark')
    menu.innerHTML=`<div class="menu-links">${links.filter(([key])=>key!=='recent'||recent.items.length).map(([key,label,n])=>to(key,label+(n?`<small>${n}</small>`:''))).join('')}</div>
      <div class="menu-end">${out('https://www.zz-home.site/','ZZ Home')}${action('theme',dark?'浅色模式':'深色模式',dark?'sun':'moon')}</div>`
  }
  function toggleMenu(open,focus=false){
    if(open)drawMenu()
    menu.hidden=!open
    menuBtn.setAttribute('aria-expanded',String(open))
    menuBtn.innerHTML=ico(open?'close':'menu')+(open?'关闭':'目录')
    if(focus)menuBtn.focus()
  }
  menuBtn.addEventListener('click',()=>toggleMenu(menu.hidden))
  document.addEventListener('pointerdown',e=>{
    if(!menu.hidden&&!menu.contains(e.target)&&!menuBtn.contains(e.target))toggleMenu(false)
  })
  document.addEventListener('focusin',e=>{
    if(!menu.hidden&&!menu.contains(e.target)&&!menuBtn.contains(e.target))toggleMenu(false)
  })
  function theme(){
    const dark=root.classList.toggle('dark')
    try{localStorage.setItem('aispark_theme_v2',dark?'dark':'light')}catch{}
    document.querySelector('meta[name="theme-color"]').content=dark?'#152028':'#f9f4ec'
    drawMenu();menu.querySelector('[data-act="theme"]').focus()
  }

  // A question stays on screen until the visitor changes it. Two voices on
  // each bank can trade places without changing the question or weather.
  let chapter=0,pair=0,letterIndex=0,route='',scene
  const animation=matchMedia('(prefers-reduced-motion: no-preference)')
  function reveal(el){
    if(animation.matches&&el.animate)el.animate([{opacity:.32,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:370,easing:'cubic-bezier(.19,.81,.28,1)'})
  }
  function setTitle(text){
    const first=text.indexOf('，')+1
    const a=text.slice(0,first),b=text.slice(first,-1)
    return `<span>${plain(a)}</span><span>${plain(b)}<em>？</em></span>`
  }
  function closeLetter(focus){
    $('letter').hidden=true
    $('launch').setAttribute('aria-expanded','false')
    if(focus)$('launch').focus({preventScroll:true})
  }
  function letter(){
    const index=(chapter*4+2*(1-pair)+letterIndex++)%voices.length
    const p=entry(voices[index].id),letter=$('letter')
    letter.hidden=false
    if(animation.matches&&letter.animate)letter.animate([
      {opacity:0,transform:'translateY(-8px) rotate(-1.6deg)'},
      {opacity:1,transform:'translateY(0) rotate(0)'}
    ],{duration:420,easing:'cubic-bezier(.18,.69,.31,1)'})
    $('launch').setAttribute('aria-expanded','true')
    letter.innerHTML=action('close-letter','','close','aria-label="收起纸条"','round')+
      to(p.href,`“${plain(p.line)}”<span class="by">${face(p.id)}${shortName(p)} <time>${shortDate(p.selected.time.slice(0,10))}</time>${ico('right')}</span>`)
  }
  function showBank(id,actor,idx){
    const p=entry(banks[chapter].voices[idx].id)
    const a=$(id)
    a.href='#'+p.href
    a.title=p.name+' · '+p.tag
    a.classList.toggle('is-long',['p_longnick','p_xunfeng','p_iceamericano','p_yourset','p_tianzhi','p_jiayue','p_recover'].includes(p.id))
    a.setAttribute('aria-label',p.name+'，'+p.line+' 读原话')
    a.innerHTML=face(p.id)+`<span class="who"><b><span>${shortName(p)}</span>${ico('right')}</b><span class="say">“${plain(p.line)}”</span></span>`
    $(actor).href=a.getAttribute('href')
    $(actor).title='读'+p.name+'的原话'
  }
  function paintChapter(changed=false){
    const g=banks[chapter]
    const headline=$('issue')
    if(headline.textContent!==g.title||!scene){
      headline.innerHTML=setTitle(g.title)
      $('hook').textContent=g.deck
      const b=g.title.split('，')[1]||''
      const measure=s=>Array.from(s).reduce((n,c)=>n+(c.charCodeAt(0)>255?1:.5),0)
      headline.style.setProperty('--compact',String(Math.min(1,8.23/measure(b),8.23/measure(g.title.split('，')[0]+'，'))))
      headline.style.setProperty('--wide',String(Math.min(1,15.5/measure(g.title))))
      if(changed)reveal(headline)
    }
    showBank('west','actor-w',pair*2);showBank('east','actor-e',pair*2+1)
    scene?.dress(chapter*4+pair*2)
    $('number').textContent=two(chapter+1)+' / '+two(banks.length)
    $('readnow').href='#'+entry(g.read).href
    $('readnow').innerHTML=(g.read.startsWith('D')?'读这场讨论':'读这个专题')+ico('right')
    if(changed){reveal($('west'));reveal($('east'))}
    closeLetter(false);letterIndex=0
  }
  function changeChapter(step){
    if(step){chapter=(chapter+step+banks.length)%banks.length;pair=0}
    else pair=1-pair
    paintChapter(true)
    if(route.startsWith('bank/')){
      route='bank/'+(chapter+1)+'/'+(pair+1)
      history.replaceState(null,'','#'+route)
    }
  }
  $('prev').addEventListener('click',()=>changeChapter(-1))
  $('next').addEventListener('click',()=>changeChapter(1))
  $('voices').addEventListener('click',()=>changeChapter(0))

  const attribution='不同日期的发言按话题并列。人物由 AI 根据讨论内容绘制，画的是话题联想，不代表本人相貌。'
  const section=(title,body,link='',cls='')=>`<section class="section ${cls}"><div class="section-head"><h2>${plain(title)}</h2>${link}</div>${body}</section>`
  const intro=(title,text='',tail='')=>`<header class="head"><h1 tabindex="-1">${plain(title)}</h1>${text?`<p>${plain(text)}</p>`:''}${tail}</header>`
  const disclosure=(title,html)=>`<details class="fold"><summary>${plain(title)}</summary><div>${html}</div></details>`
  function row(id){
    const q=entry(id)
    if(!q)return ''
    const second=q.kind==='讨论'?`<span class="sides"><span>${plain(q.a)}</span><span>${plain(q.b)}</span></span>`:
      q.kind==='近况'?`<span class="sub">${plain(q.lead)}</span>`:
      q.kind==='群友'?`<span class="sub">“${plain(q.line)}”</span>`:''
    const label=q.category||q.task||q.date||q.tag||''
    return to(q.href,`<span class="row-main"><span class="num">${plain(label)}</span><strong>${plain(q.title)}</strong></span>${second}${ico('right')}`,'row'+(second?' has-aside':''))
  }
  const list=items=>`<div class="list">${items.map(item=>row(typeof item==='string'?item:item.id)).join('')}</div>`
  function tile(id){
    const p=entry(id)
    return to(p.href,`${face(id)}<strong>${plain(p.name)} ${ico('right')}</strong><span class="sub">${plain(p.tag)}</span>`,'tile')
  }
  const groupLine=ids=>`<div class="portraits">${ids.map(tile).join('')}</div>`
  function citing(q,withName=true){
    const id=publicNames.get(q.speaker)
    const who=withName&&id?to('voice/'+id,face(id)+`<strong>${plain(q.speaker)}</strong> ${ico('right')}`,'citation'):''
    return `<figure class="source"><figcaption>${who}<time datetime="${plain(q.time).replace(' ','T')}">${plain(q.time.replaceAll('-','.'))}</time></figcaption><blockquote>${plain(q.text)}</blockquote></figure>`
  }
  function toolsBar(q,route,label){
    return `<div class="tools">${back(route,label)}<div>${action('save','收藏','save',`data-id="${q.id}"`)}${action('copy','复制链接','copy')}</div></div>`
  }
  function nextTo(items,key,kind){
    const i=items.findIndex(r=>r.id===key)
    const next=entry(items[(i+1)%items.length].id)
    return to(next.href,`<span>下一${kind}</span><strong>${plain(next.title)}</strong>${ico('right')}`,'following')
  }
  const openQuestion=ask=>`<aside class="question"><div>留给你</div><p>${plain(ask)}</p></aside>`
  const editionDate=()=>recent.through.replaceAll('-','.')
  function below(){
    const current=recent.items.length?section('最近聊到',list(recent.items.slice(0,3)),more('recent','全部手记')):''
    $('below').innerHTML=`${current}${section('换个问题',list(stories.slice(1,4)),more('debates','全部讨论'))}
      <section class="invitation">
        <div><h2>AI 时代最好的学习方式，<br>就是跟人聊<em>。</em></h2>
        <p>带一个真实问题来，也欢迎带一次失败来。</p>${more('about','关于观澜')}</div>
        <a class="gather" href="#people" aria-label="认识画里的群友">${voices.slice(20,24).map(v=>face(v.id)).join('')}</a>
      </section>
      <p class="meta">${attribution}</p>`
  }
  function indexPage(title,subtitle,body){
    return `<div class="index-page">${back('overview','两岸')}${intro(title,subtitle)}${body}</div>`
  }
  const debatesPage=()=>indexPage('大家怎么想？','一件事，两种考虑。挑一个你也拿不准的问题。',list(stories))
  function peoplePage(){
    return indexPage('两岸的人','从一句话，认识一位群友。'+attribution,banks.map((b,i)=>
      section(b.title,groupLine(b.voices.map(v=>v.id)),more('bank/'+(i+1)+'/1','去河边'),'people-chapter')).join(''))
  }
  function topicsPage(){
    return indexPage('按话题读','点开一个问题，先读导语，再听当时的人怎么说。',
      DOMAINS.map(domain=>section(domain.id,list(TOPICS.filter(t=>t.category===domain.id)))).join(''))
  }
  const practicesPage=()=>indexPage('拿一件小事试试','这些办法来自群友的工作现场。先从能撤回、能检查的那一步试起。',list(PRACTICES))
  function recentPage(){
    if(!recent.items.length)return indexPage('早期讨论','本期收录至 '+editionDate()+'。',list(stories))
    return indexPage('最近聊到','记录整理至 '+editionDate()+'。这些手记按讨论重述，保留疑问，不给群友代写结论。',list(recent.items))
  }
  function reed(){
    return `<svg aria-hidden="true" class="reed" viewBox="0 0 80 320" preserveAspectRatio="none" fill="none">
      <path d="M14 1Q83 66 42 115C-1 167 70 165 57 216Q49 246 19 260T47 319Q-11 278 13 258C56 229 73 205 37 179Q1 151 35 113Q78 63 14 1" fill="currentColor" opacity=".54"/>
      <path stroke="currentColor" opacity=".47" stroke-width="1.4" d="M19 7Q90 67 40 122T39 175Q89 208 26 257T43 312 M42 27Q73 77 51 102 M9 281Q13 294 27 302 M25 123q-22 26 5 53"/>
      <path stroke="var(--paper)" d="M14 1Q80 64 37 118T41 178Q80 214 22 257T47 319" stroke-width="1.3" stroke-dasharray="9 19 21 57"/></svg>`
  }
  function storyPage(q){
    const old=DEBATES.find(d=>d.id===q.id)
    const chapter=banks.find(b=>b.read===q.id)
    return `<article class="story">
      ${toolsBar(q,'debates','全部讨论')}
      <div class="kicker">两种想法 <i></i> 2026 · ${plain(q.date)}</div>
      ${intro(q.title,q.lead)}
      <div class="valley">
        <section><h2>${plain(q.a)}</h2><p>${plain(q.av)}</p></section>
        ${reed()}
        <section><h2>${plain(q.b)}</h2><p>${plain(q.bv)}</p></section>
      </div>
      ${openQuestion(q.ask)}
      <p class="meta">两边都是整理者的转述，原话见下方专题。${chapter?'同题发言可能来自不同日期。':''}</p>
      ${chapter?section('也聊过这件事',groupLine(chapter.voices.map(v=>v.id)),more('bank/'+(banks.indexOf(chapter)+1)+'/1','去河边')):''}
      ${section('在原话里读',list(q.more))}
      ${disclosure('旧版讨论摘要',`<h3>${plain(old.title)}</h3><p>${plain(old.focus)}</p>${[old.sideA,old.sideB].map(side=>`<p><b>${plain(side.label)}</b> · ${plain(side.speaker)}</p><p>${plain(side.point)}</p>`).join('')}<p class="meta">旧版的分类和概括仅代表当时的编辑判断。</p>`)}
      ${nextTo(stories,q.id,'场讨论')}
    </article>`
  }

  function voicePage(p){
    const g=banks[p.g],others=g.voices.map(v=>v.id).filter(k=>k!==p.id)
    const related=TOPICS.filter(t=>p.relatedTopics.includes(t.id)||t.quotes.some(q=>q.speaker===p.name))
    return `<article class="profile">
      ${toolsBar(p,'people','所有群友')}
      <div class="portrait">
        ${face(p.id)}
        <div>
          <div class="kicker">${plain(p.tag)} <i></i> ${shortDate(p.selected.time.slice(0,10))}</div>
          <h1 tabindex="-1">${plain(p.name)}</h1>
          <p class="spoken">“${plain(p.line)}”</p>
          <p>${plain(p.note)}</p>
          ${more('bank/'+(p.g+1)+'/'+(Math.floor(p.i/2)+1),'在河边看这句话')}
        </div>
      </div>
      <p class="meta">画像取意于话题，由 AI 绘制，不代表本人相貌。导读为编辑整理。</p>
      <div class="column">
        ${section('当时的原话',p.quotes.map(q=>citing(q,false)).join(''))}
        ${related.length?section('相关话题',list(related)):''}
        ${section(g.title,groupLine(others),'','companions')}
      </div>
      ${nextTo(voices,p.id,'位群友')}
    </article>`
  }
  function topicPage(q){
    const old=TOPICS.find(t=>t.id===q.id)
    const related=stories.filter(s=>s.more.includes(q.id))
    return `<article class="column">
      ${toolsBar(q,'topics','全部专题')}
      <div class="kicker">${plain(q.category)} <i></i> ${plain(q.dateRange)}</div>
      ${intro(q.title,q.lead)}
      <p class="meta">以下原话按话题选编，不同日期的发言不一定互为回复。</p>
      <div class="sources">${q.quotes.map(quote=>citing(quote)).join('')}</div>
      ${openQuestion(q.ask)}
      ${disclosure('读旧版专题',`<h3>${plain(old.title)}</h3><p>${plain(old.summary)}</p><p>${plain(old.contextNote)}</p><p>${plain(old.consensus)}</p><p>${plain(old.nextQuestion)}</p><p class="meta">这段文字保留了旧版的编辑判断，不能代表每位发言者的立场。</p>`)}
      ${related.length?section('同题讨论',list(related)):''}
      ${nextTo(TOPICS,q.id,'篇专题')}
    </article>`
  }
  function methodPage(q){
    const old=PRACTICES.find(p=>p.id===q.id)
    const steps=q.id==='PR11'?['整理项目说明、当前进度和还没解决的问题','删除私人信息和不允许外传的资料','用获准的替代工具尝试一件可检查的小任务','把过程中缺的条件补回交接说明']:q.steps.split(' → ')
    return `<article class="column">
      ${toolsBar(q,'practice','全部实践')}
      <div class="kicker">工作现场 <i></i> ${plain(q.task)}</div>
      ${intro(q.title,q.lead)}
      <ol class="steps">${steps.map(s=>`<li>${plain(s.replace(/。$/,''))}</li>`).join('')}</ol>
      ${q.link?out(q.link,'查看项目'):''}
      ${q.id==='PR11'?'<p class="meta">旧版的网络设置经验不再作为推荐步骤。这里整理的是群里另外聊过的工具接力办法。</p>':disclosure('旧版实践摘要',`<h3>${plain(old.title)}</h3><p>${plain(old.summary)}</p>`)}
      ${nextTo(PRACTICES,q.id,'个办法')}
    </article>`
  }
  function recentArticle(q){
    return `<article class="column note">
      ${toolsBar(q,'recent','近期手记')}
      <div class="kicker">观澜手记 <i></i> ${plain(q.date)}</div>
      ${intro(q.title,q.lead)}
      <div class="prose">${q.paragraphs.map(text=>`<p>${plain(text)}</p>`).join('')}</div>
      <p class="meta">据群聊匿名整理。这里保留讨论的来回，未逐字引用。</p>
      ${openQuestion(q.ask)}
      ${q.more.length?section('接着读',list(q.more)):''}
      ${nextTo(recent.items,q.id,'篇手记')}
    </article>`
  }
  const repo='https://github.com/Zhong-Ze-Wei/'
  function about(){
    return `<article class="column about">
      ${back('overview','两岸')}
      <div class="kicker">观澜 <i></i> AI Sparks</div>
      ${intro('AI 时代最好的学习方式，就是跟人聊。')}
      <div class="prose">
        <p>修一个 bug，要不要每行代码都看？换个 AI，昨天做了一半的活怎么接？带着手头的事来，总有人也在这里卡过。</p>
        <p>有时，比一套完整的办法更有用的，是有人接了一句，自己试过，没成。于是大家把两次尝试摊开，找找从哪一步开始不同。</p>
        <p>2026 年 7 月 12 日，AI Sparks 开始聊天。9 月 17 日，大家选了「观澜」这个中文名，取自《孟子》的“观水有术，必观其澜”。从眼前的一朵浪花，看看水往哪儿流。</p>
        <p>带一个真实问题来，也欢迎带一次失败来。</p>
      </div>
      ${action('poster','看最初的主题画','out','','more')}
      ${section('这里怎样整理',`<div class="prose">
        <p>${recent.items.length?'近期手记整理至 '+editionDate()+'，只保留问题、做法和分歧。':''}专题和人物摘自截至 2026 年 11 月 16 日的公开版。每段原话都留了日期，方便看清这句话是什么时候说的。</p>
        <p>${attribution} 今天的判断也可能和当时不同。画面上的引语截自旧版公开原话，可以点进人物页核对上下文。</p>
        <p>不公开整份聊天记录或私人备注。浏览、搜索和收藏都在你的设备上完成，收藏只保存在当前浏览器。</p>
        <p>如果一段话需要更正或撤下，请私下联系群主，附上页面链接和所在段落。一般勘误也可通过 ${out(repo+'ai-spark/issues','项目反馈')} 提交，请勿在公开页面留下隐私。</p>
      </div>`)}
      ${section('再多了解一点',`<div class="resources">${out('community/','群公告') }${out('join/','了解如何加入') }${more('timeline','讨论编年') }${more('skills','从讨论到工具') }${out(repo+'ai-spark','网站源代码') }${out(repo.slice(0,-1),'发起人 · 数读')}</div>`)}
    </article>`
  }
  function skills(){
    return indexPage('群友做的工具','两个从群里常见的问题长出来的项目。',`<div class="twins">
      <section><h2>aptum</h2><p>写一篇说明，先分清哪些话是自己想说，哪些是读者想知道。它会帮你想清读者是谁、最缺哪一句，再动笔。</p>${out(repo+'aptum','去看 aptum')}${more('topic/T07','读讨论')}</section>
      <section><h2>temper · 淬炼</h2><p>同一种错，改到第三次，就值得写下来。把做过的事、踩过的坑和验证过的改法，留下来给下一次用。</p>${out(repo+'temper','去看 temper')}${more('topic/T09','读讨论')}</section></div>
      ${section('从这里开始',list(['PR01','PR02','PR05','PR10']))}`)
  }
  function shelf(){
    const base='https://www.zz-home.site/ai-spark/materials/'
    const resource=arr=>`<div class="resources">${arr.map(([text,url])=>out(url,text)).join('')}</div>`
    const glossary=GLOSSARY.map(g=>disclosure(g.term,`<p>${plain(g.def)}</p>`)).join('')
    return indexPage('资料架','在群里传过的读物、用过的工具，还有早期的观澜。',`
      ${section('补充阅读',resource([['Claude 指南 · PDF',base+'claude-guide.pdf'],['ChatGPT Pro 指南 · PDF',base+'chatgpt-pro-guide.pdf'],['Gemini Ultra 指南 · PDF',base+'gemini-ultra-guide.pdf'],['关于蒸馏的声明 · PDF','materials/distillation-statement.pdf'],['当「会做事」不再稀缺 · PDF','materials/when-doing-is-no-longer-scarce.pdf']]))}
      ${section('手边的工具',resource(SHARED_RESOURCES.slice(0,8).map(r=>[r.title,r.url])),more('skills','群友的作品'))}
      ${section('碰到陌生的词',glossary)}
      ${section('早期档案',resource([['早期完整档案','archive/'],['七章长文','archive.html'],['38 个话题','topics/'],['26 位群友','people/'],['177 段原话','sources/'],['早期实践','practice/'],['早期收藏','saved/'],['档案搜索','search/']]))}
      ${section('也可以逛逛',resource([['Finance','https://www.zz-home.site/finance/'],['Podcast','https://www.zz-home.site/podcast/'],['ZZ Home','https://www.zz-home.site/']]))}
    `)
  }

  function charts(){
    const bars=(key,label)=>`<div class="bars">${rhythm[key].map((value,i)=>`<div><span>${label(i)}</span><span><i style="width:${value/Math.max(...rhythm[key])*100}%"></i></span><b>${value.toLocaleString('en')}</b></div>`).join('')}</div>`
    const week=i=>{const d=new Date(Date.UTC(2026,6,6+i*7));return two(d.getUTCMonth()+1)+'.'+two(d.getUTCDate())}
    return `<p class="meta">2026.07.12 至 11.16 的旧版统计，共 19,500 条。7 月和 11 月只计入收录的日期。</p>
      ${bars('month',i=>(i+7)+' 月')}
      ${disclosure('每周的消息数',bars('week',week)+'<p class="meta">按周一起算。首周只收录 7 月 12 日，末周只收录 11 月 16 日。</p>')}
      ${disclosure('一天里什么时候最热闹？','<p class="meta">旧版小时表合计 19,229 条，比周表和月表少 271 条，差额没有分摊。</p>'+bars('hour',i=>two(i)+':00'))}
      ${disclosure('大家聊到过哪些工具？',`<table><caption>旧版关键词提及次数</caption><thead><tr><th>关键词</th><th>7−9 月</th><th>10−11 月</th></tr></thead><tbody>${rhythm.mentions.map(([name,a,b])=>`<tr><th scope="row">${plain(name)}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`)}
      ${disclosure('当时的工具使用感受','<p class="meta">以下为 11 月旧稿，反映的是当时的一些使用体验。</p>'+MODELS_RADAR.map(m=>`<h3>${plain(m.name)}</h3><p>${plain(m.pros)}</p><p>${plain(m.cons)}</p>`).join(''))}`
  }
  function timeline(){
    const logs=TIMELINE.map(item=>`<li><time>${shortDate(item.date)}</time>${disclosure(item.title,`<p>${plain(item.desc)}</p>`)}</li>`).join('')
    return `<div class="column">${back('overview','两岸')}${intro('讨论编年','翻开早期的笔记，看看哪些疑问今天还在。')}
      ${recent.items.length?section('后来又聊了什么',list(recent.items.slice(0,3)),more('recent','全部手记')):''}
      ${section('从建群到十一月',`<p class="meta">2026 年 · 沿用当时的标题和记录</p><ol class="logs">${logs}</ol>`)}
      ${section('那 128 天',charts())}</div>`
  }
  function questions(){
    return indexPage('还想接着聊','这些问题留在了当时的笔记里。',`<ol class="prompts">${OPEN_QUESTIONS.map(item=>`<li><small>${plain(item.tag)}</small><p>${plain(item.q)}</p></li>`).join('')}</ol>`)
  }
  function findPage(){
    return `<div class="column">${back('overview','两岸')}${intro('想找哪一句？')}
      <label class="query">${ico('search')}<input autocomplete="off" id="query" maxlength="96" type="search" aria-label="搜索观澜" placeholder="搜问题、工具、昵称或原话"></label>
      <p class="meta" id="matches" aria-live="polite"></p><div id="found"></div></div>`
  }
  const extra=[
    ...GLOSSARY.map(t=>['shelf',t.term,t.def,'词语']),
    ...TIMELINE.map(t=>['timeline',t.title,t.desc,'编年']),
    ...OPEN_QUESTIONS.map(t=>['questions',t.q,t.tag,'问题']),
    ...SHARED_RESOURCES.map(t=>['shelf',t.title,t.desc,'资源']),
    ['shelf','Claude、GPT、Gemini 阅读指南','Claude ChatGPT Pro Gemini Ultra PDF','资料'],
    ['skills','aptum 与 temper','适其人 适其事 适其言 淬炼','工具']
  ]
  let query=''
  function search(){
    const words=query.toLocaleLowerCase().trim().split(/\s+/)
    if(!words[0]){
      $('matches').textContent='也可以从这几篇开始'
      $('found').innerHTML=list([recent.items[0]?.id,'D02','T01','PR07'].filter(Boolean))+out('search/','搜索早期档案')
      return
    }
    const accepts=text=>words.every(w=>text.includes(w))
    const hits=[...entries.values()].filter(q=>accepts(q.search)).sort((a,b)=>Number(accepts(b.title.toLocaleLowerCase()))-Number(accepts(a.title.toLocaleLowerCase())))
    const rest=extra.filter(e=>accepts(e.slice(1).join(' ').toLocaleLowerCase()))
    const num=hits.length+rest.length
    $('matches').textContent=num?'找到 '+num+' 项':'没有找到。换个短一点的词试试？'
    const match=(route,title,sub,kind)=>to(route,`<span><small>${plain(kind)}</small><strong>${plain(title)}</strong><span class="sub">${plain(sub)}</span></span>${ico('right')}`,'result')
    const render=hits.map(q=>{
      const part=q.quotes?.find(v=>accepts(v.text.toLocaleLowerCase()))?.text||q.lead
      return match(q.href,q.title,part,q.kind)
    })
    $('found').innerHTML=render.join('')+rest.map(v=>match(...v)).join('')+out('search/?q='+encodeURIComponent(query),'在早期档案里找')
  }
  const savePage=()=>`<div class="column">${back('overview','两岸')}${intro('我的收藏','保存在当前浏览器里，换设备前可以先导出。')}<div id="saved-list"></div></div>`
  function renderSaved(){
    const items=savedEntries()
    $('saved-list').innerHTML=items.length?`<div class="export">${action('download','导出 Markdown','download')}</div>`+
      items.map(q=>`<div class="saved-item">${row(q.id)}${action('remove','','close',`data-id="${q.id}" aria-label="移除${plain(q.title)}"`,'round')}</div>`).join(''):
      `<p class="empty">还没有收藏。打开一篇讨论或人物页，点一下「收藏」，下次就能在这里找到。</p>${more('debates','从讨论开始')}`
  }
  function download(){
    const body=savedEntries().map(q=>{
      const excerpt=q.kind==='讨论'?[q.a+'。'+q.av,q.b+'。'+q.bv]:q.kind==='群友'?[q.selected.time,q.note]:q.paragraphs||[]
      return ['## '+q.title,'https://www.zz-home.site/ai-spark/#'+q.href,q.lead,...excerpt,q.ask].filter(Boolean).join('\n\n')
    })
    const url=URL.createObjectURL(new Blob(['# 观澜 · 我的收藏\n\n'+body.join('\n\n')+'\n'],{type:'text/markdown;charset=utf-8'}))
    const a=document.createElement('a')
    a.href=url;a.download='观澜-我的收藏.md'
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  async function copy(){
    const url=location.protocol==='file:'?'https://www.zz-home.site/ai-spark/'+location.hash:location.href
    try{await navigator.clipboard.writeText(url);notify('链接已复制')}
    catch{window.prompt('复制这个页面的链接',url)}
  }

  const routes={
    debates:debatesPage,topics:topicsPage,people:peoplePage,practice:practicesPage,
    recent:recentPage,search:findPage,saved:savePage,shelf,skills,questions,timeline,about
  }
  const articles={voice:voicePage,story:storyPage,topic:topicPage,method:methodPage,recent:recentArticle}
  function currentKey(){
    try{return decodeURIComponent(location.hash.slice(1))||'overview'}catch{return 'overview'}
  }
  const positions=new Map()
  try{history.scrollRestoration='manual'}catch{}
  function navigate(first=false){
    let key=currentKey()
    if(key==='main'){$('main').focus();return}
    if(/^(topic\/t|person\/p|source\/s)\d+$/.test(key)){
      const [kind,id]=key.split('/')
      const path={topic:'topics/',person:'people/',source:'sources/'}[kind]
      location.replace(new URL(path+id+'/'+(location.protocol==='file:'?'index.html':''),location.href).href)
      return
    }
    if(key==='read')key='topics'
    const [kind,id,side]=key.split('/')
    if(!first&&key!==route)positions.set(route,scrollY)
    const previous=route
    route=key
    const poster=$('poster')
    if(poster.open)poster.close()
    if(!menu.hidden)toggleMenu(false)
    closeLetter(false)
    const atHome=key==='overview'||/^bank\/[1-7]\/[12]$/.test(key)
    cover.hidden=!atHome
    page.hidden=atHome
    for(const link of document.querySelectorAll('.tabs a')){
      if(link.hash.slice(1)===key)link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
    }
    if(atHome){
      page.replaceChildren()
      if(kind==='bank'){
        chapter=Number(id)-1;pair=Number(side)-1
      }
      paintChapter(!first&&previous!==key)
      document.title='观澜 · AI Sparks'
    }else{
      const q=entry(id)
      const valid=q&&q.href===key&&Object.hasOwn(articles,kind)
      page.innerHTML=valid?articles[kind](q):
        Object.hasOwn(routes,key)?routes[key]():indexPage('这一页没找到','可以回到河边，也可以搜一搜原来的题目。',more('search','搜索观澜'))
      document.title=page.querySelector('h1').textContent+' · 观澜'
      if(key==='saved')renderSaved()
      if(key==='search'){
        const input=$('query')
        input.value=query;search()
        input.addEventListener('input',()=>{query=input.value;search()})
      }
    }
    showSaved();scene?.refresh()
    const focus=key==='search'?$('query'):atHome?$('issue'):page.querySelector('h1')
    if(!first||key==='search')focus?.focus({preventScroll:true})
    const restore=positions.has(key)&&!id&&key!=='overview'
    window.scrollTo(0,restore?positions.get(key):0)
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(a){
      if(!menu.hidden)toggleMenu(false)
      if(a.hash&&a.getAttribute('href')===location.hash&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
        e.preventDefault()
        positions.delete(route)
        navigate()
      }
      return
    }
    const el=e.target.closest('[data-act]')
    if(!el)return
    switch(el.dataset.act){
      case 'top':window.scrollTo({top:0,behavior:animation.matches?'smooth':'instant'});$('main').focus({preventScroll:true});break
      case 'theme':theme();break
      case 'close-letter':closeLetter(true);break
      case 'save':case 'remove':save(el.dataset.id);break
      case 'copy':copy();break
      case 'download':download();break
      case 'poster':$('poster').querySelector('img').src=data.poster;$('poster').showModal();break
      case 'close':$('poster').close();break
    }
  })
  $('poster').addEventListener('click',e=>{if(e.target===$('poster'))$('poster').close()})
  document.addEventListener('keydown',e=>{
    if($('poster').open||e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
    if(e.key==='Escape'){
      if(!menu.hidden)toggleMenu(false,true)
      else if(!$('letter').hidden)closeLetter(true)
      else if(route==='search'&&!$('query').value)location.hash='overview'
      return
    }
    if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return
    if(e.key==='/'){e.preventDefault();location.hash='search';return}
    if(!cover.hidden&&menu.hidden&&scrollY<cover.querySelector('.hero').offsetHeight*.67){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();changeChapter(e.key==='ArrowLeft'?-1:1)
      }
    }
  })
  window.addEventListener('hashchange',()=>navigate())
  window.addEventListener('storage',e=>{
    if(e.key==='aispark_saved_v2'||e.key===null){
      saved=readSaved();showSaved()
      if(route==='saved')renderSaved()
    }
  })
  if(recent.items.length){
    document.querySelector('.tabs').insertAdjacentHTML('afterbegin',to('recent','手记','current-notes'))
  }
  if(root.classList.contains('dark'))document.querySelector('meta[name="theme-color"]').content='#152028'
  below()
  navigate(true)
  scene=animateCrossing(letter)
  scene?.dress(chapter*4+pair*2)
})()
