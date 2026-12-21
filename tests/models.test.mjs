import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createStudio } from '../server/studio.mjs'
import { endpoint } from '../server/transport.mjs'
import { extractCaptions, setup, fromEnv, summary } from '../server/providers.mjs'
import { mockProvider, listen } from './mock-provider.mjs'

const dummy = 'fixture-no-real-credentials'
async function environment(t) {
  const mock = await mockProvider()
  const studio = createStudio({})
  const local = await listen((req, res) =>
    studio(req, res, () => {
      res.writeHead(404)
      res.end()
    })
  )
  t.after(async () => {
    await local.close()
    await mock.close()
  })
  const call = async (route, data, headers = {}) => {
    const response = await fetch(local.base + '/api/virashop/' + route, {
      method: data ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        'x-virashop-client': 'local',
        origin: local.base,
        ...headers,
      },
      body: data ? JSON.stringify(data) : undefined,
    })
    const media = response.headers.get('content-type')?.startsWith('video/mp4')
    return {
      code: response.status,
      body: media ? Buffer.from(await response.arrayBuffer()) : await response.json(),
    }
  }
  const config = async () => (await call('config')).body
  async function save(kind = 'text', provider = 'chat', model = 'mock-model', custom = {}) {
    const baseUrl = mock.base + { dashscope: '/api/v1', ark: '/api/v3', chat: '/v1' }[provider]
    const { revision } = await config()
    const result = await call('config', {
      kind,
      provider,
      operation: 'save',
      baseUrl,
      model,
      key: dummy,
      revision,
      ...custom,
    })
    assert.equal(result.code, 200)
    assert.doesNotMatch(JSON.stringify(result.body), new RegExp(dummy))
    return { baseUrl, model, provider, revision: result.body.revision }
  }
  return { mock, call, save, config }
}
test('默认没有外部调用，跨站写入与未确认的请求会被拒绝', async (t) => {
  const { call, save, config, mock } = await environment(t)
  assert.equal((await config()).video.ready, false)
  const identity = await save()
  for (const override of [
    { origin: 'https://example.org' },
    { 'x-virashop-client': 'x' },
    { 'x-forwarded-for': '127.0.0.1' },
  ]) {
    assert.equal((await call('text', { ...identity, confirmed: true }, override)).code, 403)
  }
  assert.equal((await call('text', { ...identity, prompt: '耳机', action: 'prompt' })).code, 400)
  assert.equal(mock.calls.length, 0)
})
test('更换接口不会沿用以前的密钥，环境配置不会返回密钥', () => {
  const config = fromEnv(
    {
      VIRASHOP_TEXT_BASE_URL: 'https://example.org/v1',
      VIRASHOP_TEXT_MODEL: 'demo',
      VIRASHOP_TEXT_API_KEY: dummy,
    },
    'text'
  )
  assert.equal(config.key, dummy)
  assert.equal(summary(config).key, undefined)
  assert.equal(setup('text', { baseUrl: config.baseUrl, model: 'new', keepKey: true }, config).key, dummy)
  assert.throws(() =>
    setup('text', { baseUrl: 'https://other.example.org/v1', model: 'new', keepKey: true }, config)
  )
  assert.equal(setup('text', { baseUrl: 'http://127.0.0.1:11434/v1', model: 'local' }).key, '')
  for (const u of [
    'https://192.168.0.7',
    'http://example.org',
    'https://user:pwd@example.net',
    'https://example.com?key=demo',
    'https://[::ffff:a9fe:a9fe]',
    'file:///tmp/hello',
    'https://example.com/v1/chat/completions',
  ])
    assert.throws(() => endpoint(u))
  assert.equal(endpoint('https://1.1.1.1/v1').protocol, 'https:')
})
test('兼容接口收到两个独立请求，分别输出提示词与字幕', async (t) => {
  const { save, call, mock } = await environment(t)
  const input = { ...(await save()), prompt: '气泡水', confirmed: true }
  const rewritten = await call('text', { ...input, action: 'prompt' })
  assert.match(rewritten.body.prompt, /气泡水/)
  const captions = await call('text', { ...input, action: 'captions', lang: 'zh', shots: ['1', '2', '3', '4'] })
  assert.equal(captions.body.lines.length, 4)
  assert.equal(mock.calls[0].path, '/v1/chat/completions')
  assert.equal(mock.calls[0].authorization, 'Bearer ' + dummy)
  assert.equal(mock.calls[1].payload.stream, false)
  assert.equal(mock.calls[1].payload.model, 'mock-model')
  assert.throws(() => extractCaptions('{"lines":["x"]}'))
  assert.throws(() => extractCaptions('<html>'))
  assert.throws(() => extractCaptions(JSON.stringify({ lines: ['1', '2', '3', 'x'.repeat(65)] })))
})
for (const provider of ['dashscope', 'ark'])
  test(provider + ' 视频任务从提交、轮询到 MP4 下载，不向文件地址转发密钥', async (t) => {
    const { save, call, mock } = await environment(t)
    const identity = await save('video', provider)
    const input = { ...identity, ratio: '9:16', duration: 5, prompt: '商品广告', confirmed: true }
    assert.equal((await call('video', { ...input, confirmed: false })).code, 400)
    assert.equal((await call('video', { ...input, ratio: '1:1' })).code, 400)
    const response = await call('video', input)
    assert.equal(response.code, 200)
    const id = response.body.taskId
    assert.equal(id, 'mock-1')
    const first = mock.calls[0]
    if (provider === 'ark') {
      assert.equal(first.path, '/api/v3/contents/generations/tasks')
      assert.equal(first.payload.content[0].text, '商品广告')
      assert.equal(first.payload.ratio, '9:16')
    } else {
      assert.equal(first.async, 'enable')
      assert.equal(first.payload.parameters.size, '720*1280')
      assert.equal(first.payload.input.prompt, '商品广告')
    }
    assert.equal((await call('status', { ...identity, taskId: id })).body.status, 'running')
    const movie = await call('status', { ...identity, taskId: id })
    assert.equal(movie.code, 200)
    assert.ok(
      Buffer.isBuffer(movie.body) &&
        movie.body.equals(await readFile(new URL('../public/films/scene-0.mp4', import.meta.url)))
    )
    assert.equal(mock.calls.at(-1).authorization, undefined)
    assert.equal(mock.calls.filter((x) => x.method === 'POST').length, 1)
    assert.equal((await call('status', { ...identity, taskId: 'failure' })).body.status, 'failed')
    assert.notEqual((await call('status', { ...identity, taskId: 'forbidden' })).code, 200)
    assert.notEqual((await call('status', { ...identity, taskId: '../../file' })).code, 200)
  })
test('错误信息不回显密钥，不跟随重定向，不向旧配置提交', async (t) => {
  const { save, call, mock } = await environment(t)
  const body = { confirmed: true, action: 'prompt', prompt: 'demo' }
  const prior = await save('text', 'chat', 'forced-error')
  const bad = await call('text', { ...prior, ...body })
  assert.equal(bad.code, 502)
  assert.doesNotMatch(JSON.stringify(bad), new RegExp(dummy))
  const latest = await save('text', 'chat', 'redirect')
  assert.equal((await call('text', { ...prior, ...body })).code, 409)
  assert.equal((await call('text', { ...latest, ...body })).code, 502)
  assert.equal(mock.calls.length, 2)
  assert.ok(!mock.calls.some((x) => x.path === '/forbidden'))
  const reset = await call('config', { kind: 'text', operation: 'reset', revision: latest.revision })
  assert.equal(reset.body.text.ready, false)
})
