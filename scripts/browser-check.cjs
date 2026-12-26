/* Run with Playwright available. By default, fulfill site requests from the checkout. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.argv[2] || 'https://guanlan.test/';
const root = path.resolve(__dirname, '..');
const edition = JSON.parse(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="edition"[^>]*>(.*?)<\/script>/s)[1]);
const banks = require('../src/banks.json');
const recent = require('../src/recent.json');
const sketches = require('../src/sketches.json');
const objects = sketches.flatMap(g=>g.voices);
async function contextFor(browser, options={}) {
  const context = await browser.newContext(options);
  if (process.argv[2]) return context;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin) return route.abort();
    const rel = url.pathname + (url.pathname.endsWith('/') ? 'index.html' : '');
    const file = path.resolve(root, '.' + decodeURIComponent(rel));
    if (!file.startsWith(root+path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
    await route.fulfill({path:file});
  });
  return context;
}
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/data.json'), 'utf8'));

(async () => {
  const browser = await chromium.launch();
  const context = await contextFor(browser, { viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read','clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(base);
  page.setDefaultTimeout(7500);
  assert.equal(await page.locator('h1:visible').count(), 1);
  assert.equal(await page.locator('video').count(), 0);
  await page.locator('#play').click();
  assert.equal(await page.locator('#play').getAttribute('data-state'), 'paused');
  const weather = new Set();
  for(let i=0; i<4; i++){
    weather.add(await page.locator('#hour').textContent());
    await page.locator('#change-hour').click();
  }
  assert.equal(weather.size,4);
  await page.locator('#launch').click();
  await page.locator('#letter a').waitFor();
  await page.keyboard.press('Escape');
  assert(await page.locator('#letter').isHidden());
  assert.equal(await page.locator('#issue').textContent(),edition.issue.title);
  assert.equal(await page.locator('#readnow').getAttribute('href'),'#recent/R05');
  assert.equal(await page.locator('#east').getAttribute('href'),'#recent/R05/voices');
  await page.locator('#next').click();
  const portraits=new Set();
  for(const [i,g] of [...banks,...sketches].entries()){
    assert.equal(await page.locator('#issue').textContent(),g.title);
    for(let pair=0;pair<2;pair++){
      for(const [j,selector] of ['#west','#east'].entries()){
        const p=g.voices[pair*2+j];
        assert.equal(await page.locator(selector).getAttribute('href'),(p.ask?'#sketch/':'#voice/')+p.id);
        assert.equal(await page.locator(selector+' .say').textContent(),p.line?'“'+p.line+'”':edition.profiles[p.id].title);
        assert.equal(await page.locator(selector+' time').count(),p.line?1:0);
        portraits.add(p.id);
      }
      await page.locator('#voices').click();
    }
    assert.equal(await page.locator('#number').innerText(),String(i+1).padStart(2,'0')+' / '+(banks.length+sketches.length));
    await page.locator('#next').click();
  }
  assert.equal(portraits.size,edition.PEOPLE.length+objects.length);
  assert(page.url().endsWith('#bank/1/1'));
  // The water delivers every published voice or reading title.
  const letters=await page.evaluate(()=>{
    const picks=[];
    for(let i=0;i<48;i++){
      document.getElementById('launch').click();
      const a=document.querySelector('#letter a');
      picks.push([a.hash,a.textContent]);
    }
    document.querySelector('[data-act="close-letter"]').click();
    return picks;
  });
  assert.equal(new Set(letters.map(([link])=>link)).size,portraits.size);
  for(const [link,text] of letters){
    assert(portraits.has(link.split('/')[1]));
    if(link.startsWith('#sketch/')){
      const profile=edition.profiles[link.split('/')[1]]
      assert(text.includes(profile.title)&&text.includes(['quiet','unmatched'].includes(profile.kind)?'河边小像':'AI 解读'))
    }
  }
  await page.locator('#west').click();
  await page.locator('.gl-open').waitFor();
  await page.locator('[data-act="save"]').click();
  const id=banks[0].voices[0].id;
  assert((await page.evaluate(()=>JSON.parse(localStorage.aispark_saved_v2))).includes(id));
  await page.locator('.brand').click();
  await page.locator('#next').click();
  await page.locator('#readnow').click();
  await page.locator('.reading').waitFor();
  await page.locator('[data-act="copy"]').click();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),base+'#story/D02');
  await page.locator('[data-act="save"]').click();
  await page.goto(base+'#saved');
  await page.locator('#saved-list').waitFor();
  assert.equal(await page.locator('.saved-item').count(),2);
  const [download] = await Promise.all([page.waitForEvent('download'),page.locator('[data-act="download"]').click()]);
  assert.equal(download.suggestedFilename(),'观澜-我的收藏.md');
  const markdown=fs.readFileSync(await download.path(),'utf8');
  assert(markdown.includes('#story/D02')&&markdown.includes('#voice/'+id));
  for(const para of edition.profiles[id].paragraphs)assert(markdown.includes(para));
  await page.locator('.saved-item button').first().click();
  assert.equal(await page.locator('.saved-item').count(),1);
  await page.keyboard.press('/');
  await page.locator('#query').fill('都不用去找机器了');
  assert(await page.locator('#found a[href="#voice/'+id+'"]').count()>0);
  await page.locator('#query').fill('<img src=x onerror=alert(1)>');
  assert.equal(await page.locator('#found img').count(),0);
  assert((await page.locator('#matches').innerText()).includes('没有找到'));
  await page.locator('#menu-toggle').click();
  await page.locator('[data-act="theme"]').click();
  assert(await page.locator('html').evaluate(el=>el.classList.contains('dark')));
  await page.reload();
  assert(await page.locator('html').evaluate(el=>el.classList.contains('dark')));
  await page.locator('#menu-toggle').click();
  await page.locator('[data-act="theme"]').click();
  await page.locator('#menu a[href="#about"]').click();
  await page.locator('[data-act="poster"]').click();
  await page.locator('#poster[open] img').waitFor();
  await page.keyboard.press('Escape');
  assert(await page.locator('#poster').isHidden());

  for(const [path,items] of Object.entries({voice:edition.PEOPLE,sketch:objects,topic:edition.TOPICS,story:edition.stories,method:edition.PRACTICES,recent:recent.items,guide:edition.guides})){
    for(const item of items){
      await page.goto(base+'#'+path+'/'+item.id);
      await page.locator('article [data-act="save"][data-id="'+item.id+'"]').waitFor();
      assert.equal(await page.locator('h1:visible').count(),1);
      if(path==='sketch'){
        assert.equal(await page.locator('article blockquote').count(),0);
        assert.equal(await page.locator('.drawing h1').textContent(),item.name);
        assert.equal(await page.locator('.gl-pull,.gl-sources').count(),0);
      }
      const blocks=await page.locator('article blockquote:not(.gl-chat blockquote)').allTextContents();
      if(path==='voice'||path==='sketch'){
        const profile=edition.profiles[item.id]
        assert.equal(await page.locator('.gl-open h1').textContent(),item.name)
        assert.equal(await page.locator('.gl-open p').textContent(),profile.title)
        assert.deepEqual(await page.locator('.gl-essay>p').allTextContents(),profile.paragraphs)
        assert.equal(await page.locator('.gl-ferry').count(),1)
        const follow=await page.locator('.gl-take').evaluateAll(nodes=>nodes.map(a=>a.hash))
        assert.deepEqual(follow,profile.read?['#'+({R:'recent/',D:'story/',T:'topic/'})[profile.read[0]]+profile.read]:[])
        assert.equal(await page.locator('.gl-sources[open],.gl-pull[open]').count(),0)
      }
      if(path==='voice'){
        const evidence=item.quotes.filter(q=>!item.quotes.some(v=>
          q.time.slice(0,16)===v.time.slice(0,16)&&v.excerpt!==q.excerpt&&v.excerpt.includes(q.excerpt)))
          .sort((a,b)=>a.time.localeCompare(b.time))
        const pull=edition.profiles[item.id].pull
        const chosen=pull&&edition.citations[pull.key].excerpt
        assert.deepEqual(blocks,evidence.filter(q=>q.excerpt!==chosen).map(q=>q.excerpt))
        const excerpt=await page.locator('.gl-pull summary span').allTextContents()
        if(chosen){
          assert.deepEqual(excerpt,[/^“.*”$/s.test(chosen)?chosen:'“'+chosen+'”'])
          assert.equal(await page.locator('.gl-pull').evaluate(el=>el.previousElementSibling.textContent),edition.profiles[item.id].paragraphs[pull.after-1])
          await page.locator('.gl-pull summary').click()
          assert(await page.locator('.gl-pull time').first().isVisible())
          const turns=edition.dialogues.find(group=>group.includes(pull.key))||[]
          assert.deepEqual(await page.locator('.gl-chat blockquote').allTextContents(),turns.map(k=>edition.citations[k].excerpt))
          assert.deepEqual(await page.locator('.gl-chat li .inklink').evaluateAll(nodes=>nodes.map(n=>n.hash)),
            turns.filter(k=>edition.citations[k].person!==item.id).map(k=>'#voice/'+edition.citations[k].person))
          await page.locator('.gl-pull summary').click()
        }else assert.equal(excerpt.length,0)
        const cited=await page.locator('.gl-sources time,.gl-pull>div>time,.gl-here time').evaluateAll(nodes=>nodes.map(n=>n.dateTime).sort())
        assert.deepEqual(cited,evidence.map(e=>e.time.replace(' ','T')).sort())
      }
      if(edition.lessons[item.id]){
        const l=edition.lessons[item.id],g=edition.exchanges[item.id==='R18'?'R05':item.id];
        const expected=item.id==='R05'?edition.issue.records.map(key=>({key})):l.quotes;
        for(const {key,cut} of expected)assert(blocks.some(t=>t.length>0&&edition.citations[key].text.includes(t)&&(!cut||t===cut)),item.id+' source '+key);
        for(const v of g?.items??[])if(v.text)assert(blocks.includes(v.text),item.id+' missing anonymous extract');
        assert.equal(blocks.length,expected.length+(g?.items.filter(v=>v.text).length||0),item.id+' unexpected attribution');
      }else if(path==='topic')assert.deepEqual(blocks,item.quotes.map(q=>q.excerpt));
    }
  }

  for(const [key,n] of [['people',48],['speakers',28],['sketches',20]]){
    await page.goto(base+'#'+key);
    await page.locator('.album a[aria-current="page"][href="#'+key+'"]').waitFor();
    assert.equal(await page.locator('.people-chapter .tile').count(),n);
    const pictures=await page.locator('.people-chapter .face').evaluateAll(nodes=>
      nodes.filter(el=>getComputedStyle(el,'::before').backgroundImage.startsWith('url("data:image/webp')).length);
    assert.equal(pictures,n);
  }
  for(const [i,s] of sketches.entries()){
    await page.goto(base+'#recent/'+s.read);
    await page.locator('.closing a[href="#bank/'+(banks.length+i+1)+'/1"]').click();
    await page.locator('#cover').waitFor();
    assert.equal(await page.locator('#issue').innerText().then(t=>t.replaceAll('\n','')),s.title);
    assert(page.url().endsWith('#bank/'+(banks.length+i+1)+'/1'));
    await page.locator('#voices').click();
    await page.reload();
    assert.equal(await page.locator('#east').getAttribute('href'),'#sketch/'+s.voices[3].id);
    await page.locator('#actor-e').click();
    await page.locator('.drawing .gl-sign .more').click();
    await page.locator('#readnow').click();
    await page.locator('article.reading').waitFor();
    assert(page.url().endsWith('#recent/'+s.read));
  }
  await page.goto(base+'#overview');
  assert.equal(await page.locator('#number').textContent(),'本期');
  await page.goto(base+'#timeline');
  const totals=await page.locator('.bars').evaluateAll(bars=>bars.map(bar=>
    [...bar.querySelectorAll('b')].reduce((total,node)=>total+Number(node.textContent.replaceAll(',','')),0)));
  assert.deepEqual(totals,[25170,25170,25170,19500,19500,19229]);

  await require('./reading-check.cjs')(page,base,edition);
  const touchContext=await contextFor(browser,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const mobile=await touchContext.newPage();
  mobile.on('pageerror',e=>errors.push(String(e)));
  await mobile.goto(base);
  await mobile.evaluate(()=>document.fonts.ready);
  const input=await touchContext.newCDPSession(mobile);
  const stage=await mobile.locator('.stage').boundingBox();
  const swipe=async (x,y,dx,dy)=>{
    const at=t=>[{x:stage.x+(x+dx*t)*stage.width,y:stage.y+(y+dy*t)*stage.height,id:1}];
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:at(0)});
    for(let i=1;i<=8;i++)await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:at(i/8)});
    await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  assert.equal(await mobile.locator('#play').getAttribute('data-state'),'paused');
  await swipe(.67,.32,-.49,.03);
  await mobile.waitForURL(base+'#bank/1/1');
  await swipe(.67,.32,-.49,.03);
  await mobile.waitForURL(base+'#bank/2/1');
  await swipe(.24,.28,.47,-.02);
  await mobile.waitForURL(base+'#bank/1/1');
  await mobile.locator('#cover').waitFor();
  await swipe(.64,.41,.01,-.78);
  await mobile.waitForFunction(()=>scrollY>50);
  assert.equal(await mobile.locator('#number').textContent(),'01 / 12');
  await touchContext.close();

  for (const topic of data.topics) {
    const response = await page.goto(base + 'topics/' + topic.id + '/');
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.getByRole('link', { name: '为什么这样整理 →' }).count(), 1);
    assert.equal(await page.locator('.voice').count() > 0, true);
  }
  await page.goto(base + 'topics/t19/');
  await page.getByRole('link', { name: '为什么这样整理 →' }).click();
  assert(page.url().endsWith('/topics/t19/analysis/'));
  assert.equal(await page.locator('.prose').first().locator('section').count(), 3);
  await page.getByRole('button', { name: '收藏这篇', exact: true }).click();
  await page.goto(base + 'saved/');
  assert.equal(await page.locator('#saved-list li').count(), 1);
  await page.locator('#saved-list a').click();
  assert(page.url().endsWith('/topics/t19/'));
  await page.getByRole('button', { name: '复制链接' }).click();
  await page.waitForFunction(() => document.querySelector('[data-copy-link]').textContent === '链接已复制');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), page.url());

  await page.goto(base + 'search/?q=' + encodeURIComponent('99'));
  assert(await page.locator('#search-results li').count() > 0);
  assert((await page.locator('#search-results').innerText()).includes('99'));
  await page.locator('#search-input').fill('不存在的词123zzz');
  await page.locator('#search-form button').click();
  assert((await page.locator('#search-count').innerText()).includes('没有找到'));
  await page.goto(base + '#source/s43');
  await page.waitForURL('**/sources/s43/');
  assert.equal(await page.locator('blockquote').innerText(), data.sources.find(s => s.id === 's43').text);
  await page.goto(base + '#read');
  await page.locator('#page a[href="#topic/T05"]').waitFor();

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['', '#story/D02','#people','#bank/10/2','#sketches','#sketch/s_marble','#recent/R01','#topic/T05','#voice/p_longnick','#shelf','#about','#skills','#timeline','#saved','#search','topics/', 'categories/workflow/', 'topics/t19/', 'topics/t16/analysis/', 'people/p01/', 'sources/s80/', 'skills/', 'community/', 'practice/', 'search/?q=AI']) {
      await page.goto(base + route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      assert.equal(overflow, false, `${width}px overflow: ${route}`);
    }
  }
  const expiredContext = await contextFor(browser);
  await expiredContext.addInitScript(() => {
    const NativeDate = Date;
    window.Date = class extends NativeDate { constructor(...args) { super(...(args.length ? args : ['2026-10-02T00:00:00Z'])); } static now() { return new NativeDate('2026-10-02T00:00:00Z').getTime(); } };
  });
  const expiredPage = await expiredContext.newPage();
  await expiredPage.goto(base + 'join/');
  assert.equal(await expiredPage.locator('main [data-qr-expired]').isVisible(), true);
  assert.equal(await expiredPage.locator('main [data-qr-current]').isVisible(), false);
  await expiredContext.close();

  const noJsContext = await contextFor(browser, { javaScriptEnabled:false });
  const noJsPage = await noJsContext.newPage();
  await noJsPage.goto(base);
  assert.equal(await noJsPage.locator('noscript .plain-lesson').count(),36);
  assert.equal(await noJsPage.locator('noscript [id^="sheet/"]').count(),0);
  assert.equal(await noJsPage.locator('noscript #tools+ul a[download]').count(),5);
  assert.equal(await noJsPage.locator('noscript #tools+ul a[target="_blank"]').count(),5);
  assert.equal(await noJsPage.locator('noscript [id^="guide/"]').count(),13);
  assert.equal(await noJsPage.locator('noscript article').count(),14+recent.items.length);
  assert.equal(await noJsPage.locator('noscript [id^="sketch/"]').count(),objects.length);
  assert.equal(await noJsPage.locator('noscript [id^="voice/"]').count(),edition.PEOPLE.length);
  for(const [id,p] of Object.entries(edition.profiles)){
    assert.deepEqual(await noJsPage.locator('noscript section[id$="/'+id+'"]>p').allTextContents(),p.paragraphs)
  }
  await noJsPage.goto(base + 'topics/t19/analysis/');
  assert((await noJsPage.locator('main').innerText()).includes('写代码省下的时间'));
  await noJsContext.close();
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS: 48 portraits and notes on the water, all articles, weather, saved export, 38 archived topics, reading/source navigation, search, legacy links, saved items, copy, themes, mobile widths, QR expiry, and no-JS reading.');
})().catch(error => { console.error(error); process.exit(1); });
