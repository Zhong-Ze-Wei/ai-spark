import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const read=name=>readFile(new URL('../'+name, import.meta.url),'utf8')
const html=await read('index.html')
const text=html.match(/<script id="edition" type="application\/json">([\s\S]*?)<\/script>/)
assert(text,'Missing offline data')
const data=JSON.parse(text[1])
for(const [k,value] of Object.entries(JSON.parse(await read('src/edition.json')))){
  assert.deepEqual(data[k],value,'Published edition changed: '+k)
}
for(const name of ['banks','notes','shorts','recent','rhythm']){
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
  assert(p.quotes.some(q=>q.text.includes(matches[0].line)))
}
const quotes=[...data.PEOPLE,...data.TOPICS].flatMap(p=>p.quotes)
for(const q of quotes)assert.match(q.time,/^2026-\d{2}-\d{2} \d{2}:\d{2}$/)
for(const [i,row] of data.recent.items.entries()){
  assert.deepEqual(Object.keys(row).sort(),['ask','date','id','lead','more','paragraphs','title'])
  assert(row.title.length>0&&row.paragraphs.length>=2&&row.ask.length>1,'Empty hand-edited note #'+i)
}
assert.equal(data.rhythm.month.reduce((a,b)=>a+b),19500)
assert.equal(data.rhythm.week.reduce((a,b)=>a+b),19500)
assert.equal(data.rhythm.hour.reduce((a,b)=>a+b),19229)
assert(html.includes('少 271 条'))
const tags=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g))
assert.equal(tags.length,2)
for(const [,code] of tags)new Function(code) // Parse only.
assert(!/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/.test(tags[1][1]))
assert(html.includes((await read('src/ink/OFL.txt')).trim()))
console.log('PASS · Offline index · '+quotes.length+' published extracts and sources · '+data.recent.items.length+' new notes')
