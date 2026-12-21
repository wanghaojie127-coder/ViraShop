import { getPreset, media, ratioDimensions } from './data.js'

function fitCaption(ctx, s, w, h, style) {
  let size = h * (w / h < 0.7 ? 0.042 : 0.058)
  const face =
    style === 'serif'
      ? 'Georgia, "Songti SC", serif'
      : 'Montserrat, "PingFang SC", "Microsoft YaHei", sans-serif'
  const weight = style === 'serif' ? 'bold' : '800'
  let lines
  for (; size > 10; size -= 1) {
    ctx.font = weight + ' ' + size + 'px ' + face
    const width = w * 0.853
    const tokens = s.includes(' ') ? s.split(/(?<=\s)/u) : Array.from(s)
    let line = ''
    lines = []
    for (const t of tokens) {
      if (line && ctx.measureText(line + t).width > width) {
        lines.push(line.trim())
        line = ''
      }
      line += t
    }
    if (line) lines.push(line.trim())
    if (lines.length < 3 && lines.every((l) => ctx.measureText(l).width <= width)) break
  }
  return { size, lines }
}
function draw(ctx, frame, cfg, p, t) {
  const { width: w, height: h } = ctx.canvas,
    duration = cfg.duration
  const x = (w - (h * 9) / 16) / 2
  ctx.save()
  if (x > 2) {
    ctx.save()
    ctx.filter = 'blur(' + Math.round(w * 0.037) + 'px) brightness(0.63)'
    ctx.drawImage(frame, -w * 0.18, h * 0.5 - (w * 1.38 * 8) / 9, w * 1.36, (w * 1.38 * 16) / 9)
    ctx.restore()
  }
  ctx.drawImage(frame, x, 0, (h * 9) / 16, h)
  const seg = Math.min(3, Math.floor((t * 4) / duration))
  const text = cfg.lines[seg]?.trim()
  if (cfg.subtitles && text) {
    const elapsed = t - (seg * duration) / 4
    const ramp = Math.min(1, Math.max(0, elapsed / 0.19))
    const on = 1 - Math.pow(1 - ramp, 3)
    const { size, lines } = fitCaption(ctx, text, w, h, p.id > 3 ? 'serif' : 'bold')
    const bottom = h * (cfg.ratio === '9:16' ? 0.884 : 0.87)
    const top = bottom - (lines.length - 1) * size * 1.16
    const grad = ctx.createLinearGradient(0, top - size * 2.5, 0, h)
    grad.addColorStop(0, 'rgba(13,6,19,0)')
    grad.addColorStop(0.67, 'rgba(13,6,19,.53)')
    grad.addColorStop(1, 'rgba(13,6,19,.7)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(0,0,0,.55)'
    ctx.shadowBlur = h * 0.009
    ctx.shadowOffsetY = size * 0.055
    ctx.translate(0, size * 0.32 * (1 - on))
    ctx.globalAlpha = 0.51 + 0.49 * on
    ctx.fillStyle = '#fff'
    for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], w / 2, top + i * size * 1.16, w * 0.9)
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    const brand = p.product.brand + '  /  ' + String(seg + 1).padStart(2, '0')
    ctx.font = 'bold ' + Math.round(h * (w / h < 0.7 ? 0.012 : 0.018)) + 'px Montserrat, sans-serif'
    if ('letterSpacing' in ctx) ctx.letterSpacing = size * 0.053 + 'px'
    ctx.fillStyle = '#fff'
    ctx.fillText(brand, w / 2, top - size * 1.13)
  }
  ctx.restore()
}
async function getMedia(path, signal) {
  const resp = await fetch(media(path), { signal })
  if (!resp.ok) throw new Error('预设素材暂时无法读取')
  return resp.blob()
}
export async function exportMovie(cfg, progress, signal) {
  const p = getPreset(cfg.preset)
  const [w, h] = ratioDimensions(cfg)
  if (!globalThis.VideoEncoder || !globalThis.VideoDecoder) {
    throw new Error('当前浏览器不支持本地视频合成。可直接下载原始样片，或换用新版 Chrome 打开。')
  }
  const {
    Input,
    BlobSource,
    MP4,
    CanvasSink,
    CanvasSource,
    BufferTarget,
    Output,
    Mp4OutputFormat,
    EncodedAudioPacketSource,
    EncodedPacketSink,
    canEncodeVideo,
  } = await import('mediabunny')
  const bitrate = cfg.size === 720 ? 4500000 : 2400000
  if (!(await canEncodeVideo('avc', { width: w, height: h, bitrate })))
    throw new Error('当前浏览器无法编码 MP4，请下载原始样片。')
  const inputFor = async (path) =>
    new Input({ source: new BlobSource(await getMedia(path, signal)), formats: [MP4] })
  const input = await inputFor(p.video)
  let soundInput = input,
    output
  try {
    if (cfg.music && cfg.duration !== 10)
      soundInput = await inputFor('films/beat-' + p.id + '-' + cfg.duration + '.m4a')
    const video = await input.getPrimaryVideoTrack()
    const audio = cfg.music ? await soundInput.getPrimaryAudioTrack() : null
    if (!video || !(await video.canDecode())) throw new Error('本机不能解码预设素材，请下载原始样片。')
    const sink = new CanvasSink(video, { poolSize: 3 })
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { alpha: false })
    const vs = new CanvasSource(canvas, {
      codec: 'avc',
      bitrate,
      keyFrameInterval: 1.25,
      latencyMode: 'realtime',
    })
    output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
    output.addVideoTrack(vs, { frameRate: 24 })
    const aus = audio ? new EncodedAudioPacketSource('aac') : null
    if (aus) output.addAudioTrack(aus)
    await document.fonts?.ready
    signal.throwIfAborted()
    await output.start()
    progress(6)
    const localStop = new AbortController()
    async function writeMusic() {
      if (!audio) return
      const config = await audio.getDecoderConfig()
      let first = true
      for await (const packet of new EncodedPacketSink(audio).packets()) {
        signal.throwIfAborted()
        localStop.signal.throwIfAborted()
        if (packet.timestamp < -0.00001) continue
        if (packet.timestamp >= cfg.duration) break
        await aus.add(packet, first ? { decoderConfig: config } : undefined)
        first = false
      }
      aus.close()
    }
    async function paintFrames() {
      const frames = 24 * cfg.duration
      const stamps = Array.from({ length: frames }, (_, i) => ((i + 0.26) * 10) / frames)
      let index = 0
      for await (const img of sink.canvasesAtTimestamps(stamps)) {
        signal.throwIfAborted()
        localStop.signal.throwIfAborted()
        if (!img) throw new Error('视频镜头读取失败，请重新生成。')
        draw(ctx, img.canvas, cfg, p, index / 24)
        await vs.add(index / 24, 1 / 24)
        ++index
        if (index % 4 === 0) progress(6 + Math.round((90 * index) / frames))
        if (index % 18 === 0) await new Promise((r) => setTimeout(r, 0))
      }
      if (index !== frames) throw new Error('没有读完全部分镜，请重试。')
      vs.close()
    }
    try {
      await Promise.all([paintFrames(), writeMusic()])
    } catch (err) {
      localStop.abort()
      throw err
    }
    signal.throwIfAborted()
    await output.finalize()
    signal.throwIfAborted()
    progress(99)
    return new Blob([output.target.buffer], { type: 'video/mp4' })
  } finally {
    if (output?.state === 'started') await output.cancel().catch(() => {})
    if (soundInput !== input) soundInput.dispose()
    input.dispose()
  }
}
