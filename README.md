# 观澜 · AI Sparks

[本期封面](https://www.zz-home.site/ai-spark/) · [找难题](https://www.zz-home.site/ai-spark/#read) · [群友](https://www.zz-home.site/ai-spark/#people) · [工作表](https://www.zz-home.site/ai-spark/#tools) · [资料架](https://www.zz-home.site/ai-spark/#shelf)

[几个 AI 一起交稿，人怎么更忙了？](https://www.zz-home.site/ai-spark/#recent/R05) 假设三份稿件都要写 10 分钟、审 15 分钟，交一份就开始审。一个助手依次写和三个助手同时写，都要到第 55 分钟才能审完。把审一份的时间改成 5 分钟，看看为什么两种办法会差 10 分钟。这是编者的算例，群里没有做过这场对照实验。

从[第一个小样](https://www.zz-home.site/ai-spark/#topic/T09)出发，沿着五站读到交付。也可以按问题找文章。36 篇读物分为效率、验证、协作、表达、选择和成长六组。原有 18 篇手记、14 场讨论和 24 个专题的链接仍可用，一部分专题也纳入了以上六组。左右键或在河谷上横滑，能另外翻看十二幅群友画页。轻触河面可以拾一张纸条。光景每 62.4 秒轮换一周，系统开启减少动态效果时默认静止。

## 原话和解读

- 群聊选编截至 2026 年 12 月 26 日凌晨。按月、按周、按小时分别汇总，均为 25,170 条，含系统事件和非文字消息。7 月 12 日是已知记录的开头。旧版统计和差额说明见[讨论编年](https://www.zz-home.site/ai-spark/#timeline)。
- 引语保留连续文字。逐条档案有公开原文链接。近期讨论的甲乙丙丁只在同一场讨论里有效。不同日期的发言按题目编排，是否直接回应看文内说明。同一消息的多处节选不代表多次独立陈述。
- 28 幅画沿用早期公开称呼。其中 25 幅有可核对的引语，3 幅因归属或语境不足保留空位。20 幅匿名小像以物件代称，其中 16 幅有发言摘意。画面、提问和例子均为创作。标记描述发言中的动作，不作人格评分。
- 14 次 PDF 分享去重为 13 份资料。5 份已有公开 PDF，2 份链接到作者或机构页面，6 份只整理阅读方法。线上导读使用当时版本的页码。群聊原始导出、私人底稿、身份对照和未公开附件不应进入仓库。
- 7 张工作表配有一场亲子活动的虚构示例。草稿只在本次页面内存中保留，刷新清空。搜索与演练在本地完成。仅收藏和主题设置写进浏览器的本地存储。可分别导出收藏和自己的工作表。

## 构建和验收

使用 Node.js 24。字体、画面、工作表和阅读脚本随仓库提供，生成静态文件无需联网。

```sh
npm ci
npm run build
npm test
python3 scripts/check.py
```

- `scripts/build-home.mjs` 生成独立的 `index.html`，生成物与源码一起提交。下载后可离线读本期内容、做练习、填写和导出工作表，早期独立页面和外部资料需要完整目录或联网。
- `src/home.html`、`paper.css`、`reading.css` 管理版面。`reader.js` 管理画册、导航、搜索和收藏。`reading.js` 与 `experiments.js` 负责文章、引用、演练和工作表。`crossing.js`、`atmosphere.js`、`river.js` 实时绘制河谷与纸飞机。离开屏幕时暂停绘画。
- `scripts/reading-data.mjs` 从只读的 `src/edition.json` 选取允许使用的字段，结合逐条档案、`verified.json` 和 `sourcing.json` 校验引语、摘录和上下文。旧版的合成引语和人物小传不随本期阅读器打包。
- `issue.json` 管理五站主线。`paths.json`、`lessons.json`、`exchanges.json` 管理问题、示例和讨论。`banks.json`、`sketches.json` 与 `perspectives.json` 管理画页及有依据的编辑解读。`guides.json` 与 `references.json` 记录资料页码和外部来源。
- `src/ink/` 存放 WebP、Noto Serif SC 字体子集和七页 PDF 的 Base64 数据。字体许可见 `OFL.txt`。修改工作表问题时，复核 `examples.json` 中的示例，安装好 Playwright 和 Chromium 后可用 `node scripts/workbook.cjs` 更新 PDF，再重新构建。可选环境变量 `WORKBOOK_FONT` 用于指定适合打印的字体子集。
- 已有 Playwright 和 Chromium 时可执行 `npm run test:browser`。脚本从本机文件响应浏览器请求，无须起服务。传入以斜线结尾的站点地址，可复核线上版。`scripts/reading-check.cjs` 会逐篇测试选择、算例、摘录与导出。

## 早期档案

[完整档案](https://www.zz-home.site/ai-spark/archive/) · [38 个话题](https://www.zz-home.site/ai-spark/topics/) · [177 段原话](https://www.zz-home.site/ai-spark/sources/) · [群公告](https://www.zz-home.site/ai-spark/community/)

`content/` 保存早期资料，`scripts/build.py` 生成早期独立页面，保留本期首页。旧的 `#topic/t19`、`#person/p01`、`#source/s43` 等链接仍会转到原文。`archive.html` 保留七章长文。`materials/` 中的在线指南由站点单独维护。
