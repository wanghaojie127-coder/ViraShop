import { request as requestHTTP } from 'node:http'
import { request as requestHTTPS } from 'node:https'
import { lookup } from 'node:dns'
import { BlockList, isIP } from 'node:net'

export class StudioError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
export const isLoopback = (name) => ['localhost', '127.0.0.1', '[::1]', '::1', '::ffff:127.0.0.1'].includes(name)
const denied = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3],
])
  denied.addSubnet(net, bits)
for (const [net, bits] of [
  ['::', 96],
  ['64:ff9b::', 96],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
  ['2002::', 16],
])
  denied.addSubnet(net, bits, 'ipv6')
const privateIP = (ip) => denied.check(ip, isIP(ip) === 6 ? 'ipv6' : 'ipv4')

export function endpoint(value, { resource = false, localOrigin } = {}) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new StudioError('请填写完整的 API 基础地址。')
  }
  if (
    url.username ||
    url.password ||
    url.hash ||
    (!resource && url.search) ||
    !url.hostname ||
    String(value).length > (resource ? 16000 : 512)
  )
    throw new StudioError('接口地址不能包含账号、密码或额外参数。')
  const local = isLoopback(url.hostname)
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
    throw new StudioError('外部接口须使用 HTTPS。本机可用 http://127.0.0.1。')
  if (local && resource && url.origin !== localOrigin) throw new StudioError('模型返回的文件地址不可用。', 502)
  const literal = url.hostname.replace(/^\[|\]$/g, '')
  if (!local && (url.hostname.endsWith('.local') || (isIP(literal) && privateIP(literal))))
    throw new StudioError('请使用公开的模型服务，或本机回环地址。')
  if (!resource && /\/(chat\/completions|contents\/generations\/tasks|video-synthesis)\/?$/i.test(url.pathname))
    throw new StudioError('请只填基础地址，去掉具体请求路径。')
  return url
}

// Bind each socket to a checked DNS result. Never forward credentials to a redirect
// target. A video URL is fetched separately without the API authorization header.
function safeLookup(host, options, done) {
  if (host === 'localhost') return done(null, '127.0.0.1', 4)
  lookup(host, { all: true, verbatim: false }, (error, rows) => {
    if (error) return done(error)
    const found = rows.find((r) => !privateIP(r.address))
    if (!found) return done(new StudioError('域名未解析到可用的公开地址。', 502))
    done(null, found.address, found.family)
  })
}
export function send(url, { method = 'GET', data, key, asyncTask = false, binary = false, signal } = {}) {
  const payload = data == null ? null : Buffer.from(JSON.stringify(data))
  const headers = {
    Accept: binary ? 'video/mp4, application/octet-stream' : 'application/json',
    'Accept-Encoding': 'identity',
  }
  if (payload) {
    headers['Content-Type'] = 'application/json'
    headers['Content-Length'] = payload.length
  }
  if (key && !binary) headers.Authorization = 'Bearer ' + key
  if (asyncTask) headers['X-DashScope-Async'] = 'enable'
  const timeout = binary ? 120000 : 90000
  const max = binary ? 160 * 1024 * 1024 : 1024 * 1024
  const timer = AbortSignal.timeout(timeout)
  const request = url.protocol === 'https:' ? requestHTTPS : requestHTTP
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method,
        headers,
        agent: false,
        autoSelectFamily: false,
        lookup: safeLookup,
        signal: signal ? AbortSignal.any([timer, signal]) : timer,
      },
      (res) => {
        const code = res.statusCode
        if (code < 200 || code >= 300) {
          const hints = {
            400: '请检查模型 ID 和请求参数。',
            401: '请检查 API Key。',
            403: '请检查服务权限、地域或模型开通状态。',
            404: '请检查基础地址、模型 ID 或任务是否已过期。',
            429: '请检查余额或速率配额，暂时不要重复提交。',
          }
          reject(
            new StudioError('服务商返回 HTTP ' + code + '。' + (hints[code] || '请检查服务端点及网络。'), 502)
          )
          res.destroy()
          return
        }
        const parts = []
        let count = 0
        res.on('data', (chunk) => {
          count += chunk.length
          if (count > max) {
            reject(new StudioError(binary ? '成片超过 160 MiB，请到模型平台下载。' : '文本响应过大。', 502))
            res.destroy()
            return
          }
          parts.push(chunk)
        })
        res.on('error', () => reject(new StudioError('接收响应时连接中断。', 502)))
        res.on('end', () => {
          const bytes = Buffer.concat(parts)
          if (binary) {
            if (bytes.length < 12 || bytes.toString('ascii', 4, 8) !== 'ftyp')
              return reject(new StudioError('服务返回的文件不是可识别的 MP4。', 502))
            return resolve(bytes)
          }
          try {
            resolve(JSON.parse(bytes.toString('utf8')))
          } catch {
            reject(new StudioError('服务未返回 JSON，请核对接口协议。', 502))
          }
        })
      }
    )
    req.on('error', (e) =>
      reject(
        e instanceof StudioError
          ? e
          : new StudioError(
              timer.aborted
                ? '模型服务响应超时。请先检查服务商任务记录。'
                : '连接服务失败，请检查地址、证书及网络。',
              502
            )
      )
    )
    req.end(payload)
  })
}
