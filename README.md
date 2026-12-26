# 观澜 · AI Sparks

[本期封面](https://www.zz-home.site/ai-spark/) · [找难题](https://www.zz-home.site/ai-spark/#read) · [群友画像](https://www.zz-home.site/ai-spark/#people) · [会员教程 PDF](https://www.zz-home.site/ai-spark/#tools) · [资料架](https://www.zz-home.site/ai-spark/#shelf)

[几个 AI 一起交稿，人怎么更忙了？](https://www.zz-home.site/ai-spark/#recent/R05) 假设三份稿件都要写 10 分钟、审 15 分钟，交一份就开始审。一个助手依次写和三个助手同时写，都要到第 55 分钟才能审完。把审一份的时间改成 5 分钟，看看为什么两种办法会差 10 分钟。这是编者的算例，群里没有做过这场对照实验。

从[第一个小样](https://www.zz-home.site/ai-spark/#topic/T09)出发，沿着五站读到交付。也可以按问题找文章。36 篇读物分为效率、验证、协作、表达、选择和成长六组。原有 18 篇手记、14 场讨论和 24 个专题的链接仍可用，一部分专题也纳入了以上六组。左右键或在河谷上横滑，能另外翻看十二幅群友画页。轻触河面可以拾一张纸条。光景每 62.4 秒轮换一周，系统开启减少动态效果时默认静止。

## 原话和解读

- 群聊选编截至 2026 年 12 月 26 日凌晨。按月、按周、按小时分别汇总，均为 25,170 条，含系统事件和非文字消息。7 月 12 日是已知记录的开头。旧版统计和差额说明见[讨论编年](https://www.zz-home.site/ai-spark/#timeline)。
- 引语保留连续文字。逐条档案有公开原文链接。近期讨论的甲乙丙丁只在同一场讨论里有效。不同日期的发言按题目编排，是否直接回应看文内说明。同一消息的多处节选不代表多次独立陈述。
- 按发送账号拆分出 48 份材料。24,741 条能归到具体账号，另有 429 条系统及互动事件没有发言者。20,821 条含本人新写的文字，引用的旧内容不算第二次。部分原消息无法找回，数字只覆盖本次归档。
- 从[数读的画像](https://www.zz-home.site/ai-spark/#voice/p_shudu)开始读。各自独立阅读本人发言和讨论背景，核对要点后写成长文或一次对话的短记。28 幅画沿用公开称呼，其中 25 幅有核准的本人引语。另有 20 幅以物件代称。3 处只留非文字记录，1 处旧署名待核。插画属创作，解读可以更正。
- 会员教程有 ChatGPT、Claude、Claude × Magpie 和 Google AI Ultra 的下载或订阅资料。保留 Claude 初版和修订版，重复发送的同一份 ChatGPT 指南只列一次。14 次 PDF 分享合并为 13 份资料，7 份有公开 PDF，2 份链接到作者或机构页面，4 份只提供导读。原始会话、私人笔记、账号对照和未公开附件请留在本地。
- 文章里可动手做的练习配有虚构示例。草稿只在本次页面内存中保留，刷新清空。搜索和演练在本地完成。收藏和主题设置保存在当前浏览器。可以导出自己的练习和收藏。

## 构建和验收

使用 Node.js 24。字体、画面和阅读脚本随仓库提供，生成静态文件无需联网。

```sh
npm ci
npm run build
npm test
python3 scripts/check.py
```

- `scripts/build-home.mjs` 生成独立的 `index.html`，生成物与源码一起提交。下载后可离线读本期内容、做练习并导出，教程 PDF 和外部资料需要联网。
- `src/home.html`、`paper.css`、`reading.css`、`portraits.css` 管理版面。`reader.js` 管理画册、导航、搜索和收藏。`reading.js` 与 `experiments.js` 负责文章、引用、会员教程和练习。`crossing.js`、`atmosphere.js`、`river.js` 实时绘制河谷与纸飞机。离开屏幕时暂停绘画。
- `scripts/reading-data.mjs` 从只读的 `src/edition.json` 选取允许使用的字段，结合逐条档案、`verified.json` 和 `sourcing.json` 校验引语、摘录和上下文。旧版的合成引语和人物小传不随本期阅读器打包。
- `issue.json` 管理五站主线。`paths.json`、`lessons.json`、`exchanges.json` 管理问题、示例和讨论。`profiles.json` 收录逐人审核后的正文，`banks.json`、`sketches.json` 提供画页位置，`perspectives.json` 记录引语索引。`sourcing.json` 中的对话按发言时间校验。`guides.json` 与 `references.json` 记录资料页码和外部来源。
- `src/ink/` 收纳 WebP 插画、教程封面和 Noto Serif SC 字体子集。字体许可见 `OFL.txt`。会员教程链接到站点的 `materials/`，不把文件嵌入页面。
- 已有 Playwright 和 Chromium 时可执行 `npm run test:browser`。脚本从本机文件响应浏览器请求，无须起服务。传入以斜线结尾的站点地址，可复核线上版。`scripts/reading-check.cjs` 会逐篇测试选择、算例、摘录与导出。

## 早期档案

[完整档案](https://www.zz-home.site/ai-spark/archive/) · [38 个话题](https://www.zz-home.site/ai-spark/topics/) · [177 段原话](https://www.zz-home.site/ai-spark/sources/) · [群公告](https://www.zz-home.site/ai-spark/community/)

`content/` 保存早期资料，`scripts/build.py` 生成早期独立页面，保留本期首页。旧的 `#topic/t19`、`#person/p01`、`#source/s43` 等链接仍会转到原文。`archive.html` 保留七章长文。`materials/` 中的在线指南由站点单独维护。
