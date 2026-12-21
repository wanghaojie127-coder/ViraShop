import React, { createContext, useContext, useEffect, useId, useRef, useState, useLayoutEffect } from 'react'
import {
  ChevronDown,
  Check,
  X,
  ChevronUp,
  Play,
  Heart,
  Eye,
  Bookmark,
  Search,
  Globe,
  ArrowRight,
  Clapperboard,
  Volume2,
  VolumeX,
  Settings2,
  Download,
  Layers,
} from 'lucide-react'
import { media, getPreset, groups, order } from './data'

export const Studio = createContext(null)
export const useStudio = () => useContext(Studio)

export function Dialog({ title, sub, children, footer, kind = '', onExit }) {
  const ref = useRef()
  const { close } = useStudio()
  const id = useId()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = before
    }
  }, [])
  const exit = onExit || close
  return (
    <dialog
      ref={ref}
      className={'dialog ' + kind}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        exit()
      }}
      onClick={(e) => {
        if (e.target === ref.current) exit()
      }}
    >
      <div className="dialog-shell">
        <div className="dialog-header">
          <div>
            <h2 id={id}>{title}</h2>
            {sub && <div className="dialog-sub">{sub}</div>}
          </div>
          <button className="iconbox" aria-label="关闭" onClick={exit}>
            <X size={19} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-footer">{footer}</div>}
      </div>
    </dialog>
  )
}
export function Menu({ name, label, icon, children, kind = '', end = false, hideArrow = false }) {
  const [opened, set] = useState(false)
  const ref = useRef(),
    trigger = useRef(),
    menu = useRef()
  useLayoutEffect(() => {
    if (!opened) return
    // Keep all the controls reachable even if the workbench has been scrolled.
    function place() {
      const anchor = ref.current,
        popup = menu.current
      if (!anchor || !popup) return
      const rect = anchor.getBoundingClientRect()
      const start = anchor.closest('main')?.getBoundingClientRect().top || 0
      const up = rect.top - start - 16,
        down = window.innerHeight - rect.bottom - 16
      const ideal = popup.scrollHeight + 2
      const above = kind === 'spec' ? up >= ideal || up > down : down < ideal && up > down
      popup.style.top = above ? 'auto' : 'calc(100% + 9px)'
      popup.style.bottom = above ? 'calc(100% + 9px)' : 'auto'
      popup.style.maxHeight = Math.max(80, above ? up : down) + 'px'
      popup.style.translate = '0'
      const pos = popup.getBoundingClientRect()
      popup.style.translate = Math.min(Math.max(0, 10 - pos.left), window.innerWidth - 10 - pos.right) + 'px'
    }
    place()
    window.addEventListener('resize', place)
    const main = ref.current.closest('main')
    main?.addEventListener('scroll', place, { passive: true })
    return () => {
      window.removeEventListener('resize', place)
      main?.removeEventListener('scroll', place)
    }
  }, [opened, kind])
  useEffect(() => {
    if (!opened) return
    function click(e) {
      if (!ref.current?.contains(e.target)) set(false)
    }
    function key(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        set(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', click)
      document.removeEventListener('keydown', key)
    }
  }, [opened])
  return (
    <div ref={ref} className={'menu-wrap ' + kind + (opened ? ' shown' : '')}>
      <button
        ref={trigger}
        aria-label={name}
        className="choice"
        onClick={() => set(!opened)}
        aria-expanded={opened}
      >
        {icon}
        <span>{label}</span>
        {!hideArrow && (opened ? <ChevronUp size={15} /> : <ChevronDown size={15} />)}
      </button>
      {opened && (
        <div ref={menu} className={'pop-menu' + (end ? ' end' : '')}>
          {children(() => set(false))}
        </div>
      )}
    </div>
  )
}
export function Params({ value, set, inline = false }) {
  const content = (
    <div className="params">
      {[
        [
          'size',
          '清晰度',
          [
            [480, '480P'],
            [720, '720P'],
          ],
        ],
        [
          'duration',
          '视频时长',
          [
            [5, '5s'],
            [10, '10s'],
            [15, '15s'],
          ],
        ],
        [
          'ratio',
          '画面比例',
          [
            ['9:16', '9:16'],
            ['1:1', '1:1'],
            ['16:9', '16:9'],
          ],
        ],
      ].map(([key, name, choices]) => (
        <div key={key}>
          <div className="field-label">{name}</div>
          <div className="seg">
            {choices.map(([option, label]) => (
              <button
                key={option}
                aria-pressed={value[key] === option}
                onClick={() => set({ ...value, [key]: option })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        className="checkrow"
        role="switch"
        aria-checked={value.music}
        onClick={() => set({ ...value, music: !value.music })}
      >
        {value.music ? <Volume2 size={16} /> : <VolumeX size={16} />}背景音乐
        <span className="switch" />
      </button>
    </div>
  )
  return inline ? (
    content
  ) : (
    <Menu
      name="参数设置"
      kind="spec"
      icon={<Settings2 size={16} />}
      label={
        <>
          {value.size}P <i /> {value.duration}s <i /> {value.ratio}
        </>
      }
    >
      {(hide) => (
        <>
          {content}
          <button onClick={hide} className="btn primary wide compact" style={{ marginTop: 14 }}>
            确定
          </button>
        </>
      )}
    </Menu>
  )
}
export function Lang({ lang, onChange }) {
  return (
    <Menu
      kind="language"
      name="字幕语言"
      label={lang === 'en' ? '英文字幕' : '中文字幕'}
      icon={<Globe size={16} />}
      end
    >
      {(hide) => (
        <>
          {[
            ['zh', '中文字幕'],
            ['en', '英文字幕'],
          ].map(([key, v]) => (
            <button
              key={key}
              className="menu-item"
              aria-pressed={lang === key}
              onClick={() => {
                onChange(key)
                hide()
              }}
            >
              {v}
              {lang === key ? <Check size={15} /> : null}
            </button>
          ))}
        </>
      )}
    </Menu>
  )
}
export function Preview({ p, src, auto = false, muted = false, className = '', onTime, videoRef }) {
  return (
    <video
      className={'preview ' + className}
      key={src || p.video}
      ref={videoRef}
      controls
      playsInline
      muted={muted}
      autoPlay={auto}
      loop
      preload="metadata"
      poster={media(p.cover)}
      src={src || media(p.video)}
      onTimeUpdate={onTime}
      aria-label={p.title + ' 视频预览'}
      controlsList="nodownload"
    />
  )
}
export function Subhead({ children, action, blue = false }) {
  return (
    <div className={'subhead' + (blue ? ' blue' : '')}>
      <h2>{children}</h2>
      {action}
    </div>
  )
}
function Thumb({ p, onPick }) {
  const { favorites, fav } = useStudio()
  const liked = favorites.includes(p.id)
  const [playing, setPlaying] = useState(false)
  const film = useRef()
  const hover = () => {
    if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
      setPlaying(true)
      film.current?.play()?.catch(() => {})
    }
  }
  const leave = () => {
    setPlaying(false)
    film.current?.pause()
  }
  return (
    <article className="thumb" onMouseEnter={hover} onMouseLeave={leave}>
      <button className="thumb-open" onClick={() => onPick(p)} aria-label={'查看' + p.title}>
        <img src={media(p.cover)} alt={p.product.name} loading="lazy" />
        <video
          ref={film}
          muted
          playsInline
          loop
          preload="none"
          src={media(p.video)}
          style={{ opacity: playing ? 1 : 0 }}
        />
        <span className="tags">
          <span>预设样片</span>
          <span>{p.product.type}</span>
        </span>
        <span className="play">
          <Play size={22} fill="currentColor" />
        </span>
        <span className="thumb-text">
          <strong>{p.title}</strong>
          <span>
            <Eye size={14} />
            {p.views}
            <span className="line" />
            {p.product.brand}
          </span>
        </span>
      </button>
      <button
        className={'favorite' + (liked ? ' liked' : '')}
        aria-label={(liked ? '取消收藏' : '收藏') + p.title}
        aria-pressed={liked}
        onClick={() => fav(p.id)}
      >
        <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}
export function Gallery({ onPick, query = '', initial = '全部', dense = false, limited = false }) {
  const { favorites, open } = useStudio()
  const [group, choose] = useState(initial)
  const cards = order
    .map(getPreset)
    .filter(
      (p) =>
        (group === '全部' || p.product.type === group || (group === '我的收藏' && favorites.includes(p.id))) &&
        [p.product.name, p.product.brand, p.title, p.style, p.genre, p.product.tag, p.product.type, p.prompt]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase())
    )
  return (
    <div className={'gallery' + (dense ? ' dense' : '')}>
      <div className="filters">
        {groups.map((x) => (
          <button aria-pressed={x === group} key={x} onClick={() => choose(x)}>
            {x === '我的收藏' && <Heart size={13} />}
            {x}
          </button>
        ))}
        <span className="sample-label">浏览量为示例数据</span>
      </div>
      {cards.length ? (
        <div className="thumb-grid">
          {cards.slice(0, limited ? 5 : 6).map((p) => (
            <Thumb key={p.id} p={p} onPick={onPick || ((p) => open('template', { id: p.id }))} />
          ))}
        </div>
      ) : (
        <Empty
          icon={<Bookmark />}
          title={group === '我的收藏' ? '暂无匹配的收藏' : '没有找到匹配的样片'}
          text={group === '我的收藏' ? '点击视频右上角的爱心加入收藏。' : '换个商品名、风格或类目试试。'}
        />
      )}
    </div>
  )
}
export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="search">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
export function Empty({ icon, title, text, action }) {
  return (
    <div className="empty">
      {icon}
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  )
}
export function Guide() {
  const { open, close, go, homeSelect, models } = useStudio()
  return (
    <Dialog
      title="ViraShop 演示指南"
      kind="small"
      sub="本地演示 · 无需登录 · 无需付费"
      footer={
        <>
          <button
            className="btn"
            onClick={() => {
              close()
              go('templates')
            }}
          >
            浏览全部预设
          </button>
          <button
            className="btn primary"
            onClick={() => {
              models.setMode(false)
              homeSelect(0)
            }}
          >
            从西柚气泡水开始 <ArrowRight size={16} />
          </button>
        </>
      }
    >
      <div className="guide">
        {[
          [
            <Layers />,
            '选商品和风格',
            '工作台提供三款商品，每款两种拍摄风格。选择商品或输入关键词，即可匹配对应的提示词和素材。',
          ],
          [
            <Clapperboard />,
            '编辑分镜',
            '点「立即生成」检查四个镜头。可逐句修改中英文字幕，调整时长、画面比例和音乐。',
          ],
          [
            <Download />,
            '保存成片',
            '确认生成后，浏览器会在本机把素材、字幕和配乐合成为 MP4，可在项目管理中查看和下载。',
          ],
        ].map(([icon, a, b]) => (
          <div className="step" key={a}>
            {icon}
            <div>
              <strong>{a}</strong>
              <p>{b}</p>
            </div>
          </div>
        ))}
        <div className="hint">
          本地演示使用预设画面。需要生成全新视频时，在桌面本地服务的「模型设置」中配置视频接口，再切换到「AI
          文生视频」。也可只配置文本模型来优化提示词和字幕。模型调用可能收费，发布预览不会对外发送。
        </div>
      </div>
    </Dialog>
  )
}
export function Specs({ cfg }) {
  return (
    <span className="specs">
      {cfg.size}P <i /> {cfg.duration}s <i /> {cfg.ratio} <i /> {cfg.music ? '有配乐' : '无声'}
    </span>
  )
}
export function useOnEscape(onEscape, enabled) {
  useEffect(() => {
    if (!enabled) return
    const fn = (e) => {
      if (e.key === 'Escape') onEscape()
    }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [onEscape, enabled])
}
