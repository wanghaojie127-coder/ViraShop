import React, { useState, useEffect } from 'react'
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  Download,
  Flame,
  Folder,
  Grid2X2,
  Heart,
  ImagePlus,
  Layers,
  Lightbulb,
  Link2,
  List,
  Package,
  Pencil,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
  Zap,
  Check,
  Aperture,
  VideoOff,
  Video,
  Settings2,
} from 'lucide-react'
import { media, products, getPreset, presets, names, order, matchPreset, byLink, ratioDimensions } from './data'
import { friendlyDate, download, useFile } from './storage'
import { ModelTile, VideoSettings } from './ModelStudio'
import { useStudio, Subhead, Gallery, Params, Menu, Empty, SearchBox } from './common'

const tools = [
  ['replica', '爆款复刻', '沿用热门视频的镜头结构，生成你的商品短片', 'HOT'],
  ['templates', '爆款模板', '按商品和风格挑选模板，预览每一段带货样片', 'NEW'],
  ['link', '链接生视频', '粘贴示例商品链接，提取卖点并生成商品视频'],
  ['scripts', '爆款脚本生成', '从开场到收尾，生成可编辑的分镜和字幕'],
]
const smallTools = [
  ['gallery', ImagePlus, '商品图片提取', '从分镜中挑选商品图，下载到本地', '#ffba00'],
  ['review', TrendingUp, '视频质量检查', '查看分辨率、画面比例和字幕覆盖情况', '#20d4ef'],
  ['publishing', Send, 'TikTok 发布预览', '预览商品短片，准备标题和热门标签', '#14e5a1'],
]
const faqs = [
  [
    '工作台里有哪些功能？',
    '可从商品预设、爆款模板、示例链接或脚本进入。四个镜头都可以修改字幕，确认后由浏览器合成 MP4。',
  ],
  [
    '输入自己的提示词会生成全新的画面吗？',
    '本地演示用关键词匹配六套预设。配置视频模型后，切换至「AI 文生视频」，可以提交新的商品描述生成画面。',
  ],
  [
    '可以使用自己的商品图和参考视频吗？',
    '可以在素材库保存图片或视频，用于对照分镜。当前版本不会分析个人文件，也不会把新商品替换进样片。',
  ],
  [
    '视频会消耗积分或自动发布吗？',
    '本地演示无需密钥，没有调用费用。自配模型确认调用后，服务商可能按用量计费。「发布预览」不会发布到外部平台。',
  ],
  [
    '如何再次查看已经生成的视频？',
    '在同一浏览器打开「项目管理」即可查看。清理网站数据或使用隐私模式可能导致记录丢失，重要成片请及时下载。',
  ],
]
export function Home() {
  const { models, go, open, edit, options, setOpts, active, select, text, setText, setActive, notify } =
    useStudio()
  const [promo, setPromo] = useState(true),
    [faq, setFaq] = useState(0)
  const p = getPreset(active),
    matched = matchPreset(text, active)
  const detailed = text === p.long
  const { aiMode, info } = models
  const [aiParams, setAiParams] = useState({ duration: 5, ratio: '9:16' })
  const textReady = !!info?.text.ready
  const optimize = textReady ? 'AI 优化' : detailed ? '精简' : '优化'
  const alternate = (id) => select(id, detailed ? presets[id].long : undefined)
  function change(s) {
    setText(s)
    const next = matchPreset(s, active)
    if (next) setActive(next.id)
  }
  function launch() {
    if (aiMode) return text.trim() ? open('videoRequest', { params: aiParams }) : notify('请先填写商品描述')
    if (!matched) return open('presets', { miss: true })
    edit(matched.id, { prompt: text })
  }
  return (
    <>
      <section className={'intro' + (!promo ? ' no-promo' : '')}>
        {promo && (
          <div className="announcement">
            <button className="strip" onClick={() => open('presets')}>
              {aiMode ? (
                <>
                  <span>AI 模式</span>
                  <i />
                  选择提示词示例，或描述你的商品<b> · 调用可能计费</b>
                </>
              ) : (
                <>
                  <span>体验版</span>
                  <i />
                  选择预设提示词，体验商品短视频创作 <b> · 本地合成免费</b>
                </>
              )}
              <ArrowRight size={16} />
            </button>
            <button className="x" aria-label="关闭横幅" onClick={() => setPromo(false)}>
              <X size={15} />
            </button>
          </div>
        )}
        <h1>开始创作</h1>
        <p>从商品到成片，一站完成带货视频创作</p>
      </section>
      <section className="composer" aria-label="视频创作">
        <div className="prompt-area">
          <button className="ref-img" aria-label="选择参考商品" onClick={() => open('presets')}>
            {aiMode && !matched ? <Sparkles size={21} /> : <img src={media(p.cover)} alt={p.product.name} />}
            <span>{aiMode ? '示例' : '换商品'}</span>
          </button>
          <div className="prompt-center">
            <textarea
              aria-label="视频提示词"
              value={text}
              maxLength={2000}
              onChange={(e) => change(e.target.value)}
              placeholder={
                aiMode
                  ? '描述商品、画面与镜头，例如一双白色跑鞋在雨后的跑道上旋转。'
                  : '选择下方预设，或输入「西柚气泡水」「头戴耳机」「琥珀香水」匹配样片。'
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) launch()
              }}
            />
            <div className="prompt-chips">
              {products.map((prod, j) => (
                <button
                  key={prod.name}
                  aria-pressed={!!matched && matched.product === prod}
                  onClick={() => alternate(j === Math.floor(active / 2) ? active : 2 * j)}
                >
                  {prod.tag}
                </button>
              ))}
              <button className="all-prompts" onClick={() => open('presets')}>
                <Layers size={13} />
                全部预设
              </button>
            </div>
          </div>
          <button
            className="optimize"
            aria-label={optimize + '提示词'}
            onClick={() =>
              textReady
                ? open('rewrite')
                : aiMode
                  ? open('settings', { initial: 'text' })
                  : matched
                    ? setText(detailed ? p.prompt : p.long)
                    : open('presets', { miss: true })
            }
          >
            <Lightbulb size={16} />
            <span>
              {optimize}
              <span className="long-label">提示词</span>
            </span>
          </button>
        </div>
        <div className="bar">
          <div className="choices">
            <Menu
              kind="model"
              icon={<Aperture size={19} strokeWidth={2.5} />}
              name="创作模式"
              label={aiMode ? 'AI 文生视频' : 'ViraShop Demo'}
            >
              {(hide) => (
                <>
                  <div className="menu-caption">创作模式</div>
                  <button
                    className="menu-item"
                    aria-pressed={!aiMode}
                    onClick={() => {
                      models.setMode(false)
                      hide()
                    }}
                  >
                    <Aperture size={20} />
                    <span>
                      本地演示<small>预设画面，浏览器内合成</small>
                    </span>
                    {!aiMode && <Check size={16} />}
                  </button>
                  <button
                    className="menu-item"
                    aria-pressed={aiMode}
                    onClick={() => {
                      hide()
                      if (!info?.video.ready) return open('settings', { initial: 'video' })
                      models.setMode(true)
                    }}
                  >
                    <Video size={18} />
                    <span>
                      AI 文生视频<small>{info?.video.ready ? '使用自配视频模型' : '配置后可生成新画面'}</small>
                    </span>
                    {aiMode ? <Check size={16} /> : <ArrowRight size={16} />}
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => {
                      hide()
                      open('settings')
                    }}
                  >
                    <Settings2 size={18} />
                    模型设置
                    <ArrowRight size={16} />
                  </button>
                  <button
                    className="menu-item"
                    onClick={() => {
                      hide()
                      open('presets')
                    }}
                  >
                    <Layers size={18} />
                    <span>
                      选择预设<small>3 款商品 · 6 种风格</small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                </>
              )}
            </Menu>
            {aiMode ? (
              <>
                <button
                  className="choice engine-name"
                  title={info.video.model}
                  onClick={() => open('settings', { initial: 'video' })}
                >
                  <Video size={15} />
                  <span>{info.video.model}</span>
                </button>
                <Menu
                  kind="spec cloud-spec"
                  icon={<Settings2 size={15} />}
                  name="视频规格"
                  label={'720P · ' + aiParams.duration + 's · ' + aiParams.ratio}
                >
                  {(hide) => (
                    <>
                      <VideoSettings value={aiParams} onChange={setAiParams} />
                      <button className="btn primary wide compact" onClick={hide}>
                        确定
                      </button>
                    </>
                  )}
                </Menu>
              </>
            ) : (
              <>
                <Menu kind="style-choice" name="镜头风格" label={p.style}>
                  {(hide) => (
                    <>
                      <div className="menu-caption">镜头风格</div>
                      {presets
                        .filter((x) => x.product === p.product)
                        .map((x) => (
                          <button
                            key={x.id}
                            className="menu-item"
                            aria-pressed={x.id === p.id}
                            onClick={() => {
                              alternate(x.id)
                              hide()
                            }}
                          >
                            <img alt="" src={media(x.cover)} />
                            <span>
                              {x.style}
                              <small>{x.title}</small>
                            </span>
                            {x.id === p.id && <Check size={15} />}
                          </button>
                        ))}
                    </>
                  )}
                </Menu>
                <Params value={options} set={setOpts} />
              </>
            )}
          </div>
          <button className="generate" onClick={launch}>
            <Zap fill="currentColor" size={19} />
            {aiMode ? '生成 AI 视频' : matched ? '立即生成' : '选择预设'}
          </button>
        </div>
      </section>
      <section className="toolset">
        <Subhead>创作工具</Subhead>
        <div className="tool-grid">
          {tools.map(([key, title, desc, flag], i) => (
            <button key={key} className="tool-card" onClick={() => go(key)}>
              {flag && (
                <span className="flag">
                  {flag === 'HOT' && <Flame size={14} />}
                  {flag}
                </span>
              )}
              <span className="tool-text">
                <strong>{title}</strong>
                <span>{desc}</span>
              </span>
              <span aria-hidden="true" className={'art-deck deck-' + i}>
                {[[0, 1], [4, 3, 0], [3], [4, 5]][i].map((id) => (
                  <img key={id} src={media(getPreset(id).cover)} alt="" />
                ))}
                <span>{i === 0 ? <Copy /> : i === 1 ? <Layers /> : i === 2 ? <Link2 /> : <Clapperboard />}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="quick-row">
          {smallTools.map(([to, Icon, label, desc, color]) => (
            <button key={to} className="mini-card" onClick={() => go(to)}>
              <span className="mini-icon" style={{ color }}>
                <Icon size={21} />
              </span>
              <span>
                <strong>{label}</strong>
                <span>{desc}</span>
              </span>
              <span className="arrow">
                <ArrowRight size={16} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="explore">
        <Subhead
          blue
          action={
            <button className="btn compact" onClick={() => go('templates')}>
              查看更多模板
            </button>
          }
        >
          爆款模板探索
        </Subhead>
        <Gallery limited />
        <div className="center">
          <button className="btn" onClick={() => go('templates')}>
            查看全部模板 <ArrowRight size={15} />
          </button>
        </div>
      </section>
      <section className="faq">
        <h2>工作台常见问题</h2>
        {faqs.map(([question, answer], i) => (
          <div className={faq === i ? 'opened' : ''} key={i}>
            <button aria-expanded={faq === i} onClick={() => setFaq(i === faq ? -1 : i)}>
              {question}
              {faq === i ? <ChevronUp /> : <ChevronDown />}
            </button>
            {faq === i && <p>{answer}</p>}
          </div>
        ))}
      </section>
    </>
  )
}

export function TemplatePage() {
  const [q, set] = useState('')
  return (
    <>
      <section className="view-header">
        <h1>ViraShop 爆款模板</h1>
        <p>浏览竖屏带货短片，选一个适合商品的创意。</p>
        <SearchBox value={q} onChange={set} placeholder="搜索商品、视频或风格" />
      </section>
      <Gallery query={q} dense />
    </>
  )
}

const flows = {
  replica: [
    'ViraShop 爆款复刻',
    '选择一条带货短片，查看开场、镜头节奏与商品卖点，沿用结构制作自己的版本。',
    ['选择参考视频', '确认商品', '生成视频'],
  ],
  link: [
    'ViraShop 链接生视频',
    '使用商品示例链接，查看商品信息与核心卖点，选择拍摄风格并生成带货视频。',
    ['粘贴示例链接', '选择视频类型', '确认并生成'],
  ],
  scripts: [
    'TikTok 爆款脚本生成',
    '按商品和字幕语言选择预设脚本，再逐段调整带货文案。',
    ['选择商品', '选择语言', '编辑脚本'],
  ],
  breakdown: [
    '视频脚本解析',
    '查看预设样片的分镜、画面和字幕，了解每一段如何承接商品卖点。',
    ['选择视频', '查看分镜', '编辑脚本'],
  ],
  prompt: [
    '视频转提示词',
    '通过示例短片查看对应的镜头提示词，也可以复制到工作台继续使用。',
    ['选择样片', '查看提示词', '带入工作台'],
  ],
}
export function Workflow() {
  const { route, open, active, lang, edit } = useStudio()
  const [value, setValue] = useState(''),
    [err, error] = useState('')
  const [title, desc, steps] = flows[route]
  const link = route === 'link' || route === 'scripts'
  const useCard = (p) => {
    if (route === 'link') open('template', { id: p.id, mode: 'link' })
    else if (route === 'scripts') edit(p.id)
    else if (route === 'prompt') open('copy', { id: p.id, mode: 'prompt' })
    else open('template', { id: p.id, mode: 'breakdown' })
  }
  const submit = (e) => {
    e?.preventDefault()
    if (!value.trim()) {
      open('presets', { intent: route })
      return
    }
    const found = byLink(value)
    if (link) {
      if (found === null) {
        error('演示版仅识别内置商品。请点「示例链接」或选择下方商品。')
        return
      }
      useCard(presets[found])
    } else {
      const p = matchPreset(value, active)
      if (!p) {
        error('没有匹配的预设，请使用商品名或选择下方视频。')
        return
      }
      useCard(p)
    }
  }
  return (
    <>
      <section className="view-header workflow">
        <button className="mini-notice" onClick={() => open('presets', { intent: route })}>
          <Sparkles size={15} />
          本地演示 · 从 6 组预设中选择商品与风格
          <ArrowRight size={15} />
        </button>
        <h1>{title}</h1>
        <p>{desc}</p>
        <form className="entry" onSubmit={submit}>
          <div className="entry-input">
            <input
              aria-label={link ? '商品链接' : '搜索参考视频'}
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                error('')
              }}
              placeholder={link ? '粘贴示例商品链接，或输入商品名' : '输入商品名称或样片标题，如「午夜声场」'}
            />
            <button
              type="button"
              onClick={() => {
                if (link) {
                  const idx = byLink(value)
                  const prod = idx == null ? getPreset(active).product : products[(idx / 2 + 1) % 3]
                  setValue(prod.url)
                  error('')
                } else open('asset', { from: route })
              }}
            >
              {link ? (
                <>
                  <Link2 size={15} />
                  示例链接
                </>
              ) : (
                <>
                  <Upload size={15} />
                  上传参考
                </>
              )}
            </button>
          </div>
          <button className="btn primary" type="submit">
            <Sparkles size={18} />
            {route === 'replica'
              ? '开始复刻'
              : route === 'link'
                ? '开始'
                : route === 'scripts'
                  ? '生成脚本'
                  : '查看示例'}
          </button>
        </form>
        {err ? (
          <div className="entry-error" role="alert">
            {err}
          </div>
        ) : (
          <button className="text-link" onClick={() => open('presets', { intent: route })}>
            从{link ? '商品' : '样片'}库选择 <ArrowRight size={14} />
          </button>
        )}
        {link && <h2 className="steps-title">使用步骤</h2>}
        <div className="number-steps">
          {steps.map((label, i) => (
            <React.Fragment key={label}>
              {i > 0 && <ArrowRight size={18} />}
              <div>
                <span>{i + 1}</span>
                <div>
                  <b>{label}</b>
                  <small>
                    {
                      (link
                        ? ['使用内置的商品资料', '查看商品与镜头风格', '逐镜检查字幕与文案']
                        : ['选择感兴趣的商品', '对照镜头与商品卖点', '使用预设继续创作'])[i]
                    }
                  </small>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </section>
      <section className="workflow-gallery">
        <Subhead>{link ? '商品示例' : '参考视频'}</Subhead>
        <Gallery dense onPick={useCard} />
      </section>
    </>
  )
}

export function Materials() {
  const { assetTab, setTab, open, refs, edit, remove, homeSelect } = useStudio()
  return (
    <>
      <section className="heading">
        <h1>素材库</h1>
        <p>统一管理预设商品、参考素材和已收藏的带货模板。</p>
      </section>
      <div className="assets-layout">
        <div className="asset-tabs">
          {[
            [Package, '商品素材'],
            [Upload, '最近上传'],
            [Heart, '我的收藏'],
          ].map(([Icon, label]) => (
            <button key={label} aria-pressed={label === assetTab} onClick={() => setTab(label)}>
              <Icon size={22} />
              {label}
            </button>
          ))}
        </div>
        <div className="asset-content">
          <Subhead
            action={
              <button className="btn primary" onClick={() => open('asset')}>
                <Plus size={17} />
                上传素材
              </button>
            }
          >
            {assetTab}
          </Subhead>
          {assetTab === '商品素材' ? (
            <div className="product-grid">
              {[0, 2, 4].map(getPreset).map((p) => (
                <article className="product-entry" key={p.id}>
                  <button onClick={() => open('template', { id: p.id })}>
                    <img alt={p.product.name} src={media(p.cover)} />
                  </button>
                  <div>
                    <strong>
                      {p.product.brand} {p.product.name}
                    </strong>
                    <p>{p.product.details.join(' · ')}</p>
                    <button className="btn wide" onClick={() => homeSelect(p.id)}>
                      用于创作
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : assetTab === '我的收藏' ? (
            <Gallery key="likes" initial="我的收藏" dense />
          ) : refs.length ? (
            <div className="product-grid">
              {refs.map((x) => (
                <Uploaded key={x.id} item={x} />
              ))}
            </div>
          ) : (
            <Empty
              icon={<Upload />}
              title="暂无本地素材"
              text="选择一张图片或一段短视频，保存到这个浏览器中作分镜参考。"
              action={
                <button className="btn" onClick={() => open('asset')}>
                  上传素材
                </button>
              }
            />
          )}
        </div>
      </div>
    </>
  )
}
function Uploaded({ item }) {
  const { open, remove } = useStudio()
  const url = useFile(item.id)
  return (
    <article className="product-entry">
      {url ? (
        item.type.startsWith('image') ? (
          <img alt={item.name} src={url} />
        ) : (
          <video src={url} controls playsInline />
        )
      ) : (
        <p>{url === null ? '读取中' : '素材已失效'}</p>
      )}
      <div>
        <strong title={item.name}>{item.name}</strong>
        <p>{friendlyDate(item.date)}</p>
        <div className="flex">
          <button className="btn compact" onClick={() => open('asset', { item })}>
            对照预设
          </button>
          <button
            className="iconbox"
            aria-label={'删除' + item.name}
            onClick={() => remove('reference', item.id)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  )
}
function ProjectTile({ item, type }) {
  const { open, edit, remove } = useStudio()
  const draft = type === 'draft',
    pending = type === 'task'
  const cfg = draft ? item : item.cfg,
    p = getPreset(cfg.preset)
  const id = draft ? cfg.draftId : item.id
  const enter = () => (pending ? open('task') : draft ? edit(p.id, cfg) : open('result', { project: item }))
  return (
    <article className="project-card">
      <button
        className="project-pic"
        onClick={enter}
        aria-label={draft ? '继续编辑' + p.title : '查看' + p.title}
      >
        <img alt={p.title} src={media(p.cover)} />
        <span className="status">
          {draft ? '草稿' : pending ? (item.error ? '失败' : '合成中 ' + item.progress + '%') : '已完成'}
        </span>
        <span className="play">{draft ? <Pencil /> : <Play size={20} fill="currentColor" />}</span>
      </button>
      <div className="project-caption">
        <div>
          <strong>
            {p.product.brand} · {p.title}
          </strong>
          <span>
            {cfg.duration}s · {cfg.ratio} · {cfg.size}P
          </span>
          <small>{pending ? '当前任务' : friendlyDate(draft ? cfg.updated : item.date)}</small>
        </div>
        <div>
          <button className="btn compact" onClick={enter}>
            {draft ? '继续编辑' : pending ? '查看任务' : '查看成片'}
          </button>
          {!pending && (
            <button className="iconbox" aria-label={'删除' + p.title} onClick={() => remove(type, id)}>
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
export function Projects() {
  const { projects, drafts, task, go, models } = useStudio()
  const [tab, set] = useState('全部'),
    [list, setList] = useState(false)
  const all = [
    ...(task ? [{ item: task, type: 'task', tab: task.error ? '生成失败' : '生成中' }] : []),
    ...[
      ...projects.map((item) => ({ item, type: 'project', tab: '已完成' })),
      ...models.jobs.map((item) => ({
        item,
        type: 'model',
        tab: item.state === 'ready' ? '已完成' : item.state === 'failed' ? '生成失败' : '生成中',
      })),
    ].sort((a, b) => b.item.date - a.item.date),
    ...drafts.map((item) => ({ item, type: 'draft', tab: '草稿' })),
  ]
  const visible = tab === '全部' ? all : all.filter((i) => i.tab === tab)
  return (
    <>
      <section className="heading">
        <h1>项目管理</h1>
        <p>在当前浏览器查看视频生成进度、已完成的作品和分镜草稿。</p>
      </section>
      <section>
        <div className="project-filters">
          <div className="filters">
            {['全部', '生成中', '已完成', '草稿', '生成失败'].map((key) => (
              <button key={key} aria-pressed={key === tab} onClick={() => set(key)}>
                {key} <small>{key === '全部' ? all.length : all.filter((x) => x.tab === key).length}</small>
              </button>
            ))}
          </div>
          <div className="view-options">
            <button aria-label="网格视图" aria-pressed={!list} onClick={() => setList(false)}>
              <Grid2X2 size={17} />
            </button>
            <button aria-label="列表视图" aria-pressed={list} onClick={() => setList(true)}>
              <List size={18} />
            </button>
          </div>
        </div>
        {visible.length ? (
          <div className={'project-grid' + (list ? ' list' : '')}>
            {visible.map(({ item, type }) =>
              type === 'model' ? (
                <ModelTile key={item.id} job={item} />
              ) : (
                <ProjectTile key={item.id ?? item.draftId} item={item} type={type} />
              )
            )}
          </div>
        ) : (
          <Empty
            icon={<Folder />}
            title={tab === '全部' ? '还没有创作项目' : '没有' + tab + '的项目'}
            text="使用工作台的预设开始制作第一条商品视频。"
            action={
              <button className="btn primary" onClick={() => go('home')}>
                开始创作
                <ArrowRight size={16} />
              </button>
            }
          />
        )}
      </section>
    </>
  )
}

export function Extras() {
  const { active, route, projects, edit, copy, notify, go } = useStudio()
  const [id, choose] = useState(active)
  const [which, setWhich] = useState(
    ['review', 'publishing'].includes(route) && projects.length ? projects[0].id : ''
  )
  const real = projects.find((z) => z.id === which)
  const p = getPreset(real?.cfg.preset ?? id),
    prod = p.product,
    cfg = real?.cfg
  const file = useFile(real?.id)
  const [caption, setCaption] = useState(prod.title + '\n\n' + prod.keywords)
  const [meta, setMeta] = useState(null)
  useEffect(() => {
    setCaption(prod.title + '\n\n' + prod.keywords)
    setMeta(null)
  }, [prod, which, id])
  const showProjects = ['review', 'publishing'].includes(route)
  const dims = cfg ? ratioDimensions(cfg) : [720, 1280]
  const inspect = (e) => {
    const v = e.currentTarget
    setMeta({ width: v.videoWidth, height: v.videoHeight, time: v.duration })
  }
  const info = {
    review: '本地读取视频尺寸和时长，并按当前项目设置检查字幕。没有接入平台审核。',
    publishing: '准备商品标题和话题标签。此处仅预览，不会连接或发布到 TikTok。',
    gallery: '从商品样片里挑选关键画面，逐张下载并搭配带货文案。',
    title: '选取预设商品，复制对应的英文商品标题和标签。',
  }
  return (
    <>
      <section className="heading">
        <h1>{names[route]}</h1>
        <p>{info[route]}</p>
      </section>
      <div className="extras">
        <div className="ex-media">
          {showProjects && projects.length > 0 && (
            <select aria-label="选择成片" value={which} onChange={(e) => setWhich(e.target.value)}>
              <option value="">使用预设样片</option>
              {projects.map((x) => (
                <option key={x.id} value={x.id}>
                  {getPreset(x.cfg.preset).title} · {friendlyDate(x.date)}
                </option>
              ))}
            </select>
          )}
          {real && !file ? (
            <Empty
              icon={<VideoOff />}
              title={file === null ? '正在读取' : '成片未找到'}
              text="可从项目管理重新合成。"
            />
          ) : (
            <video
              key={file || p.video}
              onLoadedMetadata={inspect}
              controls
              playsInline
              preload="metadata"
              className="preview"
              src={file || media(p.video)}
              poster={media(p.cover)}
            />
          )}
        </div>
        <div className="ex-main">
          {!real && (
            <div className="chips">
              {order.map((i) => (
                <button key={i} aria-pressed={p.id === i} onClick={() => choose(i)}>
                  {getPreset(i).title}
                </button>
              ))}
            </div>
          )}
          <h2>
            {prod.brand} · {p.title}
          </h2>
          {route === 'review' ? (
            <>
              <div className="details-grid">
                <div>
                  <span>视频分辨率</span>
                  <strong>{meta ? meta.width + ' × ' + meta.height : '读取中'}</strong>
                </div>
                <div>
                  <span>成片时长</span>
                  <strong>{meta ? Number(meta.time.toFixed(1)) + ' 秒' : '读取中'}</strong>
                </div>
                <div>
                  <span>画面比例</span>
                  <strong>{cfg?.ratio || '9:16'}</strong>
                </div>
                <div>
                  <span>已配置字幕</span>
                  <strong>{cfg?.subtitles ? cfg.lines.filter((x) => x.trim()).length : 0} / 4 段</strong>
                </div>
              </div>
              <p className="hint">
                {!meta
                  ? '请等待视频载入。'
                  : meta.width >= 720 && meta.height > meta.width
                    ? '当前画面为竖屏，适合手机全屏预览。'
                    : '可选择 9:16、720P 生成竖屏版本。'}
                {(!cfg?.subtitles || cfg.lines.some((s) => !s.trim())) &&
                  ' 部分镜头没有字幕，可回到分镜编辑页补充。'}
              </p>
            </>
          ) : (
            <>
              {route === 'gallery' && (
                <div className="frame-row">
                  {p.frames.map((u, j) => (
                    <button
                      key={u}
                      onClick={() => download(media(u), prod.brand + '-0' + (j + 1) + '.jpg')}
                      title={'下载第' + (j + 1) + '张图'}
                    >
                      <img src={media(u)} alt={prod.images[j]} />
                      <Download size={16} />
                    </button>
                  ))}
                </div>
              )}
              <label>
                发布文案
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={700}
                  className="caption-copy"
                />
              </label>
              <button className="btn" disabled={!caption.trim()} onClick={() => copy(caption)}>
                <Copy size={16} />
                复制文案
              </button>
              {route === 'publishing' && <p className="hint">仅供本地预览，未授权任何社交平台账号。</p>}
            </>
          )}
          <div className="flex">
            <button className="btn primary" onClick={() => edit(p.id, cfg || {})}>
              <Clapperboard size={17} />
              编辑分镜
            </button>
            <button className="btn" onClick={() => go('projects')}>
              项目管理
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
