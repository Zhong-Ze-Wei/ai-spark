import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const json = async path => JSON.parse(await readFile(new URL('../' + path + '.json', import.meta.url), 'utf8'))
const privateText = /@chatroom|wxid_|(?:^|[^\d])1[3-9]\d{9}(?!\d)|[\w.-]+@[\w.-]+\.[a-z]+|\/Users\/|sqlite3|(?:token|secret|key)=/i
const groups = ['paths', 'lessons', 'exchanges', 'guides', 'references', 'perspectives', 'profiles', 'verified', 'issue', 'outline', 'sourcing', 'examples']
const sameKeys = (a, b) => assert.deepEqual([...a].sort(), [...b].sort())
const sourceLabel = key => /^s\d/.test(key) ? 'archive' : 'edition'

// Resolve references from existing published material, rather than keeping
// a third copy of the quotes here. Only the selected records enter the file.
// Never open a chat export or include its IDs, paths, line numbers or handles.
export async function readingData(edition, recent, stories, notes, banks) {
  const book = Object.fromEntries(await Promise.all(groups.map(async key => [key, await json('src/' + key)])))
  const { paths, lessons, exchanges, guides, references, perspectives, verified, issue, outline } = book
  const { PEOPLE, TOPICS, PRACTICES } = edition
  const entries = new Set([...recent.items, ...stories, ...TOPICS, ...PRACTICES].map(q => q.id))
  const titles = new Map([...recent.items, ...stories, ...TOPICS].map(q => [q.id, (notes[q.id] || q).title]))
  const speakers = new Map(PEOPLE.map(p => [p.name,p.id]))
  const all = new Map()
  for (const p of PEOPLE) p.quotes.forEach((q,i) => all.set(p.id.slice(2) + (i + 1), {...q, speaker:p.name, route:'voice/' + p.id}))
  for (const t of TOPICS) t.quotes.forEach((q,i) => all.set(t.id + (i + 1), {...q, route:'topic/' + t.id}))
  for (const {id,text,date:time,speaker} of (await json('content/data')).sources) {
    all.set(id, {text,time,speaker,route:'sources/' + id + '/'})
  }
  const citations = {}
  const anonymousKey = key=>/^anon(wait|lens|docs)$/.test(key)
  function use(key, cut) {
    if(anonymousKey(key)){
      const record=verified[key]
      assert(record && !cut)
      citations[key]={...record,origin:'anonymous',speaker:'匿名群友'}
      return record
    }
    const source = all.get(key)
    assert(source && speakers.has(source.speaker), 'Missing public source ' + key)
    assert(!cut || source.text.includes(cut), 'Not a continuous excerpt in ' + key)
    const archive = sourceLabel(key)==='archive'
    assert(archive || verified[key], 'Cannot reprint an edited attribution: '+key)
    const excerpt=book.sourcing.excerpts[key]
    if(excerpt)assert(archive&&source.text.includes(excerpt),'Not an exact public excerpt '+key)
    const record={...source,...verified[key],person:speakers.get(source.speaker),origin:archive?'archive':'checked'}
    record.excerpt=excerpt||record.text
    record.context=book.sourcing.context[key]||''
    assert(record.excerpt.length<=48,'Long public excerpt '+key)
    citations[key]=record
    return source
  }
  const assigned = new Set()
  for (const path of paths) {
    assert(/^[a-z]+$/.test(path.id) && path.title && path.fields.length === 4)
    for (const id of path.ids) {
      assert(!assigned.has(id) && titles.has(id), 'Unknown or repeated reading ' + id)
      assigned.add(id)
    }
  }
  sameKeys(assigned,Object.keys(lessons))
  sameKeys(Object.keys(book.examples),['review',...paths.map(p=>p.id)])
  for(const {id,fields} of [...paths,{id:'review',fields:issue.form}]){
    assert.equal(book.examples[id].length,fields.length)
    assert(book.examples[id].every(t=>t.trim()))
  }
  for (const q of [...recent.items,...stories]) assert(assigned.has(q.id))
  for (const [id,lesson] of Object.entries(lessons)) {
    for (const field of ['answer','scene','insight','concept','kit','limit']) assert(lesson[field]?.trim(), id+' '+field)
    assert(lesson.example.length===3 && lesson.example.every(Boolean))
    assert(lesson.quotes.length>0 || exchanges[id])
    for (const {key,cut} of lesson.quotes) use(key,cut)
    for (const r of lesson.refs) assert(Object.hasOwn(references,r),r)
    for (const r of lesson.related) assert(entries.has(r) && r!==id,r)
    if (Array.isArray(lesson.choice)) assert(lesson.choice.length===5 && lesson.choice.every(Boolean))
    else assert(paths.some(path=>path.id===lesson.choice && path.ids.includes(id)))
  }
  sameKeys(paths.map(p=>p.id),Object.values(lessons).map(l=>l.choice).filter(v=>typeof v==='string'))
  assert.equal(new Set(guides.map(g=>g.id)).size,guides.length)
  for (const g of guides) {
    assert(lessons[g.article] && (!g.ref || references[g.ref]))
    assert(g.at.split(/[、–]/).every(i => Number(i)>0 && Number(i)<=g.pages))
    if (g.file) assert.match(g.file,/^[a-z-]+\.pdf$/)
  }
  assert.equal(guides.reduce((n,g)=>n+g.pages,0),656)
  for (const [, ,url] of Object.values(references)) {
    assert.equal(new URL(url).protocol,'https:')
    assert(!new URL(url).search || url === 'https://bugzilla.mozilla.org/page.cgi?id=bug-writing.html')
  }
  sameKeys(Object.keys(exchanges),recent.items.filter(q=>q.id!=='R18').map(q=>q.id))
  for (const [key, group] of Object.entries(exchanges)) {
    const days = recent.items.find(q=>q.id===key).date + (key==='R05'?' 11.19':'')
    for (const item of group.items) {
      assert(days.includes(item.day) && /^[甲乙丙丁]$/.test(item.by))
      assert(Boolean(item.text)!==Boolean(item.note))
      sameKeys(Object.keys(item),['by','day',item.text?'text':'note'])
      if(item.text)assert(item.text.length<=36)
    }
  }
  const lines = Object.values(exchanges).flatMap(g=>g.items)
  assert.equal(lines.filter(i=>i.text).length,43)
  assert.equal(lines.filter(i=>i.note).length,24)
  const anonymous = JSON.stringify(exchanges)
  assert(!/https?:|p_[a-z]|(?:\d\d:){2}/i.test(anonymous))
  for (const {name} of PEOPLE) if (/[\p{L}\p{N}]/u.test(name)) assert(!anonymous.includes(name))
  for (const [key,v] of Object.entries(verified)) {
    if(anonymousKey(key)){
      assert.match(v.time,/^2026-\d\d-\d\d$/)
      assert(v.text && v.text.length<=48)
      continue
    }
    assert(all.has(key) && sourceLabel(key)==='edition' && v.text && v.time)
    assert.match(v.time,/^2026-\d\d-\d\d \d\d:\d\d$/)
    assert(v.text.length<=48)
  }
  // Only edited prose belongs in the public file. Evidence for named pages
  // continues to come from the original quotation allowlist below.
  const sketches=await json('src/sketches')
  const expectedProfiles=[...PEOPLE.map(p=>p.id),...sketches.flatMap(g=>g.voices.map(v=>v.id))]
  const missing=expectedProfiles.filter(id=>!book.profiles[id])
  assert(!missing.length,'Missing reviewed profiles: '+missing.join(', '))
  sameKeys(Object.keys(book.profiles),expectedProfiles)
  // These exceptions belong to this issue. A missing draft must never look
  // like a person sent no text. Require an explicit edit when the source changes.
  const ofKind=kind=>Object.keys(book.profiles).filter(id=>book.profiles[id].kind===kind)
  sameKeys(ofKind('quiet'),['s_marble','s_boat','s_pebble'])
  sameKeys(ofKind('unmatched'),['p_noil7'])
  const headlines=new Set(),bodies=new Set()
  for(const [id,p] of Object.entries(book.profiles)){
    sameKeys(Object.keys(p),['kind','title','paragraphs',...(p.pull?['pull']:[]),...(p.basis?['basis']:[]),...(p.read?['read']:[])])
    if(p.basis)assert.equal(p.basis,'topics')
    if(p.read)assert(lessons[p.read]&&['essay','close'].includes(p.kind),id+' related reading')
    if(p.pull){
      sameKeys(Object.keys(p.pull),['after','key'])
      const {key,after}=p.pull
      assert(Number.isInteger(after)&&after>=1&&after<=p.paragraphs.length,id+' quote position')
      const voice=banks.flatMap(b=>b.voices).find(v=>v.id===id)
      assert(voice&&(key===voice.key||perspectives[id].evidence.some(e=>e[0]===key)),id+' unpublished excerpt')
    }
    assert(['essay','close','quiet','unmatched'].includes(p.kind),id)
    assert(p.title.trim()&&p.paragraphs.length>0&&p.paragraphs.every(s=>s.trim()===s&&s.length>0),id)
    const text=p.paragraphs.join('')
    assert(!headlines.has(p.title)&&!bodies.has(text),id+' duplicate reading')
    headlines.add(p.title)
    bodies.add(text)
    assert(!/文字太少|尚未生成|等待生成|分析中|暂无画像/.test(p.title+text),id+' incomplete reading')
    assert(!/(?:https?:|@|\b[VU]\d\d\b|\bwxid_|chatroom|\.sqlite|\/Users\/|[<>]|\d{9,})/i.test(text+p.title),id+' private or malformed text')
    if(p.kind==='essay')assert(p.paragraphs.length>=4&&text.length>=680,id+' short essay')
    if(id==='p_shudu')assert(p.kind==='essay'&&text.length>=900,'The full reading is required before release')
    if(p.kind==='quiet'||p.kind==='unmatched'){
      assert(!banks.flatMap(b=>b.voices).find(v=>v.id===id)?.key,id+' already has attributable speech')
    }
  }
  sameKeys(Object.keys(perspectives),PEOPLE.map(p=>p.id))
  for(const [id,person] of Object.entries(perspectives)){
    assert(person.gift && person.limit && person.ask && lessons[person.article])
    for(const [key,mark] of person.evidence) {
      assert.equal(speakers.get(use(key).speaker),id,'Wrong speaker '+key)
      assert(['提问','做法','观察','修正','判断','回应'].includes(mark))
    }
  }
  for(const key of issue.records)use(key)
  for(const {voices} of banks) for(const v of voices) {
    if(v.key) {
      use(v.key)
      assert.equal(citations[v.key].excerpt,v.line)
      assert.equal(citations[v.key].person,v.id)
    } else assert(!v.line&&!perspectives[v.id].evidence.length)
  }
  sameKeys(Object.keys(outline.topics),TOPICS.map(t=>t.id))
  sameKeys(Object.keys(outline.practices),PRACTICES.map(p=>p.id))
  for(const item of Object.values(outline.topics)){
    item.records.forEach(key=>use(key))
    assert(item.articles.every(id=>lessons[id]))
  }
  for(const item of Object.values(outline.practices))assert(lessons[item.article] && item.steps.length>=3)
  const seen=new Set()
  for(const group of book.sourcing.dialogues){
    assert(group.length>=2&&group.length<=6)
    let previous=''
    for(const key of group){
      assert(!seen.has(key)&&sourceLabel(key)==='archive','Invalid conversation '+key)
      seen.add(key)
      const {time}=use(key)
      assert(!previous || (previous<time&&previous.slice(0,10)===time.slice(0,10)),key+' out of order')
      previous=time
    }
    assert(group.some(k=>Object.values(book.profiles).some(p=>p.pull?.key===k)),'Unused conversation '+group)
  }
  for(const k of ['context','excerpts','captions'])for(const key of Object.keys(book.sourcing[k]))assert(citations[key],'Unused source note '+key)
  for(const {id} of issue.stops)assert(lessons[id])
  for(const r of issue.refs)assert(references[r])
  for(const [key,rows] of Object.entries(book))assert(!privateText.test(JSON.stringify(rows)),key+' private text')
  assert(!privateText.test(JSON.stringify(citations)))
  const {sourcing,...rest}=book
  return {...rest,captions:sourcing.captions,dialogues:sourcing.dialogues,citations}
}

