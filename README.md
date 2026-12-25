# 观澜 · AI Sparks

[在河边读一场讨论](https://www.zz-home.site/ai-spark/) · [认识群友](https://www.zz-home.site/ai-spark/#people) · [近期手记](https://www.zz-home.site/ai-spark/#recent) · [挑一个专题](https://www.zz-home.site/ai-spark/#topics)

AI 时代最好的学习方式，就是跟人聊。这里从一个具体问题开始，保留亲手试过的办法、没做成的地方和仍然不同的判断。

十二组问题串起 48 幅画像、18 篇手记、14 场讨论、24 个专题和 12 个实践。用左右方向键或在画面上横滑翻题。点人物看原话或小像，轻点河面让纸船带来一张纸条。光景每 62.4 秒轮换一周，也可以手动切换或暂停。系统开启减少动态效果时，页面初始静止。

## 内容边界

28 位群友的引语和专题来自 2026 年 7 月 12 日至 11 月 16 日的公开整理版。跨日期的摘句按主题并列。另有 20 幅匿名小像，用物件代称读者在画中看见的人。手记是讨论的匿名改写，看画提问由编辑拟写。小像旁的手记按主题选配，不能据此推断谁说了哪句话。所有人物均为 AI 插画，样貌为虚构。请勿向仓库添加聊天导出、身份对照、附件原件或私密资料。

记录整理至 2026 年 12 月 26 日凌晨。新版月、周、小时三个维度都计入系统事件，各合计 25,170 条。7 月 12 日是已知记录的开头，建群日期待考。旧版月表、周表各合计 19,500 条，小时表合计 19,229 条，保留在编年页供核对。搜索与收藏在当前浏览器内完成。旧的收藏和主题设置仍可使用。

## 维护首页

使用 Node.js 24。构建不需要下载字体、脚本或图像。

```sh
npm ci
npm run build
npm test
python3 scripts/check.py
```

- `src/home.html` 和 `src/paper.css` 负责版面，`src/reader.js` 负责阅读、链接、搜索和收藏。
- `src/crossing.js` 绘制人物、折纸、波纹和纸船，`src/atmosphere.js` 绘制天气和光影，`src/river.js` 管理时钟和输入。画面实时绘制，离开屏幕时停止。
- `src/edition.json` 保存旧版公开内容。`banks.json` 每个摘句都要与对应人物的公开原话吻合。`notes.json` 和 `shorts.json` 是导读。`recent.json` 保存匿名手记，`sketches.json` 保存画中物件和编者提问，`rhythm.json` 保留旧表，`current` 保存新口径的匿名汇总。
- `src/ink/` 存放单文件用的 WebP 画页、山水底图、旧海报和 Noto Serif SC 字体子集。文件使用标准 Base64 文本。构建时核对文件头、长度和画幅，再作为 data URI 嵌入页面。字体许可见 `OFL.txt`。首屏使用第一张画页，其余画页放在阅读脚本之后，文档加载完毕时启用。
- `scripts/build-home.mjs` 生成独立的 `index.html`。发布时将生成物与源码一并提交。下载后可离线读本期内容，早期独立页面和外部链接需要相应站点或完整目录。
- 如本机已有 Playwright 和 Chromium，可运行 `npm run test:browser`。默认从工作区响应测试请求，无须启动服务。可传入以斜线结尾的站点地址进行复验。

## 早期档案

[完整档案](https://www.zz-home.site/ai-spark/archive/) · [38 个话题](https://www.zz-home.site/ai-spark/topics/) · [177 段原话](https://www.zz-home.site/ai-spark/sources/) · [群公告](https://www.zz-home.site/ai-spark/community/)

`content/` 保存早期资料，`scripts/build.py` 生成早期独立页面，保留本期首页。旧的 `#topic/t19`、`#person/p01`、`#source/s43` 等链接仍会转到原文。`archive.html` 保留七章长文。`materials/` 中的在线指南由站点单独维护。
