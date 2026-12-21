import { randomUUID } from 'node:crypto'
import { isLoopback, StudioError } from './transport.mjs'
import { fromEnv, setup, summary, textCompletion, submit, poll } from './providers.mjs'

const ROOT = '/api/virashop/'
function isLocalRequest(req) {
  const host = req.headers.host || ''
  try {
    const expected = new URL('http://' + host)
    if (!isLoopback(expected.hostname) || !isLoopback(req.socket.remoteAddress)) return false
    if (req.headers.origin && req.headers.origin !== expected.origin) return false
    if (req.method !== 'GET' && req.headers.origin !== expected.origin) return false
    return (
      req.headers['x-virashop-client'] === 'local' &&
      !req.headers['x-forwarded-host'] &&
      !req.headers['x-forwarded-for']
    )
  } catch {
    return false
  }
}
async function body(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
    throw new StudioError('只接受 JSON。', 415)
  const chunks = []
  let size = 0
  for await (const part of req) {
    size += part.length
    if (size > 32768) throw new StudioError('内容过长。', 413)
    chunks.push(part)
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error()
    return data
  } catch {
    throw new StudioError('请求内容有误。')
  }
}
function reply(res, value, code = 200) {
  if (res.destroyed || res.writableEnded) return
  const media = Buffer.isBuffer(value)
  res.writeHead(code, {
    'Content-Type': media ? 'video/mp4' : 'application/json;charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  })
  res.end(media ? value : JSON.stringify(value))
}

export function createStudio(env = {}) {
  const initial = { text: fromEnv(env, 'text'), video: fromEnv(env, 'video') }
  const configs = { ...initial }
  let revision = randomUUID()
  const describe = () => ({ revision, text: summary(configs.text), video: summary(configs.video) })
  const inFlight = new Set()
  return async function studio(req, res, next) {
    if (!req.url?.startsWith(ROOT)) return next()
    const target = req.url.slice(ROOT.length)
    let locked = false
    try {
      if (!isLocalRequest(req)) throw new StudioError('仅支持同源本机请求。', 403)
      if (target === 'config' && req.method === 'GET') return reply(res, describe())
      if (req.method !== 'POST') throw new StudioError('仅支持 POST。', 405)
      const input = await body(req)
      if (input.revision !== revision) throw new StudioError('模型配置已更改，请重新打开设置或刷新页面。', 409)
      if (target === 'config') {
        const kind = input.kind
        if (!['text', 'video'].includes(kind)) throw new StudioError('配置类型无效。')
        if (inFlight.size) throw new StudioError('模型请求进行中，请稍后修改配置。', 409)
        if (input.operation === 'reset') configs[kind] = initial[kind]
        else if (input.operation === 'disable') configs[kind] = null
        else if (input.operation === 'save') configs[kind] = setup(kind, input, configs[kind])
        else throw new StudioError('操作无效。')
        revision = randomUUID()
        return reply(res, describe())
      }
      if (!['text', 'video', 'status'].includes(target)) throw new StudioError('未知操作。', 404)
      const config = configs[target === 'text' ? 'text' : 'video']
      if (!config || config.error) throw new StudioError('请先配置对应的模型。')
      if (input.model !== config.model || input.provider !== config.provider || input.baseUrl !== config.baseUrl)
        throw new StudioError('模型服务与任务记录不匹配，请恢复之前的模型配置。', 409)
      if (target !== 'status' && input.confirmed !== true) throw new StudioError('请先确认本次模型请求。', 400)
      if (inFlight.has(target)) throw new StudioError('同类型请求正在执行，请勿重复提交。', 409)
      inFlight.add(target)
      locked = true
      const ctrl = new AbortController()
      res.on('close', () => {
        if (!res.writableEnded) ctrl.abort()
      })
      if (target === 'text') return reply(res, await textCompletion(config, input, ctrl.signal))
      if (target === 'video') return reply(res, await submit(config, input, ctrl.signal))
      return reply(res, await poll(config, input.taskId, ctrl.signal))
    } catch (error) {
      // Never return provider response bodies, secrets, signed URLs or server traces.
      if (error instanceof StudioError) return reply(res, { error: error.message }, error.status)
      reply(res, { error: '请求未完成，请检查本地模型设置。' }, 500)
    } finally {
      if (locked) inFlight.delete(target)
    }
  }
}
export function studioPlugin(env) {
  const install = (server) => {
    server.middlewares.use(createStudio(env))
  }
  return { name: 'virashop-local-models', configureServer: install, configurePreviewServer: install }
}