// Keep the legacy source index for verification, but send only the material
// used by the river and the reader. Old labels are retained as search aliases.
export function readerPayload(book,banks,sketches){
  const {perspectives:legacy,...published}=book
  const slim=rows=>rows.map(({voices,...group})=>({...group,voices:voices.map(v=>v.ask?
    {id:v.id,name:v.name,tag:v.tag}:{id:v.id,line:v.line,key:v.key,tag:v.tag})}))
  return {...published,banks:slim(banks),sketches:slim(sketches)}
}

// The November archive contains polished paraphrases, personal details and
// composite quotes. Publish an allowlist only, including in the offline JSON.
export function publicEdition(source,book,stories,notes,banks){
  const {citations,perspectives,outline,lessons}=book
  const PEOPLE=source.PEOPLE.map(({id,name,relatedTopics})=>{
    const {key}=banks.flatMap(b=>b.voices).find(v=>v.id===id)
    const keys=new Set([key,...perspectives[id].evidence.map(e=>e[0])].filter(Boolean))
    const rows=[...keys].map(k=>citations[k])
    // A checked excerpt timed to the minute may also have a dated archive
    // entry. Keep the linked one. Preserve distinct turns and different cuts.
    const quotes=rows.filter(q=>q.origin==='archive'||!rows.some(r=>r.origin==='archive'&&
      r.time.slice(0,16)===q.time.slice(0,16)&&r.excerpt===q.excerpt))
    const featured=book.profiles[id].pull?.key
    if(featured)assert(quotes.some(q=>q.time===citations[featured].time&&q.excerpt===citations[featured].excerpt),id+' unknown highlight')
    return {id,name,relatedTopics,quotes}
  })
  const TOPICS=source.TOPICS.map(({id,category,dateRange})=>{
    const row=outline.topics[id]
    return {id,category,dateRange,articles:row.articles,quotes:row.records.map(key=>citations[key]).sort((a,b)=>a.time.localeCompare(b.time))}
  })
  const PRACTICES=source.PRACTICES.map(({id,link})=>({
    id,link,task:lessons[outline.practices[id].article].concept,...outline.practices[id]
  }))
  const entries=[
    ['07-12','记录从这一天开始','现存群聊中最早的日期。'],
    ['07-15','提示词能帮人想到多深？','从补全问题聊到模板适合的场景。','D06'],
    ['07-31','写代码的时间转去审代码','把个人用时和交付时间分开看。','D11'],
    ['08-13','先替问题划一道边界','有了明确方向，才知道该往哪里找。','D06'],
    ['08-18','已经同时开了四个窗口','多交几份任务，来得及看完吗？','R05'],
    ['08-25','小团队的机会','如果平台也做了同样的功能呢？','D13'],
    ['08-26','用第一版找错','让小样的结果决定第二版。','T09'],
    ['09-03','写给一个具体的人','先看读者已经知道什么。','D12'],
    ['09-11','谁来判断什么值得做','产品和技术有些共同的取舍。','T17'],
    ['09-14','指标到底在数什么','真实输入有许多不同的形式。','R14'],
    ['09-15','工作除了收入，还给人什么？','从做事的成本聊到人的价值。','T21'],
    ['09-17','大家选定中文名「观澜」','沿着一件事，看看前后有哪些变化。'],
    ['09-23','远程真机自动重测','让工具承担原来得找手机才能做的检查。','D02'],
    ['09-30','会有人多带一支镜头吗？','携带、换机和新的使用场景。','D07'],
    ['10-20','从能动的样片到交付','要能改、能复现，也要能在场地上播放。','D10'],
    ['10-23','怎么判断一段话是否自然？','先看看读者读完能否继续。','D12'],
    ['10-28','统一工具之后','工具放进团队，使用习惯还要跟着变。','D03'],
    ['11-03','不同助手可以接力吗？','交接时要留下哪些事？','T05'],
    ['11-13','熟悉的工具中断了','换一种获准的方式，试试能否接上。','D14'],
    ['11-19','最后一遍也要排队','谁坐在最后一张桌子前？','R18'],
    ['12-22','提速之后还得核文件','编者举例，亲手算一次每份材料要等多久。','R05'],
    ['12-25','和参考图不太像','还原度和好看可以分开谈。','R01']
  ]
  const TIMELINE=entries.map(([d,title,desc,article])=>({date:'2026-'+d,title,desc,article}))
  const OPEN_QUESTIONS=['D09','D02','D12','R10','D13','D01','D04','R05','R02','T21'].map(id=>({
    tag:lessons[id].concept,q:(stories.find(q=>q.id===id)||notes[id])?.ask||lessons[id].example[0],article:id
  }))
  return {DOMAINS:source.DOMAINS.map(({id})=>({id})),PEOPLE,TOPICS,PRACTICES,TIMELINE,OPEN_QUESTIONS,
    GLOSSARY:outline.glossary,SHARED_RESOURCES:source.SHARED_RESOURCES.slice(0,2).map(({title,url})=>({title,url}))}
}
