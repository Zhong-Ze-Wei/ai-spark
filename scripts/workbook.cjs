// Optional regeneration with Playwright available. The ordinary static build
// uses the checked PDF, just as it uses the checked paintings and type subset.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../src')
const paths=require('../src/paths.json')
const issue=require('../src/issue.json')
const forms=[{id:'review',tool:'五行交接单',fields:issue.form},...paths]
const prompts=[
 ['给下一位看稿的人','把最需要他判断的那一处圈出来。'],
 ['从接到要求写到真正交出去','算等待时，把同时发生的事画在同一条线上。'],
 ['请没参与制作的人试一遍','写得出什么情况必须失败，才知道这条检查有没有用。'],
 ['合上之前的对话再看一次','对方能说出第一步，就少一轮来回确认。'],
 ['动笔前，先想一个具体的人','如果他只来得及读一句，你最想留下哪一句？'],
 ['挑一件已经做过的事重新做一次','记下失败和重来，别只看最后一次有多快。'],
 ['先写自己的预判，再去看答案','过两天换个样本，试试能不能独立判断。']
]
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const art=`<svg aria-hidden="true" viewBox="0 0 172 107">
  <circle cx="128" cy="32" r="25" fill="#fae5ce"/>
  ${Array.from({length:12},(_,i)=>`<path d="M3 ${75+i*1.5}Q34 ${92+i*1.5} 83 ${73+i*1.6}T170 ${68+i*2.8}" stroke="#487a91" stroke-opacity=".38" fill="none" stroke-width=".8"/>`).join('')}
  <path d="M43 52L138 19 81 66 66 50Z" fill="#dc461c"/><path d="M66 50L138 19 74 51 78 62Z" fill="#9a3016"/><path d="M74 51L138 19 94 58Z" fill="#f0652a"/></svg>`
const book=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>观澜 · 七张工作表</title>
<style>
@font-face{font-family:Lan;src:url(data:font/woff2;base64,${process.env.WORKBOOK_FONT?fs.readFileSync(process.env.WORKBOOK_FONT).toString('base64'):fs.readFileSync(path.join(root,"ink/serif.woff2.b64"),"utf8").trim()}) format("woff2");font-weight:500}
@page{size:A4;margin:0}*{box-sizing:border-box}body{font-synthesis:none;margin:0;color:#172e3a;font:14px/1.7 Lan,serif;-webkit-print-color-adjust:exact}
article{width:210mm;height:296.6mm;padding:17mm 20mm 14mm;break-after:page;display:flex;flex-direction:column}article:last-child{break-after:auto}
header,footer,section,aside{display:flex;align-items:center;justify-content:space-between}header,footer{font-size:13px;letter-spacing:.05em}header{border-bottom:1.6px solid;padding-bottom:10px}
b,h1,strong,em{font-family:Lan,serif}b{font-size:20px}i{color:#c14216}section{margin:26px 0 20px}section svg{width:172px}
h1{font-size:43px;line-height:1.3;margin:0 0 5px}p{font-size:16px;line-height:1.75;margin:0;color:#405662}aside{color:#406273;gap:2em;margin:6px 0 22px}
aside span{border-bottom:1px solid #a6b5b7;flex:1;padding-bottom:6px}aside span+span{flex:0 0 32%}
main{flex:1;display:flex;flex-direction:column}div{flex:1;display:flex;gap:14px;align-items:baseline}em{color:#b63813;font-weight:bold;font-size:18px;font-style:normal}
strong{font-size:19px;letter-spacing:.012em;width:100%}strong:after{content:"";display:block;margin-top:0;height:var(--n);background:repeating-linear-gradient(transparent 0 35px,#cbd5d6 35px 36px)}
summary{padding:13px 17px;background:#f8f4ed;color:#344e57;font-size:14px}footer{margin-top:24px;color:#405662;letter-spacing:0}a{color:#245d70;text-decoration:none}
</style>
${forms.map((p,i)=>`<article style="--n:${i?108:72}px"><header><b>观澜 <i>·</i> AI Sparks</b><span>工作表　0${i+1}　/　07</span></header>
<section><span><h1>${escape(p.tool)}</h1><p>${escape(prompts[i][0])}</p></span>${art}</section>
<aside><span>这次要做的事</span><span>日期</span></aside>
<main>${p.fields.map((f,j)=>`<div><em>0${j+1}</em><strong>${escape(f)}</strong></div>`).join('')}</main>
<summary>${escape(prompts[i][1])}</summary>
<footer>在网页上填写或查阅例子　<a href="https://www.zz-home.site/ai-spark/#sheet/${p.id}">www.zz-home.site/ai-spark/#sheet/${p.id}</a></footer></article>`).join('')}</html>`
;(async()=>{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage()
    await page.setContent(book)
    await page.evaluate(()=>document.fonts.ready)
    const data=await page.pdf({printBackground:true,preferCSSPageSize:true})
    fs.writeFileSync(path.join(root,'ink/workbook.pdf.b64'),data.toString('base64')+'\n')
    if(process.argv[2])fs.writeFileSync(process.argv[2],data)
    console.log('Seven sheets · '+data.length+' bytes')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
