import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readingData,publicEdition,readerPayload} from './reading-data.mjs'
import assert from 'node:assert/strict'
const read=name=>readFile(new URL('../'+name, import.meta.url),'utf8')
const html=await read('index.html')
const text=html.match(/<script id="edition" type="application\/json">([\s\S]*?)<\/script>/)
assert(text,'Missing offline data')
const data=JSON.parse(text[1])
const original=await read('src/edition.json')
assert.equal(createHash('sha256').update(original).digest('hex'),'379e8977acb4a196365f35bd6cc680eceaa18c65688e287ce3dbea7143f0189d','The source edition must stay intact')
const source=JSON.parse(original)
const originalBanks=JSON.parse(await read('src/banks.json')),sourceSketches=JSON.parse(await read('src/sketches.json'))
const book=await readingData(source,data.recent,data.stories,data.notes,originalBanks)
const expected={...publicEdition(source,book,data.stories,data.notes,originalBanks),...readerPayload(book,originalBanks,sourceSketches)}
for(const [k,value] of Object.entries(expected))assert.deepEqual(data[k],JSON.parse(JSON.stringify(value)),'Stale book entry '+k)
assert.deepEqual(Object.keys(data).sort(),[...Object.keys(expected),'notes','stories','recent','rhythm','poster'].sort())
for(const p of data.PEOPLE)assert.deepEqual(Object.keys(p).sort(),['id','name','quotes','relatedTopics'])
assert(!/["'](?:handle|bio|msgs|groupId|senderId|wxid|lineNumber|lineId|MODELS_RADAR)["']\s*:/.test(text[1]))
assert(!/(?:@chatroom|wxid_|\/Users\/|file:\/\/|\.sqlite|[\w.-]+@[\w.-]+\.[a-z]+)/i.test(text[1]))
for(const name of ['notes','shorts','recent','rhythm']){
  assert.deepEqual(data[name==='shorts'?'stories':name],JSON.parse(await read('src/'+name+'.json')),'Stale '+name)
}
assert(!/<(?:iframe|video|audio|object|embed)\b|<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(html))
const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
assert.equal((markup.match(/<h1\b/g)||[]).length,1)
assert.equal(data.TOPICS.length,24)
assert.equal(data.PEOPLE.length,28)
assert.equal(data.stories.length,14)
assert.equal(data.PRACTICES.length,12)
const voices=data.banks.flatMap(b=>b.voices)
assert.equal(voices.length,data.PEOPLE.length)
for(const p of data.PEOPLE){
  const matches=voices.filter(v=>v.id===p.id)
  assert.equal(matches.length,1)
  const v=matches[0]
  assert(v.key?p.quotes.some(q=>q.excerpt===v.line&&q.person===p.id):!v.line&&!p.quotes.length)
  assert.equal(book.perspectives[p.id].tag,v.tag)
  assert.equal(book.perspectives[p.id].gift,originalBanks.flatMap(b=>b.voices).find(r=>r.id===p.id).note)
  assert(!Object.hasOwn(v,'note'))
  assert(p.quotes.every(q=>q.speaker===p.name&&['checked','archive'].includes(q.origin)))
}
const sitters=data.sketches.flatMap(group=>group.voices)
assert.equal(sitters.length+voices.length,48)
assert.equal(sourceSketches.flatMap(b=>b.voices).filter(v=>v.note).length,16)
assert(!Object.hasOwn(data,'perspectives'))
assert.equal(data.profiles.p_shudu.kind,'essay')
assert(data.profiles.p_shudu.paragraphs.join('').length>=900)
assert.equal(data.profiles.s_button.kind,'close')
assert.equal(data.profiles.s_envelope.kind,'close')
assert.equal(data.profiles.p_dot.kind,'essay')
assert.equal(data.profiles.p_akiii.kind,'essay')
assert(data.dialogues.some(turns=>turns.includes('s123')&&turns.includes('s125')))
assert(sitters.every(v=>!v.note&&!v.tip&&!v.cue))
assert.equal((html.match(/--cover:url\(data:image\/webp;base64,/g)||[]).length,3)
assert.equal(voices.filter(v=>v.line).length,25)
assert.equal(sourceSketches.flatMap(b=>b.voices).filter(v=>!v.note&&!v.tip&&!v.article).length,4)
assert.equal((html.match(/--face-\d+:url\(data:image\/webp;base64,/g)||[]).length,12)
assert.deepEqual(Object.keys(data.recent).sort(),['featured','items','through'])
assert.equal(data.recent.featured.length,3)
for(const id of data.recent.featured)assert(data.recent.items.some(item=>item.id===id))
for(const guest of sitters)assert(!guest.line&&!guest.quotes&&!guest.speaker)
const quotes=[...data.PEOPLE,...data.TOPICS].flatMap(p=>p.quotes)
for(const q of quotes)assert.match(q.time,/^2026-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2})?$/)
for(const [i,row] of data.recent.items.entries()){
  assert.deepEqual(Object.keys(row).sort(),['ask','date','id','lead','more','paragraphs','title'])
  assert(row.title.length>0&&row.paragraphs.length>=2&&row.ask.length>1,'Empty hand-edited note #'+i)
}
const newText=JSON.stringify([data.sketches,data.recent])
assert(!/(?:@chatroom|wxid_|https?:\/\/|1[3-9]\d{9}|[\w.-]+@[\w.-]+\.[a-z]+|\d{2}:\d{2}:\d{2}|\/Users\/)/i.test(newText),'Unexpected private identifier')
for(const {name} of data.PEOPLE){
  // One public display name consists entirely of punctuation.
  if(/[\p{L}\p{N}]/u.test(name))assert(!newText.includes(name),'Unexpected named attribution in edited notes')
}
for(const q of quotes)if(q.text.length>14)assert(!newText.includes(q.text),'Direct excerpt in edited notes')
assert.equal(data.paths.length,6)
assert(data.paths.every(p=>p.ids.length===6))
assert.equal(Object.keys(data.lessons).length,36)
assert.equal(data.guides.filter(g=>g.file).length,7)
assert.equal(data.guides.filter(g=>g.ref).length,2)
assert.equal(data.guides.length,13)
assert.equal(data.issue.stops.length,5)
assert.equal((markup.match(/class="plain-lesson"/g)||[]).length,36)
for(const [id,lesson] of Object.entries(data.lessons)){
  for(const {key,cut} of lesson.quotes){
    const c=data.citations[key]
    assert(c,'Missing source in '+id)
    assert(!cut||c.text.includes(cut),'Non-contiguous excerpt '+key+' in '+id)
    if(c.origin==='archive')assert(html.includes('href="'+c.route+'"'))
    else assert.equal(c.text,data.verified[key].text)
  }
  assert(lesson.related.every(k=>k!==id))
}
for(const line of Object.values(data.exchanges).flatMap(g=>g.items)){
  assert(!/(?:@|https?:|wxid_|p_[a-z]|\d\d:\d\d)/.test(line.text||line.note))
}
assert(!/id="workbook"|blank-pdf|data:application\/pdf|七张空表/.test(html))
const manuals=data.guides.filter(g=>g.product)
assert.deepEqual(manuals.map(g=>g.id),['P01','P02','P03','P04','P05'])
assert.equal(new Set(data.guides.filter(g=>g.file).map(g=>g.file)).size,7)
for(const g of manuals){
  assert(g.file&&g.subject&&g.label)
  assert(html.includes('href="https://www.zz-home.site/ai-spark/materials/'+g.file+'" download'))
}
assert.equal(data.rhythm.month.reduce((a,b)=>a+b),19500)
assert.equal(data.rhythm.week.reduce((a,b)=>a+b),19500)
assert.equal(data.rhythm.hour.reduce((a,b)=>a+b),19229)
assert(html.includes('少 271 条'))
assert.equal(data.rhythm.current.through,data.recent.through)
for (const [key,n] of Object.entries({month:6,week:25,hour:24})) {
  const values=data.rhythm.current[key]
  assert.equal(values.length,n)
  assert(values.every(v=>Number.isSafeInteger(v)&&v>=0))
  assert.equal(values.reduce((a,b)=>a+b,0),25170)
}
assert.equal(data.rhythm.current.hour[16],Math.max(...data.rhythm.current.hour))
assert(html.indexOf('id="portrait-plates"')>html.indexOf('function animateCrossing'))
assert(html.indexOf('function animateCrossing')<html.length*.5,'Reader blocked by album')
const tags=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g))
assert.equal(tags.length,2)
for(const [,code] of tags)new Function(code) // Parse only.
assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/.test(tags[1][1]))
assert(html.includes((await read('src/ink/OFL.txt')).trim()))
console.log('PASS · 6 paths, 36 readings, 48 portraits, 13 guides including 5 membership PDFs · '+Object.keys(data.citations).length+' source references · '+data.recent.items.length+' recent notes')
