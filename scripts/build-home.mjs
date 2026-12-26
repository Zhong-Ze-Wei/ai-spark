import { readFile, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { readingData, publicEdition, readerPayload } from './reading-data.mjs'

const file = name => new URL('../src/' + name, import.meta.url)
const read = name => readFile(file(name), 'utf8')
const load = async name => JSON.parse(await read(name + '.json'))
const source = await load('edition')
const banks = await load('banks')
const sketches = await load('sketches')
const stories = await load('shorts')
const notes = await load('notes')
const recent = await load('recent')
const rhythm = await load('rhythm')
const book = await readingData(source, recent, stories, notes, banks)
const edition = publicEdition(source, book, stories, notes, banks)
const { DEBATES } = source
const { PEOPLE, TOPICS, PRACTICES } = edition
const names = new Set(PEOPLE.map(p => p.name))
const ids = new Set()
for (const entry of [...PEOPLE, ...TOPICS, ...DEBATES, ...PRACTICES, ...recent.items]) {
  assert.match(entry.id, /^(?:p_[a-z0-9_]+|T\d+|D\d+|PR\d+|R\d+)$/)
  assert(!ids.has(entry.id), 'Repeated key ' + entry.id)
  ids.add(entry.id)
}
// Anonymous drawings have editorial object names and questions, never a
// transcript speaker ID. Keep this public schema narrow, including in JSON.
const sitters = sketches.flatMap(g => g.voices)
for (const group of sketches) {
  assert.deepEqual(Object.keys(group).sort(), ['deck', 'read', 'title', 'voices'])
  assert.equal(group.voices.length, 4)
  assert(recent.items.some(n => n.id === group.read))
  for (const v of group.voices) {
    assert.deepEqual(Object.keys(v).sort(), ['article', 'ask', 'cue', 'id', 'name', 'note', 'tag', 'tip'])
    assert.match(v.id, /^s_[a-z]+$/)
    assert(!ids.has(v.id) && !names.has(v.name))
    assert(v.name && v.ask.endsWith('？') && v.cue && typeof v.note === 'string')
    assert(v.tag && (v.note ? v.tip && book.lessons[v.article] : !v.tip && !v.article))
    ids.add(v.id)
    names.add(v.name)
  }
}
const contributors = new Set()
for (const group of banks) {
  assert(ids.has(group.read))
  assert.equal(group.voices.length, 4)
  for (const voice of group.voices) {
    const p = PEOPLE.find(p => p.id === voice.id)
    assert(p && (voice.key ? p.quotes.some(q => q.text.includes(voice.line)) : !p.quotes.length), 'Unmatched excerpt ' + voice.id)
    assert(!contributors.has(voice.id))
    contributors.add(voice.id)
  }
}
assert.equal(contributors.size, PEOPLE.length)
for (const row of [...TOPICS, ...PRACTICES]) assert(notes[row.id]?.title)
for (const topic of TOPICS) for (const quote of topic.quotes) assert(PEOPLE.some(p => p.name === quote.speaker))
for (const person of PEOPLE) for (const key of person.relatedTopics) assert(ids.has(key))
for (const item of [...stories, ...recent.items]) for (const key of item.more) assert(ids.has(key))
assert.deepEqual(stories.map(s => s.id).sort(), DEBATES.map(d => d.id).sort())
for (const story of stories) assert.equal(story.date, DEBATES.find(d => d.id === story.id).date)
for (const row of [...edition.SHARED_RESOURCES, ...PRACTICES]) {
  if (row.url || row.link) assert.equal(new URL(row.url || row.link).protocol, 'https:')
}

// Keep the source and the offline file self-contained. Asset inputs are
// canonical base64 WebP sheets or an OFL WOFF2 subset. No network fetches.
async function asset(name, type = 'image/webp') {
  const b64 = (await read('ink/' + name + '.b64')).trim()
  const bytes = Buffer.from(b64, 'base64')
  assert.equal(bytes.toString('base64'), b64, 'Malformed ' + name)
  const tag = (a, b) => bytes.toString('ascii', a, b)
  if (type === 'font/woff2') {
    assert.equal(tag(0, 4), 'wOF2')
    assert.equal(bytes.readUInt32BE(8), bytes.length)
  } else {
    assert.equal(tag(0, 4), 'RIFF')
    assert.equal(tag(8, 12), 'WEBP')
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
    assert.equal(tag(12, 16), 'VP8 ')
    const width = bytes.readUInt16LE(26) & 16383, height = bytes.readUInt16LE(28) & 16383
    if (/^P\d\d\./.test(name)) assert.deepEqual([width,height],[640,906])
    if (name === 'valley.webp') assert.deepEqual([width, height], [1536, 1024])
    if (/^\d/.test(name)) assert(width === height && width >= 1024)
  }
  return 'data:' + type + ';base64,' + b64
}
const plates = await Promise.all([...banks, ...sketches].map((_, i) => asset(i + 1 + '.webp')))
const covers = await Promise.all(['P01','P04','P03'].map(async id=>
  `.gl-shelf [data-guide="${id}"]{--cover:url(${await asset(id+'.webp')});--ratio:640/906}`))
const assets = '@font-face{font-family:Lan;src:url(' + await asset('serif.woff2','font/woff2') + ') format("woff2");font-weight:200 900;font-display:swap}\n' +
  ':root{--face-0:url(' + plates[0] + ')}\n'+covers.join('\n')+'\n'
// Stream the remaining album after the cover and the interactive reader.
// All images stay inside the offline file. The first painting needn't wait.
const rest = ':root{' + plates.slice(1).map((url,i) => '--face-' + (i + 1) + ':url(' + url + ')').join(';') + '}'
const data = { ...edition, ...readerPayload(book,banks,sketches), notes, recent, rhythm, stories, poster: await asset('poster.webp') }
const js = (await Promise.all(['atmosphere.js', 'crossing.js', 'river.js', 'experiments.js', 'reading.js', 'reader.js'].map(read))).join('\n;\n')
assert(!/<\/script/i.test(js))
// Readers without JS get the same conclusions, attribution, worked examples
// and source links. The earlier notes have their own anchors below the lessons.
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function sourceRows(id,l){
  const keys=id==='R05'?book.issue.records.map(key=>({key})):l.quotes
  const items=keys.map(({key,cut})=>({...book.citations[key],cut,key})).sort((a,b)=>a.time.localeCompare(b.time))
  return items.map(v=>{
    const text=v.origin==='archive'&&v.cut?v.cut:v.excerpt||v.text
    const name=v.origin==='archive'?`<a href="${v.route}">${escape(v.speaker)} · ${v.key}</a>`:escape(v.speaker)
    return `<p>${v.time} ${name} · “${escape(text)}”${v.context?' · '+escape(v.context):''}</p>`
  }).join('')
}
const href=id=>({R:'recent',D:'story',T:'topic'})[id[0]]+'/'+id
const fallback = `<section class="wrap column">
  <h2 id="about">AI 时代最好的学习方式，就是跟人聊。</h2>
  <p>观澜整理了一群人亲手试过的办法。阅读这些摘录无需联网。动画和收藏需要 JavaScript。</p>
  <h2 id="read">沿河读下去</h2>
  <p>先读结论和编者举例，再看日期下的节选。不同日子的发言按同一话题编排，未必互为回复。甲乙丙丁只在各自的话题里有效。</p>
  <ol>${book.issue.stops.map(s=>`<li><a href="#${href(s.id)}">${escape(s.label)} · ${escape(s.intro)}</a></li>`).join('')}</ol>
  ${book.paths.map(path=>`<section id="path/${path.id}"><h2>${escape(path.title)}</h2>
    ${path.ids.map(id=>{
      const l=book.lessons[id]
      const t=[...recent.items,...stories].find(q=>q.id===id)||notes[id]
      return `<section class="plain-lesson" id="${href(id)}"><h3>${escape(id==='R05'?book.issue.title:t.title)}</h3>
        <p><b>${escape(l.answer)}</b></p><p>${escape(l.scene)}</p>
        <p>${escape(l.insight)}</p><p>举个例子 · ${l.example.map(escape).join(' ')}</p>
        <p>${escape(l.limit)}</p><p>可以试试 · ${escape(l.kit)}</p>
        ${id==='R05'?'<p>编者算例 · 三份稿子各写 10 分钟，各审 15 分钟。每写好一份就开审。一个助手挨着写，或三个助手同时写，都要到第 55 分钟才能审完。</p>':''}
        <h4 id="${href(id)}/voices">群内选录</h4>${sourceRows(id,l)}
        ${(book.exchanges[id==='R18'?'R05':id]?.items||[]).map(v=>`<p>${v.day} 群友${v.by} · ${v.text?'“'+escape(v.text)+'”':'转述 · '+escape(v.note)}</p>`).join('')}
        <p>${(id==='R05'?book.issue.refs:l.refs).map(key=>`<a href="${escape(book.references[key][2])}">${escape(book.references[key][0])}</a>`).join(' · ')}</p></section>`
    }).join('')}</section>`).join('')}
  <h2 id="tools">会员教程</h2>
  <ul>${book.guides.filter(g=>g.product).map(g=>{
    const url='https://www.zz-home.site/ai-spark/materials/'+g.file
    return `<li>${escape(g.product)} · ${escape(g.subject)} · ${escape(g.label)} · ${g.pages} 页
      <a href="${url}" target="_blank" rel="noopener noreferrer">打开 PDF</a> · <a href="${url}" download>下载</a></li>`
  }).join('')}</ul>
  <h2 id="shelf">资料导读</h2>
  ${book.guides.map(g=>`<h3 id="guide/${g.id}">${escape(g.title)} · 第 ${g.at} 页</h3><p>${escape(g.lead)}</p><p>${escape(g.kit)}</p>
    <p>${escape(g.limit)} ${g.file?`<a href="https://www.zz-home.site/ai-spark/materials/${g.file}">查看公开 PDF</a>`:g.ref?`<a href="${book.references[g.ref][2]}">作者发布页</a>`:''}</p>`).join('')}
  <h2 id="recent">最近聊到</h2>
  <p>手记整理至 ${escape(recent.through)}。依据讨论匿名改写，文末问题由编辑提出。</p>
  ${recent.items.map(d => `<article class="written" id="notes/${d.id}"><h3>${escape(d.title)}</h3>
    <p>${escape(d.date)} · ${escape(d.lead)}</p>
    ${d.paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}
    <p>留给你 · ${escape(d.ask)}</p></article>`).join('')}
  <h2 id="debates">两种想法</h2>
  ${stories.map(d => `<article id="notes/${d.id}"><h3>${escape(d.title)}</h3>
    <p>${escape(d.av)}</p><p>${escape(d.bv)}</p></article>`).join('')}
  <h2 id="people">群友画像</h2>
  <p>AI 分别阅读每位群友的发言及上下文。以下小像以物品代称。</p>
  ${[...PEOPLE,...sitters].map(p=>{
    const profile=book.profiles[p.id]
    const quotes=(p.quotes||[]).filter(q=>!p.quotes.some(v=>
      q.time.slice(0,16)===v.time.slice(0,16)&&v.excerpt.length>q.excerpt.length&&v.excerpt.includes(q.excerpt)))
    return `<section id="${p.id.startsWith('s_')?'sketch':'voice'}/${p.id}"><h3>${escape(p.name)} · ${escape(profile.title)}</h3>
      ${profile.paragraphs.map(t=>`<p>${escape(t)}</p>`).join('')}
      ${quotes.length?`<details><summary>读原话</summary>${quotes.map(s=>`<p>${escape(s.time)}　${escape(/^“.*”$/s.test(s.excerpt)?s.excerpt:'“'+s.excerpt+'”')}</p>`).join('')}</details>`:''}
      </section>`
  }).join('')}
  <h2 id="topics">专题</h2>
  <p><a href="topics/">按话题读</a> · <a href="people/">按人物读</a></p>
  <p id="search"><a href="search/">早期档案检索</a></p>
  <p id="saved"><a href="saved/">早期收藏</a></p>
  <p id="archive"><a href="archive/">早期档案</a> · <a href="resources/">资料架</a></p>
</section>`
const tokens = new Map([
  ['__FALLBACK__', fallback.replace(/^[ \t]+$/gm, '')],
  ['/* STYLE */', assets + await read('paper.css') + '\n' + await read('reading.css') + '\n' + await read('portraits.css')],
  ['/* OTHER PORTRAITS */', rest],
  ['__LAND__', await asset('valley.webp')],
  ['__DATA__', JSON.stringify(data).replaceAll('<', '\\u003c')],
  ['/* SOURCE */', js],
  ['__LICENSE__', await read('ink/OFL.txt')]
])
let html = await read('home.html')
for (const [token, replacement] of tokens) {
  assert.equal(html.split(token).length, 2, 'Bad template placeholder ' + token)
  html = html.replace(token, () => replacement)
}
await writeFile(file('../index.html'), html)
console.log('Standalone edition · ' + Buffer.byteLength(html).toLocaleString('en') + ' bytes · ' +
  (contributors.size + sitters.length) + ' portraits · ' + stories.length + ' debates · ' + recent.items.length + ' recent notes')
