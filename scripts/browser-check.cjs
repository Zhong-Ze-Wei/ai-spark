/* Run with Playwright available. By default, fulfill site requests from the checkout. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.argv[2] || 'https://guanlan.test/';
const root = path.resolve(__dirname, '..');
const edition = require('../src/edition.json');
const banks = require('../src/banks.json');
const recent = require('../src/recent.json');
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
  const portraits=new Set();
  for(const [i,g] of banks.entries()){
    assert.equal(await page.locator('#issue').textContent(),g.title);
    for(let pair=0;pair<2;pair++){
      for(const [j,selector] of ['#west','#east'].entries()){
        const p=g.voices[pair*2+j];
        assert.equal(await page.locator(selector).getAttribute('href'),'#voice/'+p.id);
        assert((await page.locator(selector).innerText()).includes(p.line));
        portraits.add(p.id);
      }
      await page.locator('#voices').click();
    }
    assert.equal(await page.locator('#number').innerText(),String(i+1).padStart(2,'0')+' / 07');
    await page.locator('#next').click();
  }
  assert.equal(portraits.size,edition.PEOPLE.length);
  await page.locator('#west').click();
  await page.locator('.portrait').waitFor();
  await page.locator('[data-act="save"]').click();
  const id=banks[0].voices[0].id;
  assert((await page.evaluate(()=>JSON.parse(localStorage.aispark_saved_v2))).includes(id));
  await page.locator('.brand').click();
  await page.locator('#readnow').click();
  await page.locator('.valley').waitFor();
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
  await page.locator('.saved-item button').first().click();
  assert.equal(await page.locator('.saved-item').count(),1);
  await page.keyboard.press('/');
  await page.locator('#query').fill('机器都不用找了');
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

  for(const [path,items] of Object.entries({voice:edition.PEOPLE,topic:edition.TOPICS,story:edition.DEBATES,method:edition.PRACTICES,recent:recent.items})){
    for(const item of items){
      await page.goto(base+'#'+path+'/'+item.id);
      await page.locator('article [data-act="save"][data-id="'+item.id+'"]').waitFor();
      assert.equal(await page.locator('h1:visible').count(),1);
      if(item.quotes) assert.deepEqual(await page.locator('article blockquote').allTextContents(),item.quotes.map(q=>q.text));
    }
  }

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
  await page.locator('#page a[href="#topic/T01"]').waitFor();

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['', '#story/D02','#people','#topic/T05','#voice/p_longnick','#shelf','#about','#skills','#timeline','#saved','#search','topics/', 'categories/workflow/', 'topics/t19/', 'topics/t16/analysis/', 'people/p01/', 'sources/s80/', 'skills/', 'community/', 'practice/', 'search/?q=AI']) {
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
  assert.equal(await noJsPage.locator('noscript article').count(),14);
  await noJsPage.goto(base + 'topics/t19/analysis/');
  assert((await noJsPage.locator('main').innerText()).includes('写代码省下的时间'));
  await noJsContext.close();
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('PASS: 28 portraits, all articles, weather, saved export, 38 archived topics, reading/source navigation, search, legacy links, saved items, copy, themes, mobile widths, QR expiry, and no-JS reading.');
})().catch(error => { console.error(error); process.exit(1); });
