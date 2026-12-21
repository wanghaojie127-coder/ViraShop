import React, { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  Check,
  CircleCheck,
  Download,
  Film,
  KeyRound,
  LoaderCircle,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
  Video,
  WandSparkles,
} from 'lucide-react'
import { Dialog, useStudio } from './common'
import { uid } from './data'
import { useFile, putFile, download, friendlyDate, removeFile } from './storage'
import { canConfigure, identity, providerNames } from './models'
import './models.css'

const help = {
  chat: [
    'https://…/v1',
    '例如 qwen-plus，或你的本地模型',
    '兼容 OpenAI Chat Completions。填写基础地址，服务会追加 /chat/completions。',
  ],
  dashscope: [
    'https://工作空间ID.cn-beijing.maas.aliyuncs.com/api/v1',
    'wan2.6-t2v',
    '使用万相文生视频的 size 接口，地址以 /api/v1 结尾。请按自己的业务空间和地域填写。',
  ],
  ark: [
    'https://ark.cn-beijing.volces.com/api/v3',
    '模型 ID 或推理接入点 ID',
    '使用方舟视频任务接口，地址以 /api/v3 结尾。请填已开通文生视频能力的模型。',
  ],
}
function ConfigFields({ kind, onSaved }) {
  const { models } = useStudio()
  const current = models.info[kind]
  const [provider, switchProvider] = useState(current.provider || (kind === 'text' ? 'chat' : 'dashscope'))
  const [baseUrl, url] = useState(current.baseUrl || ''),
    [model, name] = useState(current.model || ''),
    [key, secret] = useState('')
  const [error, problem] = useState(''),
    [busy, wait] = useState(false)
  const info = help[provider]
  const canKeep =
    current.hasKey && current.provider === provider && current.baseUrl === baseUrl.trim().replace(/\/+$/, '')
  function changeProvider(id) {
    switchProvider(id)
    url(id === 'ark' ? help.ark[0] : '')
    name(id === 'dashscope' ? 'wan2.6-t2v' : '')
    secret('')
    problem('')
  }
  async function save(operation) {
    if (busy) return
    wait(true)
    problem('')
    try {
      await models.configure({
        kind,
        operation,
        ...(operation === 'save' ? { baseUrl, provider, model, key, keepKey: canKeep } : {}),
      })
      secret('')
      onSaved(
        operation === 'save'
          ? '已保存到当前服务进程，尚未调用模型。'
          : operation === 'disable'
            ? '已在当前进程停用。'
            : '已恢复启动时的配置。'
      )
    } catch (e) {
      problem(e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault()
        save('save')
      }}
      autoComplete="off"
    >
      {kind === 'video' ? (
        <label>
          视频接口协议
          <select value={provider} aria-label="视频接口协议" onChange={(e) => changeProvider(e.target.value)}>
            <option value="dashscope">{providerNames.dashscope}</option>
            <option value="ark">{providerNames.ark}</option>
          </select>
        </label>
      ) : null}
      <label>
        API 基础地址
        <input
          aria-label="API 基础地址"
          autoComplete="off"
          type="url"
          placeholder={info[0]}
          value={baseUrl}
          onChange={(e) => {
            url(e.target.value)
            secret('')
          }}
          required
          maxLength={512}
        />
      </label>
      <p className="config-note">{info[2]}</p>
      <label>
        模型 ID
        <input
          aria-label="模型 ID"
          placeholder={info[1]}
          value={model}
          onChange={(e) => name(e.target.value)}
          required
          maxLength={160}
          autoComplete="off"
        />
      </label>
      <label>
        API Key
        <input
          type="password"
          autoComplete="new-password"
          aria-label="API Key"
          placeholder={canKeep ? '已配置，留空沿用原密钥' : '输入自己的密钥，本机免鉴权服务可留空'}
          value={key}
          onChange={(e) => secret(e.target.value)}
          maxLength={4096}
        />
      </label>
      <p className="config-note">
        只填写你信任的地址。密钥仅保存在本机服务进程中。要长期保存，请使用项目目录的 .env.local。
      </p>
      {(error || current.error) && (
        <p role="alert" className="entry-error">
          {error || current.error}
        </p>
      )}
      <div className="config-actions">
        <button className="quiet" type="button" disabled={busy} onClick={() => save('reset')}>
          <RefreshCw size={14} />
          恢复启动配置
        </button>
        {current.ready && (
          <button className="quiet" type="button" disabled={busy} onClick={() => save('disable')}>
            停用
          </button>
        )}
        <button className="btn primary" disabled={busy} type="submit">
          <Check size={16} />
          保存配置
        </button>
      </div>
    </form>
  )
}
export function ModelSettings({ initial = 'text' }) {
  const { models, close, go } = useStudio()
  const [tab, setTab] = useState(initial),
    [message, setMessage] = useState('')
  const { info, problem } = models
  useEffect(() => {
    models.refresh()
  }, [models.refresh])
  return (
    <Dialog title="模型设置" kind="model-dialog" sub="本地演示可直接使用。文本、视频模型可独立配置。">
      {!canConfigure ? (
        <div className="model-info">
          <KeyRound />
          <h3>当前为纯本地演示</h3>
          <p>
            单文件和静态站点不会接收密钥。要接入自己的模型，请下载项目，运行 npm ci 和 npm run
            dev，再用终端提供的本机地址打开工作台。
          </p>
        </div>
      ) : problem ? (
        <div className="model-info">
          <p role="alert">{problem}</p>
          <button className="btn" onClick={models.refresh}>
            重新读取
          </button>
        </div>
      ) : info ? (
        <>
          <div className="model-tabs">
            {[
              ['text', '文本模型', '优化提示词、生成四段字幕'],
              ['video', '视频模型', '根据文字生成新的商品视频'],
            ].map(([k, label, description]) => (
              <button
                key={k}
                aria-pressed={k === tab}
                onClick={() => {
                  setTab(k)
                  setMessage('')
                }}
              >
                <span>
                  {k === 'video' ? <Video size={17} /> : <Sparkles size={16} />}
                  {label}
                  <em className={info[k].ready ? 'configured' : ''}>{info[k].ready ? '已配置' : '未配置'}</em>
                </span>
                <small>{description}</small>
              </button>
            ))}
          </div>
          {message && (
            <div className="saved-model" role="status">
              <CircleCheck size={16} />
              {message}
            </div>
          )}
          <ConfigFields key={tab + info.revision} kind={tab} onSaved={setMessage} />
          {info[tab].ready && (
            <button
              className="model-continue"
              onClick={() => {
                models.setMode(tab === 'video')
                go('home')
                close()
              }}
            >
              {tab === 'video' ? '切换到 AI 文生视频' : '回工作台使用 AI 优化'}
              <ArrowRight size={15} />
            </button>
          )}
        </>
      ) : (
        <p>正在读取本地设置…</p>
      )}
    </Dialog>
  )
}
function CallInfo({ config, children }) {
  return (
    <div className="call-info">
      <div>
        <strong>{config.model}</strong>
        <span>{new URL(config.baseUrl).host}</span>
      </div>
      <p>{children}服务商可能按你的账号计费，请核对模型和用量后再确认。</p>
    </div>
  )
}
export function PromptDialog() {
  const { models, text, setText, close } = useStudio()
  const [result, set] = useState(''),
    [problem, error] = useState(''),
    [waiting, loading] = useState(false)
  const ref = useRef()
  useEffect(() => () => ref.current?.abort(), [])
  async function send() {
    if (waiting || !text.trim()) return
    loading(true)
    error('')
    ref.current = new AbortController()
    try {
      const r = await models.request(
        'text',
        { confirmed: true, action: 'prompt', prompt: text },
        ref.current.signal
      )
      set(r.prompt)
    } catch (e) {
      if (!ref.current.signal.aborted) error(e.message)
    } finally {
      loading(false)
    }
  }
  return (
    <Dialog
      title="AI 优化提示词"
      kind="model-dialog"
      sub="先看改写结果，再决定是否替换。"
      footer={
        <>
          <button className="btn" onClick={close}>
            {waiting ? '停止等待' : '保留原文'}
          </button>
          {result ? (
            <button
              className="btn primary"
              disabled={!result.trim()}
              onClick={() => {
                setText(result)
                close()
              }}
            >
              使用新提示词
            </button>
          ) : (
            <button className="btn primary" onClick={send} disabled={waiting || !text.trim()}>
              {waiting ? <LoaderCircle className="spin" size={16} /> : <WandSparkles size={16} />}
              {waiting ? '正在改写' : '确认调用 1 次'}
            </button>
          )}
        </>
      }
    >
      <div className="form-grid">
        <label>当前提示词</label>
        <p className="prompt-copy">{text || '请先填写商品描述。'}</p>
        {result ? (
          <label>
            改写结果
            <textarea value={result} onChange={(e) => set(e.target.value)} maxLength={2000} rows={5} />
          </label>
        ) : (
          <CallInfo config={models.info.text}>仅向文本模型发送上方描述和改写指令，调用 1 次。</CallInfo>
        )}
        {problem && (
          <p className="entry-error" role="alert">
            {problem}
          </p>
        )}
      </div>
    </Dialog>
  )
}
export function CaptionAssistant({ job, product, onApply }) {
  const { models } = useStudio()
  const [show, setShow] = useState(false),
    [lines, setLines] = useState(null),
    [waiting, setWait] = useState(false),
    [error, problem] = useState('')
  const controller = useRef()
  useEffect(() => () => controller.current?.abort(), [])
  if (!models.info?.text.ready || !job.subtitles) return null
  async function send() {
    if (waiting) return
    setWait(true)
    problem('')
    controller.current = new AbortController()
    try {
      const r = await models.request(
        'text',
        { action: 'captions', confirmed: true, prompt: job.prompt, lang: job.lang, shots: product.images },
        controller.current.signal
      )
      setLines(r.lines)
    } catch (e) {
      problem(e.message)
    } finally {
      setWait(false)
    }
  }
  return (
    <div className="caption-ai">
      {!show ? (
        <button className="text-link" onClick={() => setShow(true)}>
          <Sparkles size={15} />
          AI 写字幕
        </button>
      ) : (
        <>
          {lines ? (
            <ol>
              {lines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          ) : (
            <CallInfo config={models.info.text}>
              发送商品提示词与四段镜头描述，调用 1 次生成{job.lang === 'zh' ? '中文' : '英文'}字幕。
            </CallInfo>
          )}
          {error && (
            <p className="entry-error" role="alert">
              {error}
            </p>
          )}
          <div className="config-actions">
            <button
              className="quiet"
              disabled={waiting}
              onClick={() => {
                setShow(false)
                setLines(null)
                problem('')
              }}
            >
              保留原字幕
            </button>
            {lines ? (
              <button
                className="btn compact primary"
                onClick={() => {
                  onApply(lines)
                  setShow(false)
                  setLines(null)
                }}
              >
                使用这四句
              </button>
            ) : (
              <button className="btn compact primary" disabled={waiting} onClick={send}>
                {waiting ? '正在生成…' : '确认调用 1 次'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function VideoRequest({ params }) {
  const { models, open, close, text } = useStudio()
  const config = models.info.video
  const [request, set] = useState(params)
  const [waiting, busy] = useState(false),
    [error, problem] = useState('')
  const submitting = useRef(false)
  async function create() {
    if (submitting.current || !text.trim()) return
    submitting.current = true
    busy(true)
    problem('')
    try {
      const { taskId } = await models.request('video', { ...request, prompt: text, confirmed: true })
      const job = {
        id: uid(),
        taskId,
        ...identity(config),
        ...request,
        prompt: text,
        date: Date.now(),
        state: 'waiting',
      }
      models.add(job)
      open('videoJob', { id: job.id })
    } catch (e) {
      problem(e.message + ' 提交结果不确定时，请先到服务商控制台查记录，避免重复扣费。')
    } finally {
      submitting.current = false
      busy(false)
    }
  }
  return (
    <Dialog
      title="确认生成 AI 视频"
      kind="model-dialog"
      sub="文生视频 · 仅发送提示词与视频规格"
      onExit={() => !waiting && close()}
      footer={
        <>
          <button className="btn" disabled={waiting} onClick={close}>
            返回编辑
          </button>
          <button className="btn primary" disabled={waiting || !text.trim()} onClick={create}>
            {waiting ? <LoaderCircle className="spin" size={16} /> : <Video size={16} />}
            {waiting ? '提交中' : '确认提交 1 条'}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <p className="prompt-copy">{text}</p>
        <VideoSettings value={request} onChange={set} />
        <CallInfo config={config}>
          将创建 1 条 {request.duration} 秒、{request.ratio}、720P
          的视频任务。音频与水印由服务商决定。提交后关闭页面不会取消任务。
        </CallInfo>
        {error && (
          <p className="entry-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  )
}
export function VideoSettings({ value, onChange }) {
  return (
    <div className="ai-options">
      <div>
        <span>视频时长</span>
        <div className="seg">
          {[5, 10, 15].map((t) => (
            <button
              key={t}
              aria-pressed={t === value.duration}
              onClick={() => onChange({ ...value, duration: t })}
            >
              {t}s
            </button>
          ))}
        </div>
      </div>
      <div>
        <span>画面比例</span>
        <div className="seg">
          {['9:16', '16:9'].map((r) => (
            <button key={r} aria-pressed={r === value.ratio} onClick={() => onChange({ ...value, ratio: r })}>
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
export const modelStatus = { waiting: '排队中', running: '生成中', failed: '生成失败', ready: '已完成' }
export function VideoJob({ id }) {
  const { models, close, go, setText, open } = useStudio()
  const job = models.jobs.find((x) => x.id === id)
  const file = useFile(job?.state === 'ready' ? id : undefined)
  const [error, setError] = useState(''),
    [retry, refresh] = useState(0)
  const config = models.info?.video
  const [stopped, stop] = useState(false)
  const pending = ['waiting', 'running'].includes(job?.state)
  const canPoll =
    config?.ready &&
    config.baseUrl === job?.baseUrl &&
    config.model === job?.model &&
    config.provider === job?.provider
  useEffect(() => {
    if (!pending || !canPoll || stopped) return
    const ctrl = new AbortController()
    let timer
    const start = Date.now()
    let status = job.state
    async function check() {
      try {
        const response = await models.request('status', { ...identity(job), taskId: job.taskId }, ctrl.signal)
        if (ctrl.signal.aborted) return
        if (response instanceof Blob) {
          const persisted = await putFile(id, response)
          models.update(id, { state: 'ready', bytes: response.size, persisted })
          return
        }
        if (response.status === 'failed') {
          models.update(id, { state: 'failed', error: response.error })
          return
        }
        if (response.status !== status) {
          status = response.status
          models.update(id, { state: status })
        }
        if (Date.now() - start >= 15 * 60 * 1000) {
          setError('已暂停自动查询，可继续查询同一任务。')
          return
        }
        timer = setTimeout(check, 7000)
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e.message)
      }
    }
    // Defer the first check so a StrictMode replay cannot issue two concurrent requests.
    timer = setTimeout(check, 0)
    return () => {
      ctrl.abort()
      clearTimeout(timer)
    }
  }, [id, retry, stopped, canPoll, pending, models.info?.revision])
  if (!job) return null
  return (
    <Dialog
      title={modelStatus[job.state] + ' · AI 视频'}
      sub={providerNames[job.provider] + ' · ' + job.model}
      kind="model-dialog remote-film"
      footer={
        <>
          <button className="btn" onClick={() => go('projects')}>
            项目管理
          </button>
          {job.state === 'ready' && file ? (
            <button className="btn primary" onClick={() => download(file, 'ViraShop-AI-' + job.taskId + '.mp4')}>
              <Download size={16} />
              下载 MP4
            </button>
          ) : pending ? (
            <button className="btn primary" onClick={close}>
              稍后再看
            </button>
          ) : (
            <button
              className="btn primary"
              onClick={() => {
                setText(job.prompt)
                models.setMode(!!config?.ready)
                go('home')
              }}
            >
              复用提示词
            </button>
          )}
        </>
      }
    >
      <div className="form-grid">
        {file ? (
          <video key={file} className="preview" controls playsInline src={file} muted autoPlay loop />
        ) : job.state === 'ready' ? (
          <p>{file === null ? '正在加载…' : '此浏览器没有保存该文件，请到服务商控制台查看。'}</p>
        ) : null}
        {pending && (
          <div className="task-cloud">
            {canPoll && !error && !stopped ? (
              <>
                <LoaderCircle size={23} className="spin" />
                <strong>正在查询原任务</strong>
                <button className="quiet" onClick={() => stop(true)}>
                  <Pause size={14} />
                  暂停查询
                </button>
              </>
            ) : canPoll ? (
              <button
                className="btn"
                onClick={() => {
                  stop(false)
                  setError('')
                  refresh((n) => n + 1)
                }}
              >
                <RefreshCw size={16} />
                继续查询原任务
              </button>
            ) : (
              <>
                <span>请恢复此任务使用的视频接口和模型配置。</span>
                <button className="btn" onClick={() => open('settings', { initial: 'video' })}>
                  去配置
                </button>
              </>
            )}
          </div>
        )}
        {(error || job.error) && (
          <p className="entry-error" role="alert">
            {error || job.error}
          </p>
        )}
        {pending && (
          <p className="hint">
            关闭此窗口会暂停查询，平台可能继续生成并计费。可在项目管理中重开原任务，不会重复提交。
          </p>
        )}
        {job.state === 'ready' && (
          <p className="hint">
            {job.persisted ? '成片已保存到当前浏览器，建议下载备份。' : '仅本次可用，请立即下载。'}
          </p>
        )}
        <div className="job-meta">
          <div>任务 ID　{job.taskId}</div>
          <div>
            请求规格　{job.duration} 秒 · {job.ratio} · 720P
          </div>
          <div>创建时间　{friendlyDate(job.date)}</div>
          <div>服务地址　{job.baseUrl}</div>
        </div>
        <p className="prompt-copy">{job.prompt}</p>
      </div>
    </Dialog>
  )
}
export function ModelTile({ job }) {
  const { open, models, close } = useStudio()
  const movie = useFile(job.state === 'ready' ? job.id : undefined)
  function display() {
    open('videoJob', { id: job.id })
  }
  function remove() {
    const pending = ['waiting', 'running'].includes(job.state)
    open('confirm', {
      text: pending ? '删除本地记录？平台任务将继续且可能计费。' : '删除本地 AI 视频记录？',
      cb: async () => {
        await removeFile(job.id)
        models.remove(job.id)
        close()
      },
    })
  }
  return (
    <article className="project-card">
      <button className="project-pic ai-pic" onClick={display} aria-label={'查看 AI 视频 ' + job.taskId}>
        {movie ? <video src={movie} muted playsInline preload="metadata" /> : <Film size={34} />}
        <span className="status">{modelStatus[job.state]}</span>
        <span className="play">
          <Play size={20} fill="currentColor" />
        </span>
      </button>
      <div className="project-caption">
        <div>
          <strong title={job.prompt}>{job.prompt}</strong>
          <span>
            AI · {job.duration}s · {job.ratio}
          </span>
          <small>{friendlyDate(job.date)}</small>
        </div>
        <div>
          <button className="btn compact" onClick={display}>
            {job.state === 'ready' ? '查看成片' : '查看任务'}
          </button>
          <button className="iconbox" aria-label={'删除 AI 视频 ' + job.taskId} onClick={remove}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  )
}
