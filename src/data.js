// The short descriptions, shot order, and captions stay paired with a local film.
export const products = [
  {
    brand: 'ZEST',
    name: '西柚气泡水',
    type: '食品饮料',
    tag: '西柚气泡水',
    alias: /zest|气泡|汽水|西柚|grapefruit|饮料|果味/i,
    url: 'https://shop.virashop.example/p/zest-grapefruit',
    details: ['西柚风味', '330 mL 罐装', '金属拉环'],
    title: 'ZEST Grapefruit Sparkling Water · 330 mL Can',
    keywords: '#Grapefruit #SparklingWater #Zest',
    pitch: '从罐身的水珠和西柚切面带出冰镇的感觉，最后让观众看清包装。',
    accent: '#ff8655',
    target: '偏爱清爽果味饮品的年轻人',
    images: [
      '倾斜的饮料罐在气泡中转向镜头',
      '近距离掠过水珠和西柚插画',
      '从银色拉环俯拍，逐渐拉远',
      '罐身转正，露出完整包装',
    ],
  },
  {
    brand: 'MUSE',
    name: '头戴式耳机',
    type: '手机数码',
    tag: '头戴耳机',
    alias: /muse|headphones?|耳机|耳罩|耳麦|降噪/i,
    url: 'https://shop.virashop.example/p/muse-air-01',
    details: ['环耳软垫', '金属饰面', '弧形头梁'],
    title: 'MUSE Air 01 · Over-Ear Headphones',
    keywords: '#Headphones #MusicGear #MuseAir',
    pitch: '把耳机放进律动的光环里，连续切换耳罩、头梁和整体轮廓，跟随节拍带出佩戴细节。',
    accent: '#88b6ff',
    target: '重视外观与佩戴体验的音乐爱好者',
    images: [
      '从侧面旋转至耳机正面',
      '推近观察耳罩外侧金属饰面',
      '环绕展示弧形头梁与软垫',
      '拉远并定格耳机的完整轮廓',
    ],
  },
  {
    brand: 'LUNE',
    name: '琥珀香水',
    type: '美妆个护',
    tag: '琥珀香水',
    alias: /lune|香水|香氛|琥珀|perfume|parfum|fragrance/i,
    url: 'https://shop.virashop.example/p/lune-07',
    details: ['50 mL', '棱角玻璃瓶', '金色瓶颈'],
    title: 'LUNE N° 07 · Eau de Parfum, 50 mL',
    keywords: '#Fragrance #EauDeParfum #Lune07',
    pitch: '用一束光划过玻璃瓶身。先看光泽，再看瓶盖和压印细节，结尾留给品牌和容量。',
    accent: '#e6b478',
    target: '关注香氛与质感包装的消费者',
    images: [
      '玻璃瓶从侧面缓慢转入光线',
      '镜头下移，掠过瓶盖和金色瓶颈',
      '贴近玻璃与标签，观察光影',
      '香水瓶回正并停在画面中央',
    ],
  },
]
const scripts = [
  [
    '日光气泡',
    '阳光橙',
    '在明亮的橙色背景中，让一罐冰镇的 @西柚气泡水 在气泡中轻轻旋转。近景展示罐身水珠，最后定格在 ZEST 标志上。',
    ['Thirsty yet?', 'Pink grapefruit fizz.', 'Crack it open.', 'Meet ZEST.'],
    ['今天喝点什么？', '满满西柚气泡。', '拉开这一罐。', '来一罐 ZEST。'],
    '轻快放克',
    '夏日上新',
    '82.6万',
    '1.2万',
  ],
  [
    '红柚派对',
    '霓虹红',
    '给 @西柚气泡水 拍一条节奏明快的饮料广告。用红粉霓虹做背景，气泡不断上升，切换包装特写和拉环俯视镜头。',
    ['Pop some color.', 'A hit of grapefruit.', 'Get the party going.', 'ZEST after dark.'],
    ['给夜晚加点颜色。', '西柚风味，气泡升腾。', '派对，开罐。', '今晚就喝 ZEST。'],
    '派对节拍',
    '夜间派对',
    '39.4万',
    '6480',
  ],
  [
    '冰川银调',
    '冰川银',
    '让银色 @头戴耳机 漂浮在冰蓝光环里。镜头慢慢绕过耳罩与柔软的耳垫，突出金属质感，最后拉远展示完整外形。',
    ['Press play.', 'Cool silver finish.', 'Soft around the ears.', 'Meet MUSE Air.'],
    ['按下播放键。', '冷调金属银。', '柔软耳垫，包裹双耳。', '戴上 MUSE Air。'],
    '电子律动',
    '外观展示',
    '125.8万',
    '2.1万',
  ],
  [
    '午夜声场',
    '午夜黑',
    '用蓝紫色声波光环衬托黑色 @头戴耳机。跟着鼓点从侧面旋转到正面，切到耳罩标志特写，最后拉远定格产品全貌。',
    ['Own the night.', 'Midnight black.', 'Feel the rhythm.', 'MUSE Air 01.'],
    ['夜色，开场。', '午夜黑，金属光泽。', '跟着节拍，沉入音乐。', 'MUSE Air 01。'],
    '低音电音',
    '节奏卡点',
    '96.2万',
    '1.8万',
  ],
  [
    '晨光琥珀',
    '晨光金',
    '让一束晨光穿过 @琥珀香水 的玻璃瓶身。特写黑色纹理瓶盖、金色瓶颈和米白标签，在暖金色光影里结束。',
    ['Catch the morning.', 'A touch of gold.', 'Amber in the light.', 'Discover LUNE.'],
    ['把晨光留在瓶中。', '一抹金色。', '透过琥珀色的光。', '邂逅 LUNE。'],
    '柔和琴键',
    '香氛静物',
    '63.7万',
    '9081',
  ],
  [
    '绯色晚宴',
    '绯红夜',
    '为 @琥珀香水 创作一条酒红色调的短片。柔光穿过瓶身，缓慢环绕瓶盖，微距展示 LUNE 标签，最后瓶身转正。',
    ['After sunset.', 'A glint of gold.', 'One last detail.', 'LUNE N° 07.'],
    ['日落以后。', '一点金色微光。', '最后的细节。', 'LUNE 七号香水。'],
    '夜曲钢琴',
    '节日礼赠',
    '78.2万',
    '1.1万',
  ],
]
export const presets = scripts.map(([title, style, prompt, en, zh, music, genre, views, sales], id) => {
  const product = products[Math.floor(id / 2)]
  return {
    id,
    product,
    title,
    style,
    prompt,
    en,
    zh,
    music,
    genre,
    views,
    sales,
    long:
      prompt + ' 按「开场、细节、展示、收尾」分为四个镜头，配合' + music + '卡点转场，画面底部留出短句字幕。',
    video: 'films/scene-' + id + '.mp4',
    cover: 'films/cover-' + id + '.jpg',
    frames: product.images.map((_, j) => 'films/frame-' + id + '-' + j + '.jpg'),
  }
})
export const order = [0, 3, 4, 1, 2, 5]
export const groups = ['全部', '食品饮料', '手机数码', '美妆个护', '我的收藏']
export const stages = ['开场', '细节', '展示', '收尾']
export const names = {
  home: '工作台',
  projects: '项目管理',
  assets: '素材库',
  replica: '爆款复刻',
  link: '链接生视频',
  scripts: '爆款脚本生成',
  templates: '爆款模板',
  breakdown: '视频脚本解析',
  prompt: '视频转提示词',
  gallery: 'TK 图文带货',
  title: '商品标题生成',
  review: '视频质量检查',
  publishing: 'TikTok 发布预览',
}
export function getPreset(id) {
  return presets[Number(id)] || presets[0]
}
export function matchPreset(text, selected = 0) {
  const raw = text.trim()
  if (!raw) return null
  const exact = presets.find(
    (x) => x.title === raw || x.prompt === raw || x.long === raw || (raw.includes(x.title) && raw.length < 22)
  )
  if (exact) return exact
  const product = products.findIndex((p) => p.alias.test(raw))
  if (product < 0) return null
  const night = [
    '霓虹|派对|粉|夜|莓红|neon|dark',
    '黑色|蓝紫|午夜|夜|黑|紫色|black',
    '夜|红色|酒红|绯|晚宴|sunset|dark',
  ][product]
  const day = ['阳光|明亮|橙色|日光|orange|day', '银|冰蓝|浅蓝|silver', '晨|暖金|日光|morning'][product]
  const style = new RegExp(night, 'i').test(raw)
    ? 1
    : new RegExp(day, 'i').test(raw)
      ? 0
      : Math.floor(selected / 2) === product
        ? selected % 2
        : 0
  return presets[product * 2 + style]
}
export function byLink(value) {
  const v = value
    .trim()
    .replace(/(\/|[?#].*)$/, '')
    .toLowerCase()
  const index = products.findIndex(
    (x) => v === x.url || x.name === v || x.tag === v || x.brand.toLowerCase() === v
  )
  return index >= 0 ? index * 2 : null
}
export const ratioDimensions = (cfg) => {
  const w = cfg.size === 480 ? 480 : 720,
    h = cfg.size === 480 ? 854 : 1280
  return cfg.ratio === '1:1' ? [w, w] : cfg.ratio === '16:9' ? [h, w] : [w, h]
}
export function defaultJob(id = 0, lang = 'en', opts = {}) {
  const p = getPreset(id)
  return {
    preset: p.id,
    lang,
    lines: [...p[lang]],
    music: true,
    subtitles: true,
    duration: 10,
    size: 720,
    ratio: '9:16',
    prompt: p.prompt,
    origin: '工作台',
    ...opts,
  }
}
const cache = new Map()
export function media(path) {
  if (!path) return ''
  const data = globalThis.__VIRA_MEDIA__?.[path]
  if (!data) return './' + path
  if (!cache.has(path)) {
    const [mime, b64] = data
    const arr =
      typeof Uint8Array.fromBase64 === 'function'
        ? Uint8Array.fromBase64(b64)
        : Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    cache.set(path, URL.createObjectURL(new Blob([arr], { type: mime })))
  }
  return cache.get(path)
}
export const uid = () =>
  globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2)
export const moneyFree = '本地合成，不消耗积分'
