import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'

// This fixture deliberately never sends a request outside this machine.
export async function listen(handler) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    base: 'http://127.0.0.1:' + server.address().port,
    close: () => {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}
export async function mockProvider({ record = true } = {}) {
  const calls = []
  const seen = new Map()
  let seq = 0
  const service = await listen(async (req, res) => {
    const data = []
    for await (const chunk of req) data.push(chunk)
    let payload
    try {
      payload = data.length ? JSON.parse(Buffer.concat(data).toString()) : {}
    } catch {
      return json({ error: 'invalid JSON' }, 400)
    }
    if (!payload || typeof payload !== 'object') return json({ error: 'invalid body' }, 400)
    const reqPath = req.url
    if (record)
      calls.push({
        path: reqPath,
        method: req.method,
        authorization: req.headers.authorization,
        async: req.headers['x-dashscope-async'],
        payload,
      })
    function json(value, status = 200) {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(value))
    }
    if (payload.model === 'forced-error')
      return json({ error: { message: 'should not return ' + req.headers.authorization } }, 401)
    if (payload.model === 'redirect') {
      res.writeHead(302, { Location: service.base + '/forbidden' })
      res.end()
      return
    }
    if (reqPath === '/v1/chat/completions') {
      const text = String(payload.messages?.[0]?.content).includes('JSON')
        ? JSON.stringify({ lines: ['测试第一镜', '测试第二镜', '测试第三镜', '测试第四镜'] })
        : '本地联调示例，镜头从一罐西柚气泡水缓慢拉远，阳光照亮包装。'
      return json({ choices: [{ message: { content: text } }] })
    }
    const ark = reqPath.startsWith('/api/v3/contents/generations/tasks')
    if (
      req.method === 'POST' &&
      ['/api/v1/services/aigc/video-generation/video-synthesis', '/api/v3/contents/generations/tasks'].includes(
        reqPath
      )
    ) {
      const id = 'mock-' + ++seq
      return json(ark ? { id } : { output: { task_id: id, task_status: 'PENDING' } })
    }
    if (reqPath.match(/^\/api\/v[13]\/(?:contents\/generations\/)?tasks\/[A-Za-z0-9_-]+$/)) {
      const id = reqPath.split('/').at(-1)
      const count = seen.get(id) || 0
      seen.set(id, count + 1)
      const status =
        id === 'failure' ? 'failed' : id.startsWith('mock-') && count === 0 ? 'running' : 'succeeded'
      const url = id === 'forbidden' ? 'http://169.254.169.254/file' : service.base + '/clip.mp4'
      return json(
        ark
          ? { id, status, content: { video_url: url } }
          : { output: { task_id: id, task_status: status.toUpperCase(), video_url: url } }
      )
    }
    if (reqPath === '/clip.mp4') {
      const file = await readFile(new URL('../public/films/scene-0.mp4', import.meta.url))
      res.writeHead(200, { 'Content-Type': 'video/mp4' })
      res.end(file)
      return
    }
    json({ error: 'not found' }, 404)
  })
  return { ...service, calls }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { base } = await mockProvider({ record: false })
  console.log('仅限本机联调，返回项目内置片段。用 Ctrl+C 退出。')
  console.log('文本', base + '/v1', '\n万相', base + '/api/v1', '\n方舟', base + '/api/v3')
}
