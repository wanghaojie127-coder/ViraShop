import React, { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  CircleCheck,
  CirclePlay,
  Clapperboard,
  Copy,
  Download,
  Heart,
  LoaderCircle,
  Pencil,
  Play,
  Upload,
  Zap,
} from 'lucide-react'
import { Dialog, Preview, Specs, Params, useStudio } from './common'
import { CaptionAssistant } from './ModelStudio'
import { media, getPreset, presets, order, stages, ratioDimensions, uid } from './data'
import { useFile, friendlyDate, putFile, download, downloadText } from './storage'

export function PresetsDialog({ miss, intent }) {
  const { active, homeSelect, open, edit, models, route } = useStudio()
  function choose(id) {
    if (intent === 'link') return open('template', { id, mode: 'link' })
    if (intent === 'scripts') return edit(id)
    if (intent === 'breakdown' || intent === 'replica') return open('template', { id, mode: 'breakdown' })
    if (intent === 'prompt') return open('copy', { id, mode: 'prompt' })
    homeSelect(id)
  }
  return (
    <Dialog
      title="选择预设提示词"
      kind="preset-dialog"
      sub={
        miss
          ? '没有找到对应的预设。请从下面六组画面中选择一组。'
          : route === 'home' && models.aiMode && !intent
            ? '仅带入示例提示词，视频画面由你配置的模型生成。'
            : '选择商品与风格，带入对应的镜头、音乐和分镜文案。'
      }
    >
      <div className="preset-list">
        {order.map(getPreset).map((p) => (
          <button
            key={p.id}
            className="preset-option"
            onClick={() => choose(p.id)}
            aria-pressed={active === p.id}
            aria-label={'选择' + p.title}
          >
            <img src={media(p.cover)} alt={p.product.name} />
            <span>
              <small>
                {p.product.brand} · {p.product.name}
              </small>
              <strong>{p.title}</strong>
              <span>{p.prompt}</span>
              <b>
                {intent ? '使用此示例' : '使用提示词'} <ArrowRight size={14} />
              </b>
            </span>
            {p.id === active && <CircleCheck size={19} className="picked" />}
          </button>
        ))}
      </div>
    </Dialog>
  )
}
export function TemplateDialog({ id, mode, reference }) {
  const { homeSelect, edit, fav, favorites, lang, open, options } = useStudio()
  const [choice, pick] = useState(id)
  const p = getPreset(choice),
    prod = p.product
  const analyze = mode === 'breakdown'
  const favd = favorites.includes(choice)
  const refURL = useFile(reference?.id)
  return (
    <Dialog
      kind="studio-dialog"
      title={(analyze ? '视频脚本解析 · ' : mode === 'link' ? '商品信息 · ' : '') + p.title}
      sub={
        <span className="inline-meta">
          <b>{prod.type}</b>
          {prod.brand} · {prod.name} <span>预设样片</span>
        </span>
      }
    >
      <div className="studio-cols">
        <div className="left-film">
          <Preview p={p} />
          <button className={'resource-note' + (favd ? ' hearted' : '')} onClick={() => fav(p.id)}>
            {favd ? <Heart size={15} fill="currentColor" /> : <Heart size={15} />}
            {favd ? '已收藏' : '收藏模板'}
          </button>
        </div>
        <div className="right-panel">
          <div className="inside-scroll">
            {reference && (
              <section className="reference-panel">
                {refURL &&
                  (reference.type.startsWith('image/') ? (
                    <img src={refURL} alt="上传的参考素材" />
                  ) : (
                    <video src={refURL} preload="metadata" controls playsInline />
                  ))}
                <div>
                  <h3>参考素材</h3>
                  <small title={reference.name}>{reference.name}</small>
                  <p>
                    {refURL === null
                      ? '正在读取参考文件…'
                      : !refURL
                        ? '未找到本地文件。'
                        : '仅供对照，成片使用「' + p.title + '」的预设画面。'}
                  </p>
                </div>
              </section>
            )}
            <section className="outline">
              <h3>{analyze ? '商品信息' : '模板介绍'}</h3>
              <p>{prod.pitch}</p>
            </section>
            <section className="outline">
              <h3>{analyze ? '核心卖点' : '目标人群'}</h3>
              <p>{analyze ? prod.details.join(' · ') : prod.target}</p>
            </section>
            <section className="surface">
              <h3>商品风格</h3>
              <div className="twins">
                {presets
                  .filter((x) => x.product === prod)
                  .map((x) => (
                    <button aria-pressed={x.id === p.id} key={x.id} onClick={() => pick(x.id)}>
                      <img src={media(x.cover)} alt="" />
                      <span>
                        {x.style}
                        <small>{x.music}</small>
                      </span>
                      {x.id === p.id && <Check size={15} />}
                    </button>
                  ))}
              </div>
              {!analyze && (
                <div className="points">
                  {prod.details.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
            </section>
            {analyze ? (
              <section className="surface">
                <h3>四段镜头脚本</h3>
                {p.frames.map((f, i) => (
                  <div className="shot-info" key={f}>
                    <img alt="" src={media(f)} />
                    <div>
                      <span>
                        0{i + 1} · {stages[i]} · {i * 2.5}–{(i + 1) * 2.5}s
                      </span>
                      <p>{prod.images[i]}</p>
                      <strong>{p[lang][i]}</strong>
                    </div>
                  </div>
                ))}
              </section>
            ) : (
              <section className="surface">
                <h3>模板提示词</h3>
                <p>{p.prompt}</p>
              </section>
            )}
            <div className="local-text">固定商品画面 · 可编辑字幕 · 在当前浏览器合成</div>
          </div>
          <div className="panel-actions">
            <button className="btn" onClick={() => homeSelect(p.id)}>
              带入工作台
            </button>
            <button
              className="btn primary"
              onClick={() =>
                edit(p.id, { origin: analyze ? '爆款复刻' : mode === 'link' ? '链接生视频' : '爆款模板' })
              }
            >
              <Clapperboard size={17} />
              {analyze ? '使用此脚本' : '使用模板'}
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
export function JobEditor({ cfg }) {
  const { close, open, remember, generate, notify } = useStudio()
  const [job, set] = useState(cfg)
  const [languageLines, setLines] = useState({ [cfg.lang]: [...cfg.lines] })
  const [focus, setFocus] = useState(0),
    [tab, tabTo] = useState('story')
  const p = getPreset(job.preset),
    product = p.product
  const video = useRef(null)
  const tweak = (change) => set((prev) => ({ ...prev, ...change }))
  const changeLang = (key) => {
    if (key === job.lang) return
    setLines((x) => ({ ...x, [job.lang]: [...job.lines] }))
    tweak({ lang: key, lines: languageLines[key] || [...p[key]] })
  }
  function updateLine(i, s) {
    const lines = [...job.lines]
    lines[i] = s
    tweak({ lines })
  }
  function seek(i) {
    const v = video.current
    if (v) {
      v.pause()
      v.currentTime = 2.5 * i + 0.95
    }
    setFocus(i)
  }
  const timing = (i) => +((i * job.duration) / 4).toFixed(2)
  const dirty = JSON.stringify(job) !== JSON.stringify(cfg)
  const [confirm, asking] = useState(false)
  const exit = () => (confirm ? asking(false) : dirty ? asking(true) : close())
  function sourceText() {
    const body =
      product.brand +
      ' · ' +
      p.title +
      '\n' +
      job.prompt +
      '\n\n' +
      job.lines
        .map((s, i) => [timing(i) + '–' + timing(i + 1) + 's  ' + stages[i], product.images[i], s].join('\n'))
        .join('\n\n')
    downloadText(body, product.brand + '-' + p.title + '-脚本.txt')
  }
  return (
    <Dialog title={'确认分镜 · ' + p.title} sub={<Specs cfg={job} />} kind="studio-dialog editor" onExit={exit}>
      <div className="studio-cols" inert={confirm}>
        <div className="left-film">
          <div className="film-frame">
            <Preview
              videoRef={video}
              p={p}
              muted={!job.music}
              onTime={(e) => setFocus(Math.min(3, Math.floor(e.currentTarget.currentTime / 2.5)))}
            />
            {job.subtitles && job.lines[focus] && (
              <div className={'preview-sub' + (p.id >= 4 ? ' serif' : '')}>
                <small>
                  {product.brand}　/　0{focus + 1}
                </small>
                <strong
                  style={{
                    fontSize:
                      Math.min(
                        7,
                        120 /
                          Array.from(job.lines[focus]).reduce(
                            (n, c) => n + (c.charCodeAt(0) > 255 ? 1 : 0.57),
                            0
                          )
                      ) + 'cqw',
                  }}
                >
                  {job.lines[focus]}
                </strong>
              </div>
            )}
          </div>
          <div className="resource-note">
            <CirclePlay size={15} />
            分镜预览 · 原始画面 10s
          </div>
        </div>
        <div className="right-panel">
          <div className="inside-scroll">
            <div className="section-tabs">
              <button aria-pressed={tab === 'story'} onClick={() => tabTo('story')}>
                分镜脚本
              </button>
              <button aria-pressed={tab === 'params'} onClick={() => tabTo('params')}>
                视频设置
              </button>
              <button className="quiet" onClick={sourceText}>
                <Download size={15} />
                下载脚本
              </button>
            </div>
            {tab === 'story' ? (
              <>
                <div className="line-tools">
                  <div className="field-label">镜头字幕</div>
                  <div className="chips small">
                    <button
                      aria-pressed={job.subtitles && job.lang === 'en'}
                      onClick={() => {
                        changeLang('en')
                        tweak({ subtitles: true })
                      }}
                    >
                      英文
                    </button>
                    <button
                      aria-pressed={job.subtitles && job.lang === 'zh'}
                      onClick={() => {
                        changeLang('zh')
                        tweak({ subtitles: true })
                      }}
                    >
                      中文
                    </button>
                    <button aria-pressed={!job.subtitles} onClick={() => tweak({ subtitles: false })}>
                      无字幕
                    </button>
                  </div>
                </div>
                <CaptionAssistant
                  key={job.lang}
                  job={job}
                  product={product}
                  onApply={(lines) => tweak({ lines })}
                />
                <div className="shot-list">
                  {p.frames.map((f, i) => (
                    <div className={'shot' + (focus === i ? ' focused' : '')} key={f}>
                      <button className="shot-photo" onClick={() => seek(i)} aria-label={'预览镜头 ' + (i + 1)}>
                        <img alt="" src={media(f)} />
                        <Play size={14} fill="currentColor" />
                      </button>
                      <div className="shot-detail">
                        <div className="shot-label">
                          <strong>
                            0{i + 1} · {stages[i]}
                          </strong>
                          <span>
                            {timing(i)}–{timing(i + 1)}s
                          </span>
                        </div>
                        <p>{product.images[i]}</p>
                        {job.subtitles && (
                          <input
                            aria-label={'镜头 ' + (i + 1) + ' 字幕'}
                            placeholder="输入这段的字幕"
                            value={job.lines[i]}
                            maxLength={64}
                            onFocus={() => seek(i)}
                            onChange={(e) => updateLine(i, e.target.value)}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="local-text">画面来自预设素材。修改的字幕会写入成片。</div>
              </>
            ) : (
              <>
                <div className="surface">
                  <h3>预设提示词</h3>
                  <p>{job.prompt}</p>
                </div>
                <div className="surface">
                  <Params inline value={job} set={set} />
                </div>
                <div className="local-text">
                  配乐 · {job.music ? p.music : '关闭'}。非竖屏使用背景延展，调整时长会改变镜头节奏。
                </div>
              </>
            )}
          </div>
          <div className="panel-actions">
            <button className="btn" onClick={() => remember(job)}>
              <Bookmark size={16} />
              存草稿
            </button>
            <button className="btn primary" onClick={() => generate(job)}>
              <Zap fill="currentColor" size={18} />
              生成视频
            </button>
          </div>
        </div>
      </div>
      {confirm && (
        <div className="inset-cover" role="alertdialog" aria-label="离开分镜编辑">
          <div>
            <h3>保留刚才的修改吗？</h3>
            <p>存为草稿后，可以在项目管理中继续编辑。</p>
            <div className="flex">
              <button autoFocus className="btn" onClick={() => asking(false)}>
                继续编辑
              </button>
              <button className="btn" onClick={close}>
                放弃修改
              </button>
              <button className="btn primary" onClick={() => remember(job)}>
                存草稿
              </button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  )
}
export function TaskDialog() {
  const { task, generate, close, go, cancelJob } = useStudio()
  if (!task) return null
  const { cfg, progress, error } = task
  const p = getPreset(cfg.preset)
  const labels = ['匹配预设素材', '合成画面与字幕', '封装 MP4']
  const step = progress < 6 ? 0 : progress < 95 ? 1 : 2
  return (
    <Dialog
      title={error ? '合成未完成' : '正在生成视频'}
      kind="small task"
      sub={<Specs cfg={cfg} />}
      footer={
        <>
          <button className="btn" onClick={cancelJob}>
            {error ? '返回编辑' : '取消合成'}
          </button>
          {error ? (
            <button className="btn primary" onClick={() => generate(cfg)}>
              重新尝试
            </button>
          ) : (
            <button className="btn primary" onClick={() => go('projects')}>
              在项目管理中查看
            </button>
          )}
        </>
      }
    >
      <div className="rendering">
        <img src={media(p.cover)} alt={p.product.name} />
        <div>
          <strong>
            {p.product.brand} · {p.title}
          </strong>
          {error ? (
            <>
              <p>{error}</p>
              <button
                className="text-link"
                onClick={() => download(media(p.video), p.product.brand + '-原始样片.mp4')}
              >
                <Download size={15} />
                下载原始样片（不含字幕）
              </button>
            </>
          ) : (
            <>
              <div className="render-label" role="status">
                <span>
                  <LoaderCircle size={15} className="spin" />
                  {labels[step]}
                </span>
                <b>{progress}%</b>
              </div>
              <progress aria-label="生成进度" max="100" value={progress} />
              <p>素材在本机处理，完成前请保持页面打开。</p>
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}
export function ResultDialog({ project, justMade }) {
  const { edit, go, close, copy } = useStudio()
  const { cfg, id, date, bytes, persisted } = project,
    p = getPreset(cfg.preset)
  const url = useFile(id)
  const [w, h] = ratioDimensions(cfg)
  const name =
    'ViraShop-' + p.product.brand + '-' + p.title + '-' + cfg.duration + 's-' + String(date).slice(-5) + '.mp4'
  return (
    <Dialog
      title={justMade ? '视频生成完成' : p.product.brand + ' · ' + p.title}
      kind="studio-dialog result"
      sub={
        <span className="inline-meta">
          <CircleCheck size={15} />
          {persisted ? '已保存至项目管理' : '临时成片，请立即下载'} · {friendlyDate(date)}
        </span>
      }
    >
      <div className="studio-cols">
        <div className="left-film">
          {url ? (
            <Preview p={p} src={url} auto muted />
          ) : (
            <div className="hint">
              {url === null ? '读取成片中…' : '当前浏览器没有找到此文件，可从分镜重新生成。'}
            </div>
          )}
        </div>
        <div className="right-panel">
          <div className="inside-scroll">
            <div className="result-name">
              <h3>
                {p.product.brand} {p.product.name}
              </h3>
              <span>{p.style}</span>
            </div>
            <div className="details-grid">
              {[
                ['视频时长', cfg.duration + ' 秒'],
                ['画面规格', w + ' × ' + h],
                ['文件大小', (bytes / 1048576).toFixed(2) + ' MB'],
                ['背景音乐', cfg.music ? p.music : '无声'],
              ].map(([k, v]) => (
                <div key={k}>
                  <span>{k}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <section className="surface">
              <h3>
                使用的提示词
                <button className="quiet" onClick={() => copy(cfg.prompt)}>
                  <Copy size={14} />
                  复制
                </button>
              </h3>
              <p>{cfg.prompt}</p>
            </section>
            {cfg.subtitles && (
              <section className="surface">
                <h3>成片字幕</h3>
                {cfg.lines.map((s, i) => (
                  <p key={i} className="result-line">
                    <small>0{i + 1}</small>
                    {s || '无字幕'}
                  </p>
                ))}
              </section>
            )}
            <div className="local-text">本地合成 · MP4 · 未发布</div>
          </div>
          <div className="panel-actions">
            <button className="btn" onClick={() => edit(p.id, cfg)}>
              <Pencil size={15} />
              重新编辑
            </button>
            <button className="btn primary" disabled={!url} onClick={() => download(url, name)}>
              <Download size={17} />
              下载 MP4
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}

export function AssetDialog({ item, from }) {
  const { close, setRefs, go, notify, open, active } = useStudio()
  const [file, change] = useState(null),
    [waiting, setWait] = useState(false)
  const [warning, err] = useState(''),
    [id, pick] = useState(active)
  const [preview, setUrl] = useState('')
  const stored = useFile(item?.id)
  useEffect(() => {
    if (!file) return
    const path = URL.createObjectURL(file)
    setUrl(path)
    return () => URL.revokeObjectURL(path)
  }, [file])
  const isImage = (item || file)?.type.startsWith('image/')
  const source = stored || preview
  function select(f) {
    if (!f) return
    if (
      !/^(image\/(jpeg|png|webp)|video\/(mp4|webm|quicktime))$/.test(f.type) ||
      f.size > 60 * 1024 * 1024 ||
      !f.size
    ) {
      err('请选择 60 MB 以内的 JPG、PNG、WebP、MP4、MOV 或 WebM。')
      change(null)
      setUrl('')
      return
    }
    err('')
    change(f)
  }
  async function store(next) {
    if (waiting || warning || (!file && !item)) return
    setWait(true)
    let reference = item
    if (!item) {
      const ident = uid()
      const saved = await putFile(ident, file)
      reference = { id: ident, name: file.name, type: file.type, date: Date.now() }
      setRefs((prev) => [reference, ...prev])
      notify(saved ? '已保存到素材库' : '浏览器存储空间不足，当前素材仅本次可用')
    }
    if (next) open('template', { id, mode: 'breakdown', reference })
    else go('assets', '最近上传')
  }
  return (
    <Dialog
      title={item ? '对照参考素材' : '添加参考素材'}
      sub="仅保存在本机，不会上传或调用 AI"
      kind="small asset-dialog"
      footer={
        <>
          <button
            className="btn"
            onClick={() => (item ? close() : store(false))}
            disabled={!item && (!file || !!warning || waiting)}
          >
            {item ? '取消' : '保存到素材库'}
          </button>
          <button
            className="btn primary"
            disabled={(!file && !item) || !!warning || waiting}
            onClick={() => store(true)}
          >
            查看所选分镜 <ArrowRight size={16} />
          </button>
        </>
      }
    >
      {item && !source ? (
        <p className="hint">
          {stored === null ? '正在读取…' : '此素材已不在当前浏览器中。可关闭窗口重新上传。'}
        </p>
      ) : source ? (
        <div className="file-preview">
          {isImage ? (
            <img alt="参考素材" src={source} />
          ) : (
            <video
              controls
              src={source}
              playsInline
              onError={() => err('浏览器不支持这段视频的编码，请换一个文件。')}
            />
          )}
          {!item && (
            <label className="change-file">
              更换文件
              <input
                hidden
                type="file"
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
                onChange={(e) => select(e.target.files?.[0])}
              />
            </label>
          )}
        </div>
      ) : (
        <label
          className="file-drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            select(e.dataTransfer.files[0])
          }}
        >
          <Upload size={27} />
          <strong>选择图片或参考视频</strong>
          <span>JPG、PNG、WebP、MP4、MOV、WebM，最大 60 MB</span>
          <input
            aria-label="上传素材"
            type="file"
            accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime"
            onChange={(e) => select(e.target.files?.[0])}
          />
        </label>
      )}
      {warning && (
        <div className="entry-error" role="alert">
          {warning}
        </div>
      )}
      <p className="hint">上传文件仅用于人工对照。请手动选择风格，成片使用对应的预设画面。</p>
      <div className="chips">
        {order.map((i) => (
          <button onClick={() => pick(i)} aria-pressed={id === i} key={i}>
            {getPreset(i).title}
          </button>
        ))}
      </div>
    </Dialog>
  )
}
export function CopyDialog({ id, mode }) {
  const { copy, homeSelect } = useStudio()
  const [current, pick] = useState(id)
  const p = getPreset(current)
  const values = {
    prompt: ['视频提示词', p.long],
    listing: [
      '商品卖点提炼',
      p.product.details.map((v, i) => i + 1 + '. ' + v).join('\n') + '\n\n' + p.product.pitch,
    ],
    amazonName: ['英文商品标题', p.product.title],
    hashtags: ['标签与文案', p.product.title + '\n' + p.product.keywords],
  }
  const [title, body] = values[mode]
  return (
    <Dialog
      title={title}
      kind="small"
      sub="预设商品资料"
      footer={
        <>
          <button className="btn" onClick={() => homeSelect(current)}>
            带入工作台
          </button>
          <button className="btn primary" onClick={() => copy(body)}>
            <Copy size={16} />
            复制内容
          </button>
        </>
      }
    >
      <div className="chips">
        {(mode === 'prompt' ? order : [0, 2, 4]).map((i) => (
          <button
            key={i}
            onClick={() => pick(i)}
            aria-pressed={mode === 'prompt' ? i === current : getPreset(i).product === p.product}
          >
            {mode === 'prompt' ? getPreset(i).title : getPreset(i).product.name}
          </button>
        ))}
      </div>
      <div className="copy-answer">
        <img src={media(p.cover)} alt={p.product.name} />
        <p>{body}</p>
      </div>
    </Dialog>
  )
}
export function ConfirmDialog({ text, cb }) {
  const { close } = useStudio()
  return (
    <Dialog
      title={text}
      kind="small confirm"
      footer={
        <>
          <button className="btn" onClick={close}>
            取消
          </button>
          <button className="btn danger" onClick={cb}>
            确认删除
          </button>
        </>
      }
    >
      <p>删除后无法恢复。已下载的文件不受影响。</p>
    </Dialog>
  )
}
