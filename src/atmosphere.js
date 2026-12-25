/*
 * 光影与空气层。每帧清空透明画布后最先调用，再画河流、船、人物和纸飞机。
 *   time  连续秒数，所有运动以 62.4 秒无缝循环
 *   env   {dawn, rain, gold, night} 四个权重，和为 1
 *         可选 feather: 0..1，页面自己已经做边缘遮罩时可传 0
 * 月亮和边缘用 destination-out 擦出下方的纸色，所以画布里不能先画原画。
 */
function drawAtmosphere(ctx, time, env) {
  const W = 1536, H = 1024, LOOP = 62.4, TAU = Math.PI * 2
  const { sin, cos, min, max, floor, PI } = Math
  const clamp = v => min(1, max(0, v || 0))
  const dawn = clamp(env.dawn), rain = clamp(env.rain), gold = clamp(env.gold), night = clamp(env.night)
  const feather = env.feather == null ? 1 : clamp(env.feather)
  const t = ((time % LOOP) + LOOP) % LOOP
  const wave = (cycles, phase) => sin(t / LOOP * TAU * cycles + phase)
  const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s) }

  // 雾团、光点和星位只生成一次，之后每帧只是贴图。
  const kit = drawAtmosphere.kit || (drawAtmosphere.kit = (() => {
    const sheet = (w, h, paint) => {
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      paint(c.getContext('2d'))
      return c
    }
    const mist = (rgb, seed) => sheet(512, 160, g => {
      for (let i = 0; i < 88; i++) {
        const u = hash(seed + i), spread = sin(PI * u)
        const x = 70 + u * 372
        const y = 84 + (hash(seed + i + 200) - .5) * 74 * spread
        const r = 14 + hash(seed + i + 400) * 44 * (.35 + spread * .65)
        g.save()
        g.translate(x, y); g.scale(1.7, .62)
        const s = g.createRadialGradient(0, 0, 0, 0, 0, r)
        s.addColorStop(0, `rgba(${rgb},.15)`)
        s.addColorStop(.5, `rgba(${rgb},.07)`)
        s.addColorStop(1, `rgba(${rgb},0)`)
        g.fillStyle = s
        g.fillRect(-r, -r, r * 2, r * 2)
        g.restore()
      }
    })
    const glow = sheet(64, 64, g => {
      const s = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      s.addColorStop(0, 'rgba(255,255,214,1)')
      s.addColorStop(.09, 'rgba(244,246,160,.95)')
      s.addColorStop(.24, 'rgba(214,224,112,.3)')
      s.addColorStop(1, 'rgba(190,210,100,0)')
      g.fillStyle = s
      g.fillRect(0, 0, 64, 64)
    })
    // 水彩洇边：深浅不一的水痕叠在四周，每帧只贴一次。
    const edge = sheet(384, 256, g => {
      const blot = (x, y, r, a) => {
        const s = g.createRadialGradient(x, y, 0, x, y, r)
        s.addColorStop(0, `rgba(0,0,0,${a})`); s.addColorStop(.5, `rgba(0,0,0,${a * .72})`); s.addColorStop(1, 'rgba(0,0,0,0)')
        g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2)
      }
      for (let i = 0; i < 260; i++) {
        const u = hash(i + 6000), v = hash(i + 6100), a = .12 + hash(i + 6200) * .2
        blot(u * 384, v * v * 20 - 6, 12 + hash(i + 6300) * 16, a)
        blot(u * 384, 262 - v * v * 26, 13 + hash(i + 6400) * 19, a)
        if (i % 2) {
          blot(v * v * 9 - 6, u * 256, 8 + hash(i + 6500) * 11, a)
          blot(390 - v * v * 9, u * 256, 8 + hash(i + 6600) * 11, a)
        }
      }
    })
    // 星星避开远山和月亮，越靠近山谷越稀。
    const stars = []
    for (let i = 0; stars.length < 84 && i < 900; i++) {
      const x = 24 + hash(i + 900) * 1488, y = 44 + hash(i + 1900) * 390
      const ridge = x < 380 ? 72 : x < 800 ? 122 : 440
      if (y > ridge || Math.hypot(x - 1046, y - 256) < 118) continue
      stars.push({ x, y, r: .95 + hash(i + 2900) ** 4 * 1.9, a: (.4 + hash(i + 3900) * .6) * (1 - y / 620), n: 5 + floor(hash(i + 4900) * 13), p: hash(i + 5900) * TAU })
    }
    // 流萤贴着两岸崖壁和河滩，不进入人物面部和飞机航线。
    const homes = [[92, 640], [214, 742], [330, 628], [408, 760], [156, 868], [500, 640], [292, 930], [562, 690], [1112, 700], [1190, 786], [1268, 694], [1376, 772], [1452, 690], [1318, 890], [1064, 800], [1440, 884], [1010, 690], [640, 640]]
    const flies = homes.map(([x, y], i) => ({ x, y, p: hash(i + 70) * TAU, q: hash(i + 170) * TAU, n: 2 + i % 3, beat: 9 + i % 7, size: 28 + hash(i + 270) * 24 }))
    return { pale: mist('255,251,243', 1), cool: mist('216,228,233', 2), warm: mist('255,221,184', 3), moonlit: mist('150,180,200', 4), ink: mist('58,78,92', 5), glow, edge, stars, flies }
  })())

  const gradient = (g, stops) => { for (const [at, colour] of stops) g.addColorStop(at, colour); return g }
  const vertical = stops => gradient(ctx.createLinearGradient(0, 0, 0, H), stops)
  const wash = (alpha, style) => {
    if (alpha < .004) return
    ctx.globalAlpha = min(1, alpha)
    ctx.fillStyle = style
    ctx.fillRect(0, 0, W, H)
  }
  // 椭圆形柔光。erase 为真时擦薄已有的颜色，让纸面透上来。
  const pool = (x, y, rx, ry, alpha, rgb, erase) => {
    if (alpha < .004) return
    ctx.save()
    if (erase) ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = min(1, alpha)
    ctx.translate(x, y); ctx.scale(rx, ry)
    ctx.fillStyle = gradient(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), [[0, `rgba(${rgb},1)`], [.3, `rgba(${rgb},.62)`], [.65, `rgba(${rgb},.18)`], [1, `rgba(${rgb},0)`]])
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  // 两份雾轮流淡入淡出，看起来始终顺着一个方向飘，接缝处不可见。
  const drift = (sprite, x, y, w, h, travel, alpha, phase) => {
    if (alpha < .006) return
    for (let k = 0; k < 2; k++) {
      const u = (t / LOOP * 2 + phase + k * .5) % 1
      ctx.globalAlpha = min(1, alpha * sin(PI * u) ** 2)
      ctx.drawImage(sprite, x - w / 2 + (u - .5) * travel, y - h / 2 + sin(u * TAU + phase * 9) * 6, w, h)
    }
  }

  ctx.save()
  ctx.globalCompositeOperation = 'source-over'

  // 一、整幅的调子
  if (dawn > .003) {
    wash(dawn, vertical([[0, 'rgba(196,218,226,.20)'], [.34, 'rgba(255,226,196,.15)'], [.62, 'rgba(255,240,222,.04)'], [1, 'rgba(255,240,222,0)']]))
    pool(1120, 300, 620, 300, dawn * (.30 + .04 * wave(3, 0)), '255,216,170')
  }
  if (rain > .003) wash(rain, vertical([[0, 'rgba(82,104,118,.66)'], [.3, 'rgba(118,138,148,.48)'], [.62, 'rgba(136,154,161,.36)'], [1, 'rgba(84,108,121,.38)']]))
  if (gold > .003) wash(gold, vertical([[0, 'rgba(126,112,142,.56)'], [.17, 'rgba(206,138,122,.50)'], [.34, 'rgba(244,172,98,.52)'], [.56, 'rgba(240,164,98,.34)'], [1, 'rgba(112,72,88,.40)']]))
  if (night > .003) wash(night, vertical([[0, 'rgba(12,26,46,.90)'], [.3, 'rgba(22,44,68,.80)'], [.6, 'rgba(24,48,70,.72)'], [1, 'rgba(12,28,46,.74)']]))

  // 暮色过渡：上蓝紫、下余烬，避免橙与蓝直接混成灰。
  const dusk = 4 * gold * night
  if (dusk > .003) wash(dusk, vertical([[0, 'rgba(48,46,92,.42)'], [.24, 'rgba(116,72,112,.38)'], [.40, 'rgba(226,122,92,.40)'], [.56, 'rgba(120,76,112,.28)'], [1, 'rgba(34,38,78,.26)']]))

  // 二、落日。随金霞转入夜色而下沉，下缘融进谷雾。
  if (gold > .003) {
    const x = 982, y = 296 + 230 * night - 46 * rain, set = clamp(night / .46), sun = gold * (1 - set * set * (3 - 2 * set))
    pool(x, min(y, 372), 560, 300, gold * .62, '255,206,128')
    pool(x, y, 190, 170, sun * .7, '255,232,176')
    ctx.globalAlpha = sun * .94
    ctx.fillStyle = gradient(ctx.createLinearGradient(0, y - 50, 0, y + 50), [[0, 'rgba(255,250,224,1)'], [.45, 'rgba(255,232,178,.95)'], [1, 'rgba(255,196,122,0)']])
    ctx.beginPath(); ctx.arc(x, y, 50, 0, TAU); ctx.fill()

    // 雨霁时几束斜光穿过云隙，之后散去。
    const shafts = sun * (.22 + 2.2 * rain)
    for (let i = 0; i < 4; i++) {
      const a = 2.36 - i * .47 + .025 * wave(1, i), spread = .035 + .014 * (i % 2), far = 660
      ctx.globalAlpha = min(.5, shafts * (.34 + .12 * wave(4 + i, i * 2)))
      ctx.fillStyle = gradient(ctx.createRadialGradient(x, y, 50, x, y, far), [[0, 'rgba(255,238,194,0)'], [.2, 'rgba(255,238,194,.55)'], [1, 'rgba(255,238,194,0)']])
      ctx.beginPath(); ctx.moveTo(x, y)
      ctx.lineTo(x + cos(a - spread) * far, y + sin(a - spread) * far)
      ctx.lineTo(x + cos(a + spread) * far, y + sin(a + spread) * far)
      ctx.fill()
    }
  }

  // 三、月与星。月亮是留白，直接露出原画的纸。
  if (night > .003) {
    const x = 1046, y = 256 + 120 * gold - 60 * dawn
    const up = clamp((night - .5) / .5), rise = up * up * (3 - 2 * up)
    pool(x, y, 430, 330, rise * .34, '0,0,0', true)
    pool(x, y, 130, 130, rise * .36, '0,0,0', true)
    // 人物身后的夜色薄一些，深色衣服才有轮廓。
    pool(500, 440, 340, 230, night * .22, '0,0,0', true)
    pool(1200, 500, 340, 230, night * .22, '0,0,0', true)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = rise * .97
    ctx.fillStyle = gradient(ctx.createRadialGradient(x, y, 0, x, y, 45), [[0, '#000'], [.93, '#000'], [1, 'rgba(0,0,0,0)']])
    ctx.beginPath(); ctx.arc(x, y, 45, 0, TAU); ctx.fill()
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#7b929f'
    for (const [dx, dy, rx, ry, a] of [[-13, -9, 15, 10, .13], [9, -17, 10, 7, .10], [6, 12, 17, 9, .09]]) {
      ctx.globalAlpha = rise * a
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, rx, ry, -.4, 0, TAU); ctx.fill()
    }
    ctx.fillStyle = '#fff5dc'
    for (const s of kit.stars) {
      ctx.globalAlpha = rise * s.a * (.68 + .32 * wave(s.n, s.p))
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill()
    }
  }

  // 四、雨云，再是山脚、谷中、崖下三层雾
  drift(kit.ink, 420, 120, 1500, 420, 260, rain * .74, .1)
  drift(kit.ink, 1130, 170, 1350, 360, 320, rain * .62, .42)
  const veil = (sprite, far, valley, near) => {
    drift(sprite, 330, 206, 1050, 128, 190, far, 0)
    drift(sprite, 800, 246, 1120, 140, 230, far * .8, .33)
    drift(sprite, 780, 650, 900, 170, 210, valley, .18)
    drift(sprite, 170, 846, 900, 260, 250, near, .27)
    drift(sprite, 1390, 850, 860, 270, 250, near, .7)
  }
  if (dawn > .003) veil(kit.pale, dawn * .95, dawn * .42, dawn * .8)
  if (rain > .003) veil(kit.cool, rain * .85, rain * .44, rain * .62)
  if (gold > .003) veil(kit.warm, gold * .72, gold * .30, gold * .46)
  if (night > .003) veil(kit.moonlit, night * .52, night * .30, night * .42)
  drift(kit.warm, 990, 372, 900, 120, 200, gold * .7, .55)

  // 五、雨丝。远处细密，近处稀疏；每次落下都换位置，密度跟着权重走。
  if (rain > .02) {
    const slant = -.17, gust = .82 + .18 * wave(5, 1)
    ctx.lineCap = 'round'
    for (const [count, falls, length, width, alpha, rgb, seed] of [
      [120, 58, 30, 1.1, .50, '50,72,86', 0],
      [76, 74, 58, 1.5, .78, '238,246,247', 1000],
      [26, 92, 104, 2.1, .62, '244,250,250', 2000]
    ]) {
      ctx.beginPath()
      for (let i = 0, n = Math.round(count * min(1, rain * 1.15)); i < n; i++) {
        const turns = falls + i % 9, run = t / LOOP * turns + hash(seed + i)
        const cycle = floor(run) % turns, u = run - floor(run)
        const y = u * (H + length * 2) - length
        const x = hash(seed + i * 3.7 + cycle * 17.3) * (W + 260) + slant * y
        const l = length * (.7 + hash(i + seed + 9) * .6)
        ctx.moveTo(x, y); ctx.lineTo(x + slant * l, y + l)
      }
      ctx.globalAlpha = rain * gust * alpha
      ctx.lineWidth = width
      ctx.strokeStyle = vertical([[0, `rgba(${rgb},0)`], [.16, `rgba(${rgb},.9)`], [.7, `rgba(${rgb},.8)`], [1, `rgba(${rgb},0)`]])
      ctx.stroke()
    }
  }

  // 六、流萤。各自缓慢游走，亮起短、熄灭长。
  if (night > .25) {
    const alive = clamp((night - .25) / .6)
    for (const f of kit.flies) {
      const pulse = max(0, wave(f.beat, f.q)) ** 1.6
      if (pulse < .02) continue
      const x = f.x + 34 * wave(f.n, f.p) + 13 * wave(f.n * 2 + 1, f.q)
      const y = f.y + 21 * wave(f.n + 1, f.q) + 9 * wave(f.n * 3, f.p)
      ctx.globalAlpha = alive * pulse
      ctx.drawImage(kit.glow, x - f.size / 2, y - f.size / 2, f.size, f.size)
    }
  }

  // 七、四边褪回纸色，左右浅、上下深，像颜色在纸边洇开。
  if (feather > .003) {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = feather
    ctx.drawImage(kit.edge, 0, 0, W, H)
  }
  ctx.restore()
}
