// A static, local reader. No requests, trackers or outside state.
;(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  // The document streams the rest of the pictures after this script.
  document.addEventListener('DOMContentLoaded',()=>{
    const album=$('portrait-plates')
    if(album){document.head.append(album.content);album.remove()}
  },{once:true})
  const data=JSON.parse($('edition').textContent)
  const {TOPICS,PEOPLE,PRACTICES,DOMAINS,TIMELINE,GLOSSARY,OPEN_QUESTIONS,
    SHARED_RESOURCES,banks:spoken,sketches,notes,recent,rhythm,stories}=data
  const cover=$('cover'),page=$('page'),root=document.documentElement
  const plain=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const two=n=>String(n).padStart(2,'0')
  const ico=name=>`<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`
  const to=(route,label,cls='')=>`<a class="${cls}" href="#${plain(route)}">${label}</a>`
  const out=(url,label)=>`<a href="${plain(url)}" rel="noreferrer" class="external">${plain(label)} ${ico('out')}</a>`
  const more=(route,label)=>to(route,plain(label)+' '+ico('right'),'more')
  const action=(name,label,icon,attr='',cls='')=>`<button type="button" class="${cls}" data-act="${name}" ${attr}>${icon?ico(icon):''}${plain(label)}</button>`
  const back=(route,label)=>to(route,ico('left')+' '+plain(label),'back')
  const banks=[...spoken,...sketches]
  const voices=banks.flatMap((bank,g)=>bank.voices.map((v,i)=>({...v,g,i})))
  const cameos=voices.slice(PEOPLE.length).map(v=>({...v,title:v.name,lead:data.profiles[v.id].title}))
  const publicNames=new Map(PEOPLE.map(p=>[p.name,p.id]))
  const portraits=new Map(voices.map(v=>[v.id,v]))
  const entries=new Map()
  function index(list,kind,slug){
    for(const item of list){
      const id=item.id
      const row={...item,...notes[id],kind,href:slug+'/'+id}
      if(slug==='voice'){
        Object.assign(row,portraits.get(id),{title:row.name,lead:portraits.get(id).line})
        row.selected=row.quotes.find(q=>q.excerpt===row.line)
      }
      row.search=JSON.stringify([row,item]).toLocaleLowerCase()
      entries.set(id,row)
    }
  }
  index(recent.items,'近况','recent')
  index(stories,'讨论','story')
  index(TOPICS,'专题','topic')
  index(PEOPLE,'群友','voice')
  index(cameos,'小像','sketch')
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
    const links=[['overview','本期封面'],['read','找难题',Object.keys(data.lessons).length],['tools','会员教程',data.guides.filter(g=>g.product).length],['recent','近期手记',recent.items.length],['debates','讨论',stories.length],['archive','术语与档案'],['people','群友',voices.length],['topics','专题',TOPICS.length],['practice','实践',PRACTICES.length],['skills','群友的工具'],['timeline','讨论编年'],['questions','未完的问题'],['shelf','资料架'],['saved','我的收藏',savedEntries().length],['about','关于观澜']]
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
  // Quoted speech and editorial headlines are distinct on every surface.
  function onTheRiver(p){
    if(!p.line)return {text:plain(p.profile.title),
      source:['unmatched','quiet'].includes(p.profile.kind)?'河边小像':'AI 解读'}
    const date=p.selected.time.slice(0,10)
    return {text:`“${plain(p.line)}”`,
      source:`<time datetime="${date}">${shortDate(date)}</time>${data.captions[p.key]?' · '+plain(data.captions[p.key]):''}`}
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
    const {text:caption,source}=onTheRiver(p)
    letter.innerHTML=action('close-letter','','close','aria-label="收起纸条"','round')+
      to(p.href,`${caption}<span class="by">${face(p.id)}${shortName(p)} ${source}${ico('right')}</span>`)
  }
  function showBank(id,actor,idx){
    const p=entry(banks[chapter].voices[idx].id)
    const a=$(id)
    a.href='#'+p.href
    a.title=p.name+' · '+p.profile.title
    a.classList.toggle('is-long',['p_longnick','p_xunfeng','p_iceamericano','p_yourset','p_tianzhi','p_jiayue','p_recover'].includes(p.id))
    const {text,source}=onTheRiver(p)
    a.innerHTML=face(p.id)+`<span class="who"><b><span>${shortName(p)}</span>${ico('right')}</b><span class="say">${text}</span><span class="source-date">${source}</span></span>`
    $(actor).href=a.getAttribute('href')
    $(actor).title='群友画像 · '+p.name
  }
  function paintChapter(changed=false){
    const main=route==='overview'
    cover.classList.toggle('featured',main)
    const g=main?{title:data.issue.title,deck:data.issue.answer,read:'R05'}:banks[chapter]
    const headline=$('issue')
    if(headline.textContent!==g.title||!scene){
      headline.innerHTML=setTitle(g.title)
      $('hook').textContent=g.deck
      const measure=s=>Array.from(s).reduce((n,c)=>n+(c.charCodeAt(0)>255?1:.52),0)
      const [a,b]=g.title.split('，')
      headline.style.setProperty('--compact',String(Math.min(1,8.18/measure(b||''),8.18/measure(a+'，'))))
      headline.style.setProperty('--wide',String(Math.min(1,15.35/measure(g.title))))
      if(changed)reveal(headline)
    }
    if(main){
      const left=data.citations.s43
      const right=data.exchanges.R05.items.find(x=>x.by==='丁')
      for(const [id,actor,href,day,quote,who] of [
        ['west','actor-w','voice/'+left.person,'07.31',left.text.slice(left.text.indexOf('之前写代码')),'临诗予 · 转述团队讨论'],
        ['east','actor-e','recent/R05/voices',right.day,right.text,'匿名群友 · 核对文件']
      ]){
        const a=$(id)
        a.classList.remove('is-long')
        a.href=$(actor).href='#'+href
        a.title=$(actor).title=who
        a.innerHTML=`<span class="who"><time datetime="2026-${day.replace('.','-')}">${day==='07.31'?'七月三十一日':'十二月二十二日'}</time>
          <span class="say">“${plain(quote)}”</span><span class="under">${plain(who)} ${ico('right')}</span></span>`
      }
    }else{
      showBank('west','actor-w',pair*2);showBank('east','actor-e',pair*2+1)
    }
    scene?.dress(chapter*4+pair*2)
    $('number').textContent=main?'本期':two(chapter+1)+' / '+two(banks.length)
    $('number').setAttribute('aria-label',$('number').textContent+' · 回到本期封面')
    $('readnow').href='#'+entry(g.read).href
    $('readnow').innerHTML=(main?'读这一篇，算一算':'读这一篇')+ico('right')
    $('quick-link').href='#'+entry(g.read).href+(main?'/voices':'/method')
    $('quick-link').textContent=main?'看群聊原话':'直接看办法'
    $('voices').innerHTML=ico(main?'plane':'swap')+(main?'看群友':'换两位')
    if(changed){reveal($('west'));reveal($('east'))}
    closeLetter(false);letterIndex=0
  }
  function changeChapter(step){
    if(route==='overview'&&!step){location.hash='people';return}
    if(route==='overview'){chapter=step>0?0:banks.length-1;pair=0}
    else if(step){chapter=(chapter+step+banks.length)%banks.length;pair=0}
    else pair=1-pair
    if(route==='overview'||route.startsWith('bank/')){
      route='bank/'+(chapter+1)+'/'+(pair+1)
      try{history.replaceState(null,'','#'+route)}catch{}
    }
    paintChapter(true)
  }
  $('prev').addEventListener('click',()=>changeChapter(-1))
  $('next').addEventListener('click',()=>changeChapter(1))
  $('voices').addEventListener('click',()=>changeChapter(0))

  const attribution='匿名画像以画里的物件代称。插画中的样貌均为虚构。'
  const section=(title,body,link='',cls='')=>`<section class="section ${cls}"><div class="section-head"><h2>${plain(title)}</h2>${link}</div>${body}</section>`
  const intro=(title,text='',tail='')=>`<header class="head"><h1 tabindex="-1">${plain(title)}</h1>${text?`<p>${plain(text)}</p>`:''}${tail}</header>`
  const disclosure=(title,html)=>`<details class="fold"><summary>${plain(title)}</summary><div>${html}</div></details>`
  function row(id){
    const q=entry(id)
    if(!q)return ''
    const second=q.reading?`<span class="sub">${plain(q.reading.answer)}</span>`:q.kind==='讨论'?`<span class="sides"><span>${plain(q.a)}</span><span>${plain(q.b)}</span></span>`:
      q.kind==='近况'?`<span class="sub">${plain(q.lead)}</span>`:
      q.profile?`<span class="sub">${plain(q.profile.title)}</span>`:''
    const label=q.profile?'群友画像':q.reading?.concept||q.category||q.task||q.date||q.tag||''
    return to(q.href,`<span class="row-main"><span class="num">${plain(label)}</span><strong>${plain(q.title)}</strong></span>${second}${ico('right')}`,'row'+(second?' has-aside':''))
  }
  const list=items=>`<div class="list">${items.map(item=>row(typeof item==='string'?item:item.id)).join('')}</div>`
  function tile(id){
    const p=entry(id)
    return `<li>${to(p.href,`${face(id)}<span><b>${plain(p.name)}</b><span>${plain(p.profile.title)}</span></span>`,'tile')}</li>`
  }
  function citing(q,withName=true){
    const id=publicNames.get(q.speaker)
    const who=withName&&id?to('voice/'+id,face(id)+`<strong>${plain(q.speaker)}</strong> ${ico('right')}`,'citation'):''
    return `<figure class="source"><figcaption>${who}<time datetime="${plain(q.time).replace(' ','T')}">${plain(q.time.replaceAll('-','.'))}</time></figcaption><blockquote>${plain(q.excerpt)}</blockquote>${q.context?`<p class="caption">${plain(q.context)}</p>`:''}${q.origin==='archive'?out('https://www.zz-home.site/ai-spark/'+q.route,'查看逐条档案'):''}</figure>`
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
  const reading=createReadingRoom({data,page,entry,index,ico,plain,to,out,more,back,action,face,shortName,
    section,list,intro,toolsBar,disclosure,indexPage,notify})
  function below(){
    $('below').innerHTML=reading.home()
  }
  function indexPage(title,subtitle,body){
    return `<div class="index-page">${back('overview','两岸')}${intro(title,subtitle)}${body}</div>`
  }
  const debatesPage=()=>indexPage('大家怎么想？','一件事，两种考虑。挑一个你也拿不准的问题。',list(stories))
  let peopleTerm='',fromPeople='people'
  const albumRoutes=['people','speakers','sketches']
  const byFormat={essay:0,close:1,quiet:2,unmatched:2}
  const albumItems=key=>{
    const matches=key==='speakers'?PEOPLE:key==='sketches'?cameos:[...PEOPLE,...cameos]
    return matches.map(p=>entry(p.id)).sort((a,b)=>byFormat[a.profile.kind]-byFormat[b.profile.kind])
  }
  function filterPeople(input){
    peopleTerm=input.value
    const normalized=peopleTerm.toLocaleLowerCase().trim(),terms=normalized.split(/\s+/)
    const exact=normalized&&voices.find(v=>entry(v.id).name.toLocaleLowerCase()===normalized)
    let count=0
    for(const tile of page.querySelectorAll('.gl-people .tile')){
      const p=entry(tile.hash.split('/')[1])
      const words=[p.name,p.tag,p.profile.title,...p.profile.paragraphs,...p.quotes?.map(q=>q.excerpt)||[]].join(' ').toLocaleLowerCase()
      const hide=exact?exact.id!==p.id:!terms.every(t=>words.includes(t))
      tile.parentElement.hidden=hide
      if(!hide)count++
    }
    $('people-hits').textContent=!terms[0]?'':count?'找到 '+count+' 位。':'没有找到。试试短一点的词，或切到「全部」。'
  }
  page.addEventListener('input',e=>{if(e.target.id==='filter-people')filterPeople(e.target)})
  function peoplePage(){
    const options=[['people','全部',voices.length],['speakers','署名',PEOPLE.length],['sketches','匿名',cameos.length]]
    return `<div class="gl-directory">${back('overview','本期封面')}
      <header class="gl-head"><h1 tabindex="-1">群友画像</h1>
        <label class="gl-find">${ico('search')}<input type="search" id="filter-people" maxlength="80" autocomplete="off" aria-label="找一位群友" placeholder="搜名字或一句话"></label></header>
      <p class="gl-intro">AI 逐人读群聊，从说话习惯写到思考方式。</p>
      <nav class="album" aria-label="画册分类">${options.map(([key,label,n])=>
        `<a href="#${key}"${route===key?' aria-current="page"':''}>${label} <small>${n}</small></a>`).join('')}</nav>
      <p id="people-hits" role="status" class="caption"></p>
      <ul class="people-chapter gl-people">${albumItems(route).map(v=>tile(v.id)).join('')}</ul>
      <p class="meta">${attribution} ${more('about','关于解读')}</p></div>`
  }
  function topicsPage(){
    return indexPage('按话题读','点开一个问题，先读导语，再听当时的人怎么说。',
      DOMAINS.map(domain=>section(domain.id,list(TOPICS.filter(t=>t.category===domain.id)))).join(''))
  }
  const practicesPage=()=>indexPage('拿一件小事试试','这些办法来自群友的工作现场。先从能撤回、能检查的那一步试起。',list(PRACTICES))
  function recentPage(){
    if(!recent.items.length)return indexPage('早期讨论','本期收录至 '+editionDate()+'。',list(stories))
    return indexPage('最近聊到','整理至 '+editionDate()+'。挑一件你也遇过的小事，看看别人怎么试的。',list(recent.items))
  }
  function personPage(p){
    const group=albumItems(fromPeople)
    const next=group[(group.findIndex(v=>v.id===p.id)+1)%group.length]
    return reading.perspective(p,entry(next.id),fromPeople)
  }
  function topicPage(q){
    if(q.reading)return reading.article(q)
    return `<article class="column">
      ${toolsBar(q,'topics','全部专题')}
      <div class="kicker">${plain(q.category)} <i></i> ${plain(q.dateRange)}</div>
      ${intro(q.title,q.lead)}
      ${section('把问题讲透',list(q.articles))}
      ${section('群友的原话',`<p class="meta">按时间排列，未必互为回复。引语下方的提示由编辑补充。</p><div class="sources">${q.quotes.map(quote=>citing(quote)).join('')}</div>`)}
      ${openQuestion(q.ask)}
      ${nextTo(TOPICS,q.id,'篇专题')}
    </article>`
  }
  function methodPage(q){
    return `<article class="column">
      ${toolsBar(q,'practice','全部实践')}
      <div class="kicker">工作现场 <i></i> ${plain(q.task)}</div>
      ${intro(q.title,q.lead)}
      <ol class="steps">${q.steps.map(s=>`<li>${plain(s)}</li>`).join('')}</ol>
      ${q.link?out(q.link,'查看项目'):''}
      ${section('用一个例子试试',list([q.article]))}
      ${more('sheet/'+reading.lessonFor(q.article).id,'试着做一次')}
      ${nextTo(PRACTICES,q.id,'个办法')}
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
        <p>有人试过，没成。另一个人用差不多的办法，偏偏做成了。把两次尝试摊开，看看从哪一步开始不同，再亲手试一遍。</p>
        <p>能读到的记录从 2026 年 7 月 12 日开始。9 月 17 日，大家投票选了「观澜」这个中文名，取自《孟子》的“观水有术，必观其澜”。从手头一件小事的变化，看看往后的日子会有什么不同。</p>
        <p>七八月，群里在聊要不要存提示词模板。到了秋天，已经有人带着播客摘要和产品界面来，请别人挑毛病。到了十二月，有人说提速后依然要亲自核对文件。于是我们试着算了一笔账，${to('recent/R05','几个助手一起交稿，人能快多少？','ink-link')}</p>
        <p>带一个真实问题来，也欢迎带一次失败来。</p>
      </div>
      ${action('poster','看最初的主题画','out','','more')}
      ${section('这里怎样整理',`<div class="prose">
        <p>${recent.items.length?'近期手记整理至 '+editionDate()+'，只保留问题、做法和分歧。':''}本期基于 25,170 条群内记录选编，包含系统消息和非文字消息。选题和个人解读都不代表全体共识。</p>
        <p>${attribution} 现在的判断也可能和当时不同。逐条档案可打开公开条目核对。近期引语来自原记录的连续节选，甲乙丙丁只在各自话题内有效。没有合适原话时用转述或留白。</p>
        <p>读画像时，可以把它当成一次有依据、也可能出错的阅读。按发言账号，我们整理出 48 份材料，共 20,821 条含本人正文的消息。回复只计算本人新写的部分，不把被引用的话算给回复者。每个人单独交给一个 GPT 会话，分段读本人发言，再回看相关对话。先看这个人怎样说话，再找能支持或推翻第一印象的具体事例。能核对的只有一次对话，就只写这一次。认不准署名就不署名。网站收录的原话是节选，分析时还读了未公开的发言。</p>
        <p>群里分享过 14 次 PDF，合并相同文件后共 13 份。会员教程保留分享时的版本和页码，公开副本隐去个人信息。其余资料有的可直接下载，有的只提供出处或导读。</p>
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
    const resource=arr=>`<div class="resources">${arr.map(([text,url])=>out(url,text)).join('')}</div>`
    const glossary=GLOSSARY.map(g=>disclosure(g.term,`<p>${plain(g.def)}</p>`)).join('')
    return indexPage('术语与早期档案','读到一个陌生的词，或者想查更早的出处，可以来这里。',`
      ${more('shelf','查看资料导读和 PDF')}
      ${section('手边的工具',resource(SHARED_RESOURCES.slice(0,8).map(r=>[r.title,r.url])),more('skills','群友的作品'))}
      ${section('碰到陌生的词',glossary)}
      ${section('早期档案',resource([['早期完整档案','archive/'],['七章长文','archive.html'],['38 个话题','topics/'],['26 位群友','people/'],['177 段原话','sources/'],['早期实践','practice/'],['早期收藏','saved/'],['档案搜索','search/']]))}
      ${section('也可以逛逛',resource([['Finance','https://www.zz-home.site/finance/'],['Podcast','https://www.zz-home.site/podcast/'],['ZZ Home','https://www.zz-home.site/']]))}
    `)
  }

  function charts(){
    const bars=(key,label,series=rhythm.current)=>{
      const values=series[key],peak=Math.max(...values)
      return `<div class="bars">${values.map((v,i)=>`<div><span>${label(i)}</span><span><i style="width:${v/peak*100}%"></i></span><b>${v.toLocaleString('en')}</b></div>`).join('')}</div>`
    }
    const month=i=>(i+7)+' 月',hour=i=>two(i)+':00'
    const week=i=>{const d=new Date(Date.UTC(2026,6,6+i*7));return two(d.getUTCMonth()+1)+'.'+two(d.getUTCDate())}
    const first=`<p>旧版截至 11 月 16 日，月表和周表共 19,500 条。小时表合计 19,229 条，少 271 条。同期未标明发言来源的系统事件也有 271 条。旧表是否排除了这些事件，尚未证实。</p>
      <h3>原月表</h3>${bars('month',month,rhythm)}
      <h3>原周表</h3>${bars('week',week,rhythm)}
      <h3>原小时表</h3>${bars('hour',hour,rhythm)}`
    return `<p class="meta">2026.07.12 至 12.26 凌晨，按北京时间统计。共 25,170 条记录，包含系统事件。七月和十二月只统计已收录的日期。</p>
      ${bars('month',month)}
      ${disclosure('每周聊了多少？',bars('week',week)+'<p class="meta">按周一标注。首周从 7 月 12 日开始有记录，末周统计到 12 月 26 日凌晨。</p>')}
      ${disclosure('按小时看','<p>下午四点到五点，累计有 3,151 条记录。</p>'+bars('hour',hour))}
      ${disclosure('旧版统计和口径差异',first)}
      ${disclosure('大家聊到过哪些工具？',`<table><caption>旧版关键词提及次数</caption><thead><tr><th>关键词</th><th>7−9 月</th><th>10−11 月</th></tr></thead><tbody>${rhythm.mentions.map(([name,a,b])=>`<tr><th scope="row">${plain(name)}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`)}`
  }
  function timeline(){
    const logs=TIMELINE.map(item=>`<li><time>${shortDate(item.date)}</time>${disclosure(item.title,`<p>${plain(item.desc)}</p>${item.article?more(entry(item.article).href,'接着读'):''}`)}</li>`).join('')
    return `<div class="column">${back('overview','两岸')}${intro('讨论编年','从七月到十二月，大家聊过的事有些变了。')}
      ${section('再往后',list(['R01','R05','R18']),more('recent','全部手记'))}
      ${section('群里什么时候最热闹',charts())}
      ${section('从七月到十二月',`<p class="meta">2026 年 · 沿着讨论发生的日期，各选一件事。7 月 12 日是现存记录的第一天，建群日期未核实。</p><ol class="logs">${logs}</ol>`)}</div>`
  }
  function questions(){
    return indexPage('还想接着聊','这些问题留在了当时的笔记里。',`<ol class="prompts">${OPEN_QUESTIONS.map(item=>`<li><small>${plain(item.tag)}</small><p>${plain(item.q)}</p>${more(entry(item.article).href,'读讨论')}</li>`).join('')}</ol>`)
  }
  function findPage(){
    return `<div class="column">${back('overview','两岸')}${intro('想找哪一句？')}
      <label class="query">${ico('search')}<input autocomplete="off" id="query" maxlength="96" type="search" aria-label="搜索观澜" placeholder="搜问题、工具、昵称或原话"></label>
      <p class="meta" id="matches" aria-live="polite"></p><div id="found"></div></div>`
  }
  const extra=[
    ...GLOSSARY.map(t=>['archive',t.term,t.def,'词语']),
    ...TIMELINE.map(t=>['timeline',t.title,t.desc,'编年']),
    ...OPEN_QUESTIONS.map(t=>['questions',t.q,t.tag,'问题']),
    ...SHARED_RESOURCES.map(t=>['archive',t.title,'手边的工具','资源']),
    ['tools','会员教程 · PDF 下载','订阅 会员 下载 安装 教程 攻略 ChatGPT Pro Plus Claude Magpie Gemini Google AI Ultra 5x 付款 礼品卡 PDF','群文件'],
    ['shelf','群里分享的 PDF','Claude ChatGPT Pro Gemini Ultra PDF 读物','资料'],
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
      const part=q.profile?.title||q.reading?.answer||q.quotes?.find(v=>accepts(v.excerpt.toLocaleLowerCase()))?.excerpt||q.lead
      return match(q.href,q.title,part,q.kind)
    })
    const start=rest.filter(v=>v[0]==='tools').map(v=>match(...v)).join('')
    $('found').innerHTML=start+render.join('')+rest.filter(v=>v[0]!=='tools').map(v=>match(...v)).join('')+out('search/?q='+encodeURIComponent(query),'在早期档案里找')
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
      const richer=reading.exportLines(q)
      if(richer)return ['## '+q.title,'https://www.zz-home.site/ai-spark/#'+q.href,...richer].filter(Boolean).join('\n\n')
      const excerpt=q.quotes?.map(v=>v.speaker+' · '+v.time+'\n> '+v.excerpt+(v.context?'\n\n'+v.context:''))||q.steps||q.paragraphs||[]
      return ['## '+q.title,'https://www.zz-home.site/ai-spark/#'+q.href,q.lead,...excerpt,q.ask&&'编者提问 · '+q.ask].filter(Boolean).join('\n\n')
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
    read:reading.directory,tools:reading.tools,shelf:reading.library,archive:shelf,
    debates:debatesPage,topics:topicsPage,people:peoplePage,speakers:peoplePage,sketches:peoplePage,practice:practicesPage,
    recent:recentPage,search:findPage,saved:savePage,skills,questions,timeline,about
  }
  const articles={voice:personPage,sketch:personPage,story:reading.article,topic:topicPage,method:methodPage,
    recent:reading.article,guide:reading.guide,sheet:reading.sheet}
  function currentKey(){
    try{return decodeURIComponent(location.hash.slice(1))||'overview'}catch{return 'overview'}
  }
  const positions=new Map()
  // Keep a few recently opened articles in this tab. Browser Back returns to
  // the quote the reader followed, with the same exercises and notes open.
  // Distinguish a new link from Back without adding browser-history writes.
  const previousArticles=new Map()
  let followed=''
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
    const [kind,id,side]=key.split('/')
    if(!first&&key!==route)positions.set(route,scrollY)
    const previous=route,previousAlbum=fromPeople
    if(['voice','sketch'].includes(kind)){
      if(albumRoutes.includes(previous))fromPeople=previous
      else if(!/^(voice|sketch)\//.test(previous))fromPeople='people'
    }
    const readingNode=page.querySelector('.reading,.profile')
    if(readingNode&&previous!==key){
      previousArticles.delete(previous)
      previousArticles.set(previous,{node:readingNode,scroll:scrollY,focus:document.activeElement,album:previousAlbum})
      while(previousArticles.size>8)previousArticles.delete(previousArticles.keys().next().value)
    }
    const snapshot=!first&&previous!==key&&followed!==key&&previousArticles.get(key)
    previousArticles.delete(key)
    followed=''
    route=key
    const poster=$('poster')
    if(poster.open)poster.close()
    if(!menu.hidden)toggleMenu(false)
    closeLetter(false)
    const atHome=key==='overview'||(/^bank\/[1-9]\d?\/[12]$/.test(key)&&Number(id)<=banks.length)
    cover.hidden=!atHome
    page.hidden=atHome
    for(const link of document.querySelectorAll('.tabs a')){
      if((link.hash==='#read'&&['path','story','topic','recent','sheet'].includes(kind))||(link.hash==='#tools'&&kind==='guide'&&entry(id)?.product)||link.hash.slice(1)===key||(link.hash==='#people'&&['sketches','speakers','sketch','voice'].includes(kind))||(link.hash==='#recent'&&kind==='recent'))link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
    }
    if(atHome){
      page.replaceChildren()
      chapter=kind==='bank'?Number(id)-1:0
      pair=kind==='bank'?Number(side)-1:0
      paintChapter(!first&&previous!==key)
      document.title='观澜 · AI Sparks'
    }else{
      const q=entry(id)
      const anchor=side&&q?.reading&&/^(example|voices|counter|method|notes)$/.test(side)&&q.href+'/'+side===key
      const valid=q&&(q.href===key||anchor)&&Object.hasOwn(articles,kind)
      const trail=kind==='path'&&!side&&reading.pathPage(id)
      const staying=valid&&q.reading&&page.querySelector('.reading')&&previous.split('/').slice(0,2).join('/')===q.href
      if(snapshot){
        if(snapshot.node.matches('.profile'))fromPeople=snapshot.album
        page.replaceChildren(snapshot.node)
      }else if(!staying){
        page.innerHTML=trail|| (valid?articles[kind](q):
          Object.hasOwn(routes,key)?routes[key]():indexPage('这一页没找到','可以回到河边，也可以搜一搜原来的题目。',more('search','搜索观澜')))
        reading.apply()
      }
      document.title=page.querySelector('h1').textContent+' · 观澜'
      if($('filter-people')&&peopleTerm){$('filter-people').value=peopleTerm;filterPeople($('filter-people'))}
      if(key==='saved')renderSaved()
      if(key==='search'){
        const input=$('query')
        input.value=query;search()
        input.addEventListener('input',()=>{query=input.value;search()})
      }
    }
    showSaved();reading.followBoat();scene?.refresh()
    if(snapshot){
      const focus=page.contains(snapshot.focus)?snapshot.focus:page.querySelector('h1')
      focus?.focus({preventScroll:true})
      window.scrollTo(0,snapshot.scroll)
      return
    }
    const target=!atHome&&side&&page.querySelector('.reading')?$(side+'-part'):null
    if(target){
      target.focus({preventScroll:true})
      target.scrollIntoView({block:'start'})
      return
    }
    const focus=key==='search'?$('query'):atHome?$('issue'):page.querySelector('h1')
    if(!first||key==='search')focus?.focus({preventScroll:true})
    const restore=positions.has(key)&&!id&&key!=='overview'
    window.scrollTo(0,restore?positions.get(key):0)
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(a){
      if(!menu.hidden)toggleMenu(false)
      if(a.getAttribute('href')?.startsWith('#')&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey)followed=a.hash.slice(1)
      if(a.hash==='#search'&&a.closest('#filter-count'))query=$('filter-book').value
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
  // Only ZZ Home and this edition share the entry transition. Preserve
  // ordinary navigation when following links to pre-existing archive pages.
  window.addEventListener('pageswap',e=>{
    if(!e.viewTransition||!e.activation?.entry.url)return
    if(new URL(e.activation.entry.url).pathname!=='/')e.viewTransition.skipTransition()
  })
  // Move just the drawing between matching public entries. Navigation,
  // history and focus all settle synchronously, even on interrupted moves.
  function portraitAnchor(key,other){
    if(albumRoutes.includes(key)&&/^(voice|sketch)\//.test(other)){
      const tile=[...page.querySelectorAll('.gl-people a')].find(a=>a.hash==='#'+other)
      return tile?.querySelector('.face')
    }
    if(!/^(voice|sketch)\//.test(key))return
    const next=page.querySelector('.gl-ferry')
    if(next?.hash==='#'+other)return next.querySelector('.gl-boat')?.parentElement.nextElementSibling
    return page.querySelector('.gl-open .face')
  }
  window.addEventListener('hashchange',()=>{
    const prev=route,key=currentKey()
    // Immediate Back can coalesce two hash changes before this listener runs.
    // Keep the original article and its open discussion in that case.
    if(key===prev){followed='';return}
    const moves=animation.matches&&[prev,key].every(k=>albumRoutes.includes(k)||/^(voice|sketch)\//.test(k))
    const from=moves&&portraitAnchor(prev,key)?.getBoundingClientRect()
    navigate()
    if(!from?.width||from.bottom<=0||from.top>=innerHeight)return
    const target=portraitAnchor(key,prev),to=target?.getBoundingClientRect()
    if(!target?.animate||!to?.width||to.bottom<=0||to.top>=innerHeight)return
    const x=from.left+from.width/2-to.left-to.width/2,y=from.top+from.height/2-to.top-to.height/2
    target.animate([{transform:`translate(${x}px,${y}px) scale(${from.width/to.width})`},{transform:'none'}],
      {duration:560,easing:'cubic-bezier(.22,.75,.25,1)'})
  })
  window.addEventListener('storage',e=>{
    if(e.key==='aispark_saved_v2'||e.key===null){
      saved=readSaved();showSaved()
      if(route==='saved')renderSaved()
    }
  })
  if(root.classList.contains('dark'))document.querySelector('meta[name="theme-color"]').content='#152028'
  below()
  navigate(true)
  scene=animateCrossing(letter,changeChapter)
  scene?.dress(chapter*4+pair*2)
})()
