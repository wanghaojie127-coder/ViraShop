import { useCallback, useEffect, useState } from 'react'
import { usePref } from './storage'

const loopback = ['localhost', '127.0.0.1', '[::1]']
const hasLocalServer = () =>
  typeof window !== 'undefined' &&
  location.protocol === 'http:' &&
  loopback.includes(location.hostname) &&
  !globalThis.__VIRA_MEDIA__
export const providerNames = {
  chat: 'Chat Completions',
  dashscope: '阿里云百炼 · 万相',
  ark: '火山方舟 · Seedance',
}
export const canConfigure = hasLocalServer()
export const identity = ({ provider, baseUrl, model }) => ({ provider, baseUrl, model })

export async function studioRequest(route, data, signal) {
  if (!hasLocalServer()) throw new Error('请在本机启动项目服务后配置模型。')
  let response
  try {
    response = await fetch('/api/virashop/' + route, {
      method: data ? 'POST' : 'GET',
      redirect: 'error',
      cache: 'no-store',
      signal,
      headers: { 'X-ViraShop-Client': 'local', ...(data ? { 'Content-Type': 'application/json' } : {}) },
      body: data ? JSON.stringify(data) : undefined,
    })
  } catch (err) {
    if (signal?.aborted) throw err
    throw new Error('本地服务连接中断。请确认项目正在运行。')
  }
  const type = response.headers.get('content-type') || ''
  if (type.startsWith('video/mp4') && response.ok) return response.blob()
  if (!type.includes('application/json')) throw new Error('未检测到模型服务，请在项目目录运行 npm run dev。')
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || '请求未完成，请核对配置。')
  return result
}
export function useModels() {
  const [info, setInfo] = useState(null)
  const [problem, setProblem] = useState('')
  const [aiMode, setMode] = useState(false)
  const [jobs, setJobs] = usePref('modelVideos', [])
  const refresh = useCallback(async () => {
    if (!canConfigure) return
    try {
      const data = await studioRequest('config')
      setInfo(data)
      setProblem('')
    } catch (e) {
      setInfo(null)
      setProblem(e.message)
    }
  }, [])
  useEffect(() => {
    refresh()
  }, [refresh])
  async function configure(args) {
    const next = await studioRequest('config', { ...args, revision: info.revision })
    setInfo(next)
    if (!next.video.ready) setMode(false)
  }
  async function request(action, details, signal) {
    const config = action === 'text' ? info.text : info.video
    return studioRequest(action, { ...identity(config), ...details, revision: info.revision }, signal)
  }
  const add = (entry) => setJobs((items) => [entry, ...items.filter((x) => x.id !== entry.id)])
  const update = (id, value) =>
    setJobs((items) => items.map((job) => (job.id === id ? { ...job, ...value } : job)))
  const remove = (id) => setJobs((items) => items.filter((job) => job.id !== id))
  return {
    info,
    problem,
    refresh,
    configure,
    request,
    aiMode: !!(aiMode && info?.video.ready),
    setMode,
    jobs,
    add,
    update,
    remove,
  }
}
