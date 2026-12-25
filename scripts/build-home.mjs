import { readFile, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const file = name => new URL('../src/' + name, import.meta.url)
const read = name => readFile(file(name), 'utf8')
const load = async name => JSON.parse(await read(name + '.json'))
const edition = await load('edition')
const banks = await load('banks')
const sketches = await load('sketches')
const stories = await load('shorts')
const notes = await load('notes')
const recent = await load('recent')
const rhythm = await load('rhythm')
const { PEOPLE, TOPICS, PRACTICES, DEBATES } = edition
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
    assert.deepEqual(Object.keys(v).sort(), ['ask', 'cue', 'id', 'name', 'note'])
    assert.match(v.id, /^s_[a-z]+$/)
    assert(!ids.has(v.id) && !names.has(v.name))
    assert(v.name && v.ask.endsWith('？') && v.cue && typeof v.note === 'string')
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
    assert(p?.quotes.some(q => q.text.includes(voice.line)), 'Unmatched excerpt ' + voice.id)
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
    if (name === 'valley.webp') assert.deepEqual([width, height], [1536, 1024])
    if (/^\d/.test(name)) assert(width === height && width >= 1024)
  }
  return 'data:' + type + ';base64,' + b64
}
const plates = await Promise.all([...banks, ...sketches].map((_, i) => asset(i + 1 + '.webp')))
const assets = '@font-face{font-family:Lan;src:url(' + await asset('serif.woff2','font/woff2') + ') format("woff2");font-weight:200 900;font-display:swap}\n' +
  ':root{--face-0:url(' + plates[0] + ')}\n'
// Stream the remaining album after the cover and the interactive reader.
// All images stay inside the offline file. The first painting needn't wait.
const rest = ':root{' + plates.slice(1).map((url,i) => '--face-' + (i + 1) + ':url(' + url + ')').join(';') + '}'
const data = { ...edition, banks, sketches, notes, recent, rhythm, stories, poster: await asset('poster.webp') }
const js = (await Promise.all(['atmosphere.js', 'crossing.js', 'river.js', 'reader.js'].map(read))).join('\n;\n')
assert(!/<\/script/i.test(js))
// A linear edition of the opening scene is still readable without scripting.
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fallback = `<section class="wrap column">
  <h2 id="about">AI 时代最好的学习方式，就是跟人聊。</h2>
  <p>观澜整理了一群人亲手试过的办法。阅读这些摘录无需联网。动画和收藏需要 JavaScript。</p>
  <h2 id="recent">最近聊到</h2>
  <p>手记整理至 ${escape(recent.through)}。依据讨论匿名改写，文末问题由编辑提出。</p>
  ${recent.items.map(d => `<article class="written" id="recent/${d.id}"><h3>${escape(d.title)}</h3>
    <p>${escape(d.date)} · ${escape(d.lead)}</p>
    ${d.paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}
    <p>留给你 · ${escape(d.ask)}</p></article>`).join('')}
  <h2 id="debates">两种想法</h2>
  ${stories.map(d => `<article id="story/${d.id}"><h3>${escape(d.title)}</h3>
    <p>${escape(d.av)}</p><p>${escape(d.bv)}</p></article>`).join('')}
  <h2 id="people">两岸的人</h2>
  ${banks.flatMap(g => g.voices.map(v => `<p id="voice/${v.id}"><b>${escape(PEOPLE.find(p=>p.id===v.id).name)}</b>　“${escape(v.line)}”</p>`)).join('')}
  <h2>河边小像</h2>
  <p>以下用画中物件代称群友。画面为虚构，问题由编辑拟写。</p>
  ${sitters.map(v => `<p id="sketch/${v.id}"><b>${escape(v.name)}</b>　${escape(v.ask)}</p>`).join('')}
  <h2 id="topics">专题</h2>
  <p><a href="topics/">按话题读</a> · <a href="people/">按人物读</a></p>
  <p id="search"><a href="search/">早期档案检索</a></p>
  <p id="saved"><a href="saved/">早期收藏</a></p>
  <p id="shelf"><a href="archive/">早期档案</a> · <a href="resources/">资料架</a></p>
</section>`
const tokens = new Map([
  ['__FALLBACK__', fallback],
  ['/* STYLE */', assets + await read('paper.css')],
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
