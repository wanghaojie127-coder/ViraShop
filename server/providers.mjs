import { endpoint, isLoopback, send, StudioError } from './transport.mjs'
export function clean(field, max = 2000) {
  if (typeof field !== 'string' || !field.trim() || field.length > max)
    throw new StudioError('请填写有效内容，最多 ' + max + ' 个字符。')
  return field.trim()
}
export function setup(kind, raw = {}, previous) {
  const provider = kind === 'text' ? 'chat' : raw.provider || 'dashscope'
  if (kind === 'video' && !['dashscope', 'ark'].includes(provider))
    throw new StudioError('请选择已支持的视频协议。')
  const url = endpoint(clean(raw.baseUrl, 512))
  const baseUrl = url.href.replace(/\/+$/, '')
  const model = clean(raw.model, 160)
  if (/\s|[<>{}]/.test(model)) throw new StudioError('请填写服务商控制台提供的模型 ID。')
  const mayReuse = raw.keepKey === true && baseUrl === previous?.baseUrl && provider === previous?.provider
  const key = (typeof raw.key === 'string' ? raw.key.trim() : '') || (mayReuse ? previous.key : '')
  if ((!key && !isLoopback(url.hostname)) || key.length > 4096 || /[^\x21-\x7e]/.test(key))
    throw new StudioError('请为此地址填写有效的 API Key。切换服务地址后需重新填写。')
  return { provider, baseUrl, model, key }
}
export function fromEnv(env, kind) {
  const prefix = 'VIRASHOP_' + kind.toUpperCase() + '_'
  const input = {
    baseUrl: env[prefix + 'BASE_URL'],
    model: env[prefix + 'MODEL'],
    key: env[prefix + 'API_KEY'],
    provider: env[prefix + 'PROVIDER'],
  }
  if (!input.baseUrl && !input.model && !input.key) return null
  try {
    return setup(kind, input)
  } catch {
    return { error: '环境变量配置不完整，请检查 ' + prefix + ' 相关项。' }
  }
}
export function summary(config) {
  if (!config || config.error) return { ready: false, error: config?.error }
  const { model, baseUrl, provider } = config
  return { ready: true, model, baseUrl, provider, hasKey: !!config.key }
}
export function extractCaptions(str) {
  let data
  try {
    data = JSON.parse(
      str
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
    )
  } catch {}
  const lines = Array.isArray(data) ? data : data?.lines
  if (
    !Array.isArray(lines) ||
    lines.length !== 4 ||
    lines.some((l) => typeof l !== 'string' || !l.trim() || l.trim().length > 64)
  ) {
    throw new StudioError('模型应返回四条不超过 64 个字符的字幕。原文未改动。', 502)
  }
  return lines.map((l) => l.trim().replace(/\s+/g, ' '))
}
export async function textCompletion(config, input, signal) {
  const captions = input.action === 'captions'
  if (!captions && input.action !== 'prompt') throw new StudioError('不支持的文字任务。')
  const language = input.lang === 'en' ? '英语' : '简体中文'
  const prompt = clean(input.prompt)
  const system = captions
    ? '你是跨境电商短视频文案编辑。按四个镜头各写一句' +
      language +
      '广告字幕，依次为开场、细节、展示、收尾。每句不超过 38 个字符，不得杜撰参数、背书、价格或功效。只返回 JSON 对象 {"lines":["","","",""]}，不加 Markdown。'
    : '你是商品广告导演。用简体中文将用户描述改写成一段可直接提交给文生视频模型的提示词，写清商品外观、环境、构图、运镜和收尾。保留原商品名称及品牌，不增加未经提供的功效、价格或参数。只返回提示词正文，不超过 430 个字符。'
  let content = prompt
  if (captions) {
    if (!Array.isArray(input.shots) || input.shots.length !== 4) throw new StudioError('需要四个分镜。')
    content += '\n四个镜头\n' + input.shots.map((s) => clean(s, 150)).join('\n')
  }
  const data = {
    model: config.model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content },
    ],
    stream: false,
  }
  const response = await send(new URL(config.baseUrl + '/chat/completions'), {
    method: 'POST',
    data,
    key: config.key,
    signal,
  })
  const answer = response?.choices?.[0]?.message?.content
  if (typeof answer !== 'string' || !answer.trim())
    throw new StudioError('模型没有返回有效文本，请核对 Chat Completions 兼容性。', 502)
  if (captions) return { lines: extractCaptions(answer) }
  if (answer.trim().length > 2000) throw new StudioError('模型输出过长，请缩短输入后再试。', 502)
  return { prompt: answer.trim() }
}

export function videoRequest(config, input) {
  const prompt = clean(input.prompt)
  const { ratio, duration } = input
  if (!['9:16', '16:9'].includes(ratio) || ![5, 10, 15].includes(duration))
    throw new StudioError('请选择支持的视频参数。')
  const model = config.model
  if (config.provider === 'ark') {
    return {
      path: '/contents/generations/tasks',
      data: { model, content: [{ type: 'text', text: prompt }], duration, ratio, resolution: '720p' },
    }
  }
  return {
    path: '/services/aigc/video-generation/video-synthesis',
    asyncTask: true,
    data: {
      model,
      input: { prompt },
      parameters: { size: ratio === '9:16' ? '720*1280' : '1280*720', duration },
    },
  }
}
export function taskId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(value))
    throw new StudioError('未能识别任务 ID，请到模型平台检查任务记录。', 502)
  return value
}
export async function submit(config, input, signal) {
  const { path, data, asyncTask } = videoRequest(config, input)
  const result = await send(new URL(config.baseUrl + path), {
    method: 'POST',
    data,
    key: config.key,
    asyncTask,
    signal,
  })
  return { taskId: taskId(config.provider === 'ark' ? result?.id : result?.output?.task_id) }
}
export async function poll(config, id, signal) {
  const ark = config.provider === 'ark'
  const path = (ark ? '/contents/generations/tasks/' : '/tasks/') + taskId(id)
  const response = await send(new URL(config.baseUrl + path), { key: config.key, signal })
  const status = String(ark ? response?.status : response?.output?.task_status).toLowerCase()
  if (['running', 'pending', 'queued', 'submitted', 'processing'].includes(status)) {
    return { status: ['queued', 'pending', 'submitted'].includes(status) ? 'waiting' : 'running' }
  }
  if (['failed', 'expired', 'cancelled', 'canceled', 'unknown'].includes(status)) {
    return { status: 'failed', error: '平台返回 ' + status + '，请凭任务 ID 在服务商控制台核对。' }
  }
  const link = ark ? response?.content?.video_url : response?.output?.video_url
  if (status !== 'succeeded' || !link)
    throw new StudioError('没有找到可下载的视频，请核对接口协议和任务 ID。', 502)
  // Only the result of the configured provider can supply the URL.
  const fileURL = endpoint(link, { resource: true, localOrigin: new URL(config.baseUrl).origin })
  return send(fileURL, { binary: true, signal })
}
