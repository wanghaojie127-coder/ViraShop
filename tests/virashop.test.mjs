import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import {
  byLink,
  defaultJob,
  getPreset,
  matchPreset,
  media,
  order,
  presets,
  products,
  ratioDimensions,
  stages,
} from '../src/data.js'
import { BlobSource, Input, MP4 } from 'mediabunny'

test('全部商品都有两套可独立匹配的脚本，任意初始选择均不影响精确匹配', () => {
  assert.equal(products.length, 3)
  assert.deepEqual([...order].sort(), [0, 1, 2, 3, 4, 5])
  assert.equal(new Set(presets.map((p) => p.video)).size, 6)
  for (const p of presets) {
    for (const text of [p.title, p.prompt, p.long]) {
      for (const current of order) assert.equal(matchPreset(text, current).id, p.id)
    }
    assert.equal(p.en.length, stages.length)
    assert.equal(p.zh.length, stages.length)
    assert.equal(p.frames.length, stages.length)
    assert.equal(defaultJob(p.id, 'en').prompt, p.prompt)
    assert.deepEqual(defaultJob(p.id, 'zh').lines, p.zh)
    const draft = defaultJob(p.id)
    draft.lines[1] = 'Edited'
    assert.notEqual(getPreset(p.id).en[1], draft.lines[1])
  }
})
test('关键词有对应的商品与风格，不支持的内容返回空值', () => {
  for (const [phrase, id] of [
    ['明亮的西柚气泡水', 0],
    ['霓虹气泡水', 1],
    ['silver headphones', 2],
    ['午夜黑耳机', 3],
    ['香水晨光', 4],
    ['酒红色香氛', 5],
  ])
    assert.equal(matchPreset(phrase)?.id, id)
  for (const phrase of ['', '     ', '跑鞋', '做一条夏日商品广告']) assert.equal(matchPreset(phrase), null)
})
test('商品链接只接受演示地址或商品名，不访问外部网址', () => {
  for (const [j, prod] of products.entries()) {
    for (const link of [prod.url, prod.url + '?from=demo', prod.tag, prod.name, prod.brand])
      assert.equal(byLink(link), j * 2)
  }
  assert.equal(byLink('https://example.com/p/muse-air-01'), null)
})
test('两种清晰度和三种画幅的像素尺寸适合 MP4 编码', () => {
  for (const [size, tall] of [
    [720, 1280],
    [480, 854],
  ]) {
    for (const [ratio, dims] of [
      ['9:16', [size, tall]],
      ['1:1', [size, size]],
      ['16:9', [tall, size]],
    ]) {
      assert.deepEqual(ratioDimensions({ size, ratio }), dims)
    }
  }
})
test('可在内存中读取内嵌素材，同一路径复用对象地址', async () => {
  globalThis.__VIRA_MEDIA__ = { 'films/example.mp4': ['video/mp4', 'VmlyYVNob3A='] }
  try {
    const url = media('films/example.mp4')
    assert.equal(url, media('films/example.mp4'))
    assert.equal(await (await fetch(url)).text(), 'ViraShop')
    URL.revokeObjectURL(url)
  } finally {
    delete globalThis.__VIRA_MEDIA__
  }
})
async function inspect(path, duration, hasPicture) {
  const contents = await readFile(new URL('../public/' + path, import.meta.url))
  const input = new Input({ source: new BlobSource(new Blob([contents])), formats: [MP4] })
  try {
    const picture = await input.getPrimaryVideoTrack()
    const audio = await input.getPrimaryAudioTrack()
    assert.equal(audio?.codec, 'aac', path)
    if (hasPicture) {
      assert.equal(picture?.codec, 'avc', path)
      assert.equal(picture.displayWidth, 720)
      assert.equal(picture.displayHeight, 1280)
    } else assert.equal(picture, null)
    assert.ok(Math.abs((await input.computeDuration()) - duration) < 0.06, path)
  } finally {
    input.dispose()
  }
}
for (const p of presets) {
  test(p.title + ' 的画面、配乐时长、封面与四个分镜完整', async () => {
    await inspect(p.video, 10, true)
    for (const d of [5, 15]) await inspect('films/beat-' + p.id + '-' + d + '.m4a', d, false)
    for (const img of [p.cover, ...p.frames])
      assert.ok((await stat(new URL('../public/' + img, import.meta.url))).size > 2000)
  })
}
