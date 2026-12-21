import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  House,
  Folder,
  Star,
  Copy,
  Video,
  ImagePlus,
  FileText,
  FileChartPie,
  Images,
  Bot,
  Music2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu as MenuIcon,
  X,
  CircleCheck,
  Film,
  CircleDashed,
  BookOpen,
  Aperture,
  WandSparkles,
} from 'lucide-react'
import { Studio, Guide, Lang, useOnEscape, useStudio } from './common'
import { Home, Workflow, Materials, Projects, Extras, TemplatePage } from './pages'
import {
  JobEditor,
  TemplateDialog,
  TaskDialog,
  ResultDialog,
  PresetsDialog,
  AssetDialog,
  ConfirmDialog,
  CopyDialog,
} from './dialogs'
import { defaultJob, getPreset, names, uid } from './data'
import { usePref, putFile, removeFile, save, pref, copyText } from './storage'
import { exportMovie } from './composer'
import { useModels } from './models'
import { ModelSettings, PromptDialog, VideoJob, VideoRequest } from './ModelStudio'
import { Settings2 } from 'lucide-react'

const nav = [
  [
    null,
    [
      ['home', House, '工作台'],
      ['projects', Folder, '项目管理'],
      ['assets', Star, '素材库'],
    ],
  ],
  [
    '创作工具',
    [
      ['replica', Copy, '爆款复刻', 'HOT'],
      ['link', Video, '链接生视频', '示例'],
      ['gallery', ImagePlus, 'TK图文带货'],
      [
        'scriptGroup',
        FileText,
        'TK视频脚本工具',
        'NEW',
        [
          ['scripts', '爆款脚本生成'],
          ['breakdown', '视频脚本解析'],
          ['prompt', '视频转提示词'],
        ],
      ],
      [
        'amazon',
        FileChartPie,
        '亚马逊效率工具',
        '',
        [
          ['listing', '商品卖点提炼'],
          ['amazonName', '英文商品标题'],
        ],
      ],
      [
        'titleGroup',
        Images,
        'TK商品标题图片工具',
        '',
        [
          ['title', '商品标题生成'],
          ['gallery', '商品图片提取'],
        ],
      ],
      [
        'tools',
        Bot,
        'AI视频工具',
        '',
        [
          ['templates', '爆款模板'],
          ['review', '视频质量检查'],
        ],
      ],
      [
        'post',
        Music2,
        'TikTok 发布助手',
        '',
        [
          ['publishing', '发布预览'],
          ['hashtags', '标签与文案'],
        ],
      ],
    ],
  ],
  [
    '演示资源',
    [
      ['templates', Film, '视频模板库', '6 款'],
      ['presets', WandSparkles, '预设提示词'],
      ['favorites', Star, '我的收藏'],
    ],
  ],
]
function Logo({ compact }) {
  return (
    <span className="logo">
      <span className="mark">
        <Aperture size={33} strokeWidth={2.75} />
      </span>
      {!compact && <span>ViraShop</span>}
    </span>
  )
}
function SideNav({ narrow, setNarrow, mobile, setMobile }) {
  const { route, go, open, active } = useStudio()
  const [folds, change] = useState({})
  const jump = (key) => {
    setMobile(false)
    if (['amazonName', 'listing', 'hashtags'].includes(key)) return open('copy', { mode: key, id: active })
    if (key === 'presets') return open('presets')
    if (key === 'favorites') return go('assets', '我的收藏')
    go(key)
  }
  const small = narrow && !mobile
  useOnEscape(() => setMobile(false), mobile)
  useEffect(() => {
    const group = nav[1][1].find((v) => v[4]?.some((item) => item[0] === route))
    if (group && route !== 'gallery' && route !== 'templates') change((t) => ({ ...t, [group[0]]: true }))
  }, [route])
  return (
    <>
      {mobile && <button className="sideback" aria-label="关闭导航" onClick={() => setMobile(false)} />}
      <aside className={mobile ? 'side mobile-open' : 'side'} aria-label="主导航">
        <div className="toplogo">
          <button aria-label="返回工作台" onClick={() => jump('home')}>
            <Logo compact={small} />
          </button>
        </div>
        <button
          aria-label={small ? '展开导航' : '收起导航'}
          className="collapse"
          onClick={() => (mobile ? setMobile(false) : setNarrow(!narrow))}
        >
          {mobile ? <X size={15} /> : small ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
        <div className="nav-scroll">
          {nav.map(([head, arr], idx) => (
            <div className="nav-group" key={idx}>
              {head && !small && <h3>{head}</h3>}
              {arr.map(([key, Icon, title, badge, subs]) => {
                const isActive =
                  route === key ||
                  (subs?.some((a) => a[0] === route) && !['templates', 'gallery'].includes(route))
                return (
                  <div key={key} className={'nav-entry' + (subs ? ' with-sub' : '')}>
                    <button
                      aria-label={title}
                      title={small ? title : undefined}
                      className={'nav-item' + (isActive ? ' current' : '') + (folds[key] ? ' unfolded' : '')}
                      aria-expanded={subs ? !!folds[key] : undefined}
                      onClick={() => {
                        if (!subs) return jump(key)
                        if (small) setNarrow(false)
                        change((t) => ({ ...t, [key]: small || !t[key] }))
                      }}
                    >
                      <Icon size={16} strokeWidth={1.8} />
                      {!small && (
                        <>
                          <span className="nav-name">{title}</span>
                          {badge && <span className="side-badge">{badge}</span>}
                          {subs && <ChevronDown size={15} className="chev" />}
                        </>
                      )}
                    </button>
                    {subs && folds[key] && !small && (
                      <div className="subnav">
                        {subs.map(([to, label]) => (
                          <button
                            key={label}
                            onClick={() => jump(to)}
                            className={to === route ? 'selected' : ''}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div className="side-bottom">
          <button
            onClick={() => {
              setMobile(false)
              open('guide')
            }}
            title="演示指南"
          >
            <BookOpen size={18} />
            {!small && '查看演示指南'}
          </button>
        </div>
      </aside>
    </>
  )
}

function currentRoute() {
  const name = location.hash.replace(/^#\/?/, '').split(/[?/]/)[0]
  return Object.hasOwn(names, name) ? name : 'home'
}
export function App() {
  const models = useModels()
  const [route, setRoute] = useState(currentRoute)
  const [assetTab, setTab] = useState('商品素材')
  const [narrow, setNarrow] = usePref('narrow', false),
    [mobile, setMobile] = useState(false)
  const [modal, setModal] = useState(null),
    [snack, setSnack] = useState('')
  const [projects, setProjects] = useState(() => pref('projects', []))
  const [favorites, setFav] = usePref('favorites', [])
  const [refs, setRefs] = usePref('references', [])
  const [drafts, setDrafts] = usePref('drafts', [])
  const [lang, setLang] = usePref('language', 'en')
  const [active, setActive] = useState(0)
  const [text, setText] = useState(getPreset(0).prompt)
  const [options, setOpts] = useState({ size: 720, duration: 10, ratio: '9:16', music: true })
  const [task, setTask] = useState(null)
  const running = useRef(null),
    msgTimer = useRef(null),
    main = useRef(null)
  const notify = useCallback((s) => {
    setSnack(s)
    clearTimeout(msgTimer.current)
    msgTimer.current = setTimeout(() => setSnack(''), 2900)
  }, [])
  const close = useCallback(() => setModal(null), [])
  const open = useCallback((kind, data = {}) => {
    setMobile(false)
    setModal({ kind, ...data })
  }, [])
  function go(key, tab) {
    if (key === 'assets') setTab(tab || '商品素材')
    setMobile(false)
    close()
    if (route !== key) {
      location.hash = '/' + key
      setRoute(key)
    }
    main.current?.scrollTo({ top: 0, behavior: 'instant' })
  }
  useEffect(() => {
    const change = () => {
      setRoute(currentRoute())
      setMobile(false)
      setModal(null)
      main.current?.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.title = 'ViraShop · ' + names[route]
  }, [route])
  useEffect(() => {
    if (!save('projects', projects)) notify('浏览器存储空间不足，请下载成片。')
  }, [projects, notify])
  const select = (id, custom) => {
    setActive(id)
    setText(custom ?? getPreset(id).prompt)
  }
  function homeSelect(id) {
    if (route !== 'home') models.setMode(false)
    select(id)
    go('home')
  }
  function fav(id) {
    const on = favorites.includes(id)
    setFav((prev) => (on ? prev.filter((x) => x !== id) : [...prev, id]))
    notify(on ? '已取消收藏' : '已加入素材库的我的收藏')
  }
  function edit(id = active, overrides = {}) {
    if (running.current) {
      open('task')
      return
    }
    const cfg = defaultJob(id, lang, { ...options, origin: names[route], ...overrides })
    open('editor', { cfg })
  }
  function remember(cfg) {
    const id = cfg.draftId || uid()
    const data = { ...cfg, draftId: id, updated: Date.now() }
    setDrafts((prev) => [data, ...prev.filter((x) => x.draftId !== id)])
    close()
    notify('已保存到项目管理的草稿')
  }
  function cancelJob() {
    const c = running.current
    setTask(null)
    if (c) {
      c.abort()
      running.current = null
      notify('已取消本次合成，分镜已保留')
    }
    if (task) open('editor', { cfg: task.cfg })
    else close()
  }
  async function generate(cfg) {
    if (running.current) {
      open('task')
      return
    }
    const id = uid(),
      ctrl = new AbortController()
    running.current = ctrl
    const job = { id, cfg, progress: 2 }
    setTask(job)
    open('task')
    try {
      const video = await exportMovie(
        cfg,
        (progress) => {
          if (!ctrl.signal.aborted) setTask((t) => (t?.id === id ? { ...t, progress } : t))
        },
        ctrl.signal
      )
      ctrl.signal.throwIfAborted()
      const persisted = await putFile(id, video)
      if (ctrl.signal.aborted) {
        await removeFile(id)
        return
      }
      const project = { id, cfg: { ...cfg, draftId: undefined }, date: Date.now(), bytes: video.size, persisted }
      setProjects((pr) => [project, ...pr])
      if (cfg.draftId) setDrafts((prev) => prev.filter((x) => x.draftId !== cfg.draftId))
      setTask(null)
      setModal((m) => (m?.kind === 'task' ? { kind: 'result', project, justMade: true } : m))
      notify(persisted ? '成片已保存到项目管理' : '磁盘空间不足，请先下载当前成片')
    } catch (err) {
      if (!ctrl.signal.aborted) {
        console.warn('ViraShop export:', err)
        setTask({ ...job, error: err.message || '本机合成失败，请重试' })
        notify('视频合成未完成，可在项目管理中重试')
      }
    } finally {
      if (running.current === ctrl) running.current = null
    }
  }
  const copy = async (value) => {
    notify((await copyText(value)) ? '已复制到剪贴板' : '无法访问剪贴板，请选择文字后手动复制')
  }
  function remove(kind, id) {
    const cb = async () => {
      if (kind === 'project') {
        await removeFile(id)
        setProjects((items) => items.filter((pr) => pr.id !== id))
      }
      if (kind === 'draft') setDrafts((items) => items.filter((pr) => pr.draftId !== id))
      if (kind === 'reference') {
        await removeFile(id)
        setRefs((items) => items.filter((pr) => pr.id !== id))
      }
      close()
      notify('已删除')
    }
    open('confirm', {
      text: '确认删除这' + (kind === 'project' ? '条成片' : kind === 'draft' ? '份草稿' : '份素材') + '？',
      cb,
    })
  }
  const cfg = {
    models,
    route,
    go,
    modal,
    open,
    close,
    notify,
    copy,
    options,
    setOpts,
    lang,
    setLang,
    select,
    homeSelect,
    active,
    setActive,
    text,
    setText,
    projects,
    task,
    edit,
    generate,
    cancelJob,
    drafts,
    remember,
    remove,
    fav,
    favorites,
    refs,
    setRefs,
    assetTab,
    setTab,
    main,
  }
  const Pop = {
    guide: Guide,
    settings: ModelSettings,
    rewrite: PromptDialog,
    videoRequest: VideoRequest,
    videoJob: VideoJob,
    template: TemplateDialog,
    presets: PresetsDialog,
    editor: JobEditor,
    task: TaskDialog,
    result: ResultDialog,
    asset: AssetDialog,
    confirm: ConfirmDialog,
    copy: CopyDialog,
  }[modal?.kind]
  return (
    <Studio.Provider value={cfg}>
      <div className={'layout' + (narrow ? ' narrow' : '')}>
        <SideNav {...{ narrow, setNarrow, mobile, setMobile }} />
        <div className="frame">
          <header className="topbar">
            <button className="mobile-trigger" aria-label="打开导航" onClick={() => setMobile(true)}>
              <MenuIcon size={21} />
              <span>ViraShop</span>
            </button>
            <div className="top-actions">
              <button
                className="model-config-btn"
                aria-label="模型设置"
                title="模型设置"
                onClick={() => open('settings')}
              >
                <Settings2 size={16} />
                <span>模型设置</span>
                {(models.info?.text.ready || models.info?.video.ready) && <i />}
              </button>
              {task && (
                <button className="working" onClick={() => open('task')}>
                  <CircleDashed size={14} />
                  {task.error ? '重试' : task.progress + '%'}
                </button>
              )}
              <Lang lang={lang} onChange={setLang} />
              <button className="topbtn" onClick={() => open('guide')}>
                演示指南
              </button>
              <button className="topbtn gradient" onClick={() => go(route === 'projects' ? 'home' : 'projects')}>
                {route === 'projects' ? '开始创作' : '我的项目'}
              </button>
            </div>
          </header>
          <main ref={main} id="scroll-main" tabIndex="-1">
            <div key={route} className={'page ' + route + '-page'}>
              {route === 'home' ? (
                <Home />
              ) : route === 'projects' ? (
                <Projects />
              ) : route === 'assets' ? (
                <Materials />
              ) : route === 'templates' ? (
                <TemplatePage />
              ) : ['gallery', 'review', 'publishing', 'title'].includes(route) ? (
                <Extras />
              ) : (
                <Workflow />
              )}
            </div>
          </main>
        </div>
      </div>
      {Pop && <Pop key={modal.kind + '-' + (modal.id ?? modal.project?.id ?? '')} {...modal} />}
      {snack && !modal && (
        <div role="status" className="toast">
          <CircleCheck size={16} />
          {snack}
        </div>
      )}
      {snack && modal && !(modal.kind === 'result' && modal.justMade && snack === '成片已保存到项目管理') && (
        <ModalNote key={modal.kind} text={snack} />
      )}
    </Studio.Provider>
  )
}
function ModalNote({ text }) {
  useEffect(() => {
    const box = document.querySelector('dialog[open]')
    if (!box) return
    const e = document.createElement('div')
    e.className = 'toast'
    e.setAttribute('role', 'status')
    e.textContent = text
    box.appendChild(e)
    return () => e.remove()
  }, [text])
  return null
}
