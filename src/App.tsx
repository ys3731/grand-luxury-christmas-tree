import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon, Mark } from './Icons'
import { defaultPhotos } from './photos'
import { useHandControl } from './useHandControl'

const TreeScene = lazy(() => import('./TreeScene'))
type Mode = 'CHAOS' | 'FORMED'
type Photo = {url:string; title:string}
type Panel = 'guide' | 'album' | null

class SceneBoundary extends Component<{children: ReactNode; onFail: () => void}, {failed: boolean}> {
  state = {failed: false}
  static getDerivedStateFromError() { return {failed: true} }
  componentDidCatch() { this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

async function readPhoto(file: File): Promise<Photo> {
  const blobUrl = URL.createObjectURL(file)
  try {
    const picture = new Image()
    picture.src = blobUrl
    await picture.decode()
    const ratio = Math.min(1, 900 / Math.max(picture.width, picture.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(picture.width * ratio))
    canvas.height = Math.max(1, Math.round(picture.height * ratio))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('canvas')
    context.drawImage(picture, 0, 0, canvas.width, canvas.height)
    return {url: canvas.toDataURL('image/jpeg', 0.84), title:file.name.replace(/\.[^.]+$/, '')}
  } finally { URL.revokeObjectURL(blobUrl) }
}

export default function App() {
  const [mode, setMode] = useState<Mode>('FORMED')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const [selected, setSelected] = useState<number|null>(null)
  const [ownPhotos, setOwnPhotos] = useState<Photo[]>([])
  const [albumNote, setAlbumNote] = useState('')
  const [importing, setImporting] = useState(false)
  const [immersive, setImmersive] = useState(false)
  const view = useRef({x:0, y:0})
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const allPhotos = useMemo(() => [...ownPhotos, ...defaultPhotos], [ownPhotos])
  const urls = useMemo(() => allPhotos.map(photo => photo.url), [allPhotos])
  const hand = useHandControl({onMode:setMode, view})
  const activeCamera = ['loading','searching','tracking'].includes(hand.status)
  const closePanel = useCallback(() => { setPanel(null); setSelected(null) }, [])
  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => setFailed(true), [])
  const toggleMode = useCallback(() => setMode(current => current === 'FORMED' ? 'CHAOS' : 'FORMED'), [])
  const setFull = useCallback(async () => {
    if (document.fullscreenElement) { await document.exitFullscreen(); return }
    if (immersive) { setImmersive(false); return }
    try {
      if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      setImmersive(true)
    } catch { setImmersive(true) }
  }, [immersive])
  useEffect(() => {
    const sync = () => setImmersive(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal()
    else if (!panel && dialog.current?.open) dialog.current.close()
  }, [panel])
  useEffect(() => {
    const keydown = (e:KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return
      if (panel) {
        if (panel === 'album' && selected !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault()
          setSelected((selected + (e.key === 'ArrowRight' ? 1 : -1) + allPhotos.length) % allPhotos.length)
        }
        return
      }
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) toggleMode() }
      if (e.key === 'Escape') setImmersive(false)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        view.current.x = Math.max(-1, Math.min(1, view.current.x + (e.key === 'ArrowLeft' ? -.18 : .18)))
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [panel, selected, allPhotos.length, toggleMode])
  const addImages = async (files: FileList|null) => {
    if (!files?.length) return
    const incoming = Array.from(files)
    const allowed = incoming.filter(f => f.type.startsWith('image/')).slice(0, 12 - ownPhotos.length)
    setImporting(true)
    const added:Photo[] = []
    for (const file of allowed) { try { added.push(await readPhoto(file)) } catch { /* Keep valid photos in a mixed selection. */ } }
    setOwnPhotos(previous => [...added, ...previous].slice(0, 12))
    setAlbumNote(added.length ? `已把 ${added.length} 张照片挂上树。${incoming.length > added.length ? '部分照片超出数量或无法读取。' : ''}` : '请选择可读取的 JPG、PNG 或 WebP 照片。')
    setImporting(false)
    if (fileInput.current) fileInput.current.value = ''
  }
  const cameraAction = () => activeCamera ? hand.stop() : void hand.start()
  const stateText = mode === 'FORMED' ? '已聚合' : '已散开'
  return <main className={`experience ${immersive ? 'immersive' : ''}`} data-mode={mode}>
    <div className="atmosphere" aria-hidden="true"><div className="vault vault-a"/><div className="vault vault-b"/><div className="vault vault-c"/></div>
    <header className="masthead">
      <div className="identity"><Mark/><span>NOËL <i>ATELIER</i></span></div>
      <nav aria-label="场景工具" className="flex items-center">
        <button className="nav-action" onClick={() => setPanel('guide')}><Icon name="guide" size={17}/><span>操作指南</span></button>
        <span className="nav-divider"/>
        <button className="icon-btn" aria-label={immersive ? '退出全屏' : '全屏欣赏'} title={immersive ? '退出全屏' : '全屏欣赏'} onClick={() => void setFull()}><Icon name="expand" size={18}/></button>
      </nav>
    </header>
    <section className="stage" aria-label="可拖动旋转的三维圣诞树">
      <SceneBoundary onFail={onFail}><Suspense fallback={null}><TreeScene mode={mode} view={view} photos={urls} onReady={onReady} onError={onFail}/></Suspense></SceneBoundary>
      {(!ready || failed) && <div className="scene-feedback" role="status"><Icon name="star"/><span>{failed ? '此设备暂时无法显示 3D 场景，请开启浏览器硬件加速后重试。' : '正在点亮圣诞树…'}</span>{failed && <button onClick={() => location.reload()}>重新载入</button>}</div>}
    </section>
    <section className="intro">
      <div className="eyebrow"><span/>豪华互动圣诞树 <b> / </b> NOËL EN 3D</div>
      <h1 aria-label="The Gilded Evergreen · 豪华互动圣诞树">The Gilded<br/><em>Evergreen</em></h1>
      <div className="filigree" aria-hidden="true"><span/><Icon name="star" size={13}/><span/></div>
      <p className="intro-copy">张开手掌，让金光与相片散入夜色。<br/>握紧拳头，让它们在枝头重逢。</p>
      <button className="gold-button camera-button" onClick={cameraAction} aria-pressed={activeCamera}><Icon name={activeCamera ? 'camera' : 'hand'} size={19}/>{activeCamera ? hand.status === 'loading' ? '取消开启' : '关闭手势' : hand.status === 'error' ? '重试手势控制' : '开启手势控制'}</button>
      <p className="camera-note" role="status">{hand.status === 'off' ? '摄像头画面仅在本机处理' : hand.message}</p>
    </section>
    <div className={`video-frame ${activeCamera && hand.status !== 'loading' ? 'show' : ''}`}>
      <video ref={hand.videoRef} muted autoPlay playsInline aria-label="手势摄像头预览"/>
      <div><span className="signal"/>{hand.status === 'tracking' ? '已识别手部' : '等待手掌入镜'}</div>
    </div>
    <div className="scene-caption"><span className="signal"/><span>{stateText}</span><b>/</b><i>{mode === 'FORMED' ? 'FORMED' : 'CHAOS'}</i></div>
    <div className="bottom-bar">
      <div className="modes" role="group" aria-label="圣诞树形态">
        <button aria-pressed={mode === 'FORMED'} onClick={() => setMode('FORMED')}><Icon name="tree" size={17}/>聚合成树</button>
        <button aria-pressed={mode === 'CHAOS'} onClick={() => setMode('CHAOS')}><Icon name="scatter" size={17}/>释放星光</button>
      </div>
      <div className="drag-hint"><Icon name="move" size={19}/><span>拖动环绕欣赏</span></div>
      <button className="album-link" onClick={() => setPanel('album')}>
        <span className="print-stack" aria-hidden="true">{allPhotos.slice(0, 3).map((p,i) => <img key={i} alt="" src={p.url}/>)}</span>
        <span><strong>树上的相册</strong><small>{allPhotos.length} 张相片</small></span><Icon name="next" size={14}/>
      </button>
    </div>
    <dialog ref={dialog} className="panel" onCancel={closePanel} onClose={closePanel} onClick={e => { if (e.target === dialog.current) { const b=dialog.current.getBoundingClientRect(); if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) closePanel() } }} aria-labelledby="panel-title">
      {panel && <><div className="panel-head"><div><small>NOËL ATELIER</small><h2 id="panel-title">{panel === 'guide' ? '操作指南' : selected === null ? '树上的相册' : allPhotos[selected].title}</h2></div><button className="icon-btn" onClick={closePanel} aria-label="关闭窗口"><Icon name="close"/></button></div>
      {panel === 'guide' ? <><div className="gesture-list">{([
        ['hand','张开手掌','让枝叶、彩球和拍立得向四周散开。'],
        ['fist','握紧拳头','让每一件装饰回到树上。'],
        ['move','缓缓移动手掌','左右移动改变观察角度，上下移动调整视线。']
      ] as const).map(([icon, title, desc]) => <div key={icon}><Icon name={icon} size={27}/><section><h3>{title}</h3><p>{desc}</p></section></div>)}</div><p className="guide-note">开启手势后，让一只手完整入镜并短暂停留。也可以点击下方的形态按钮、拖动场景，或用空格键切换、左右方向键转动。</p><button className="gold-button" onClick={closePanel}>回到圣诞树</button></> :
      selected === null ? <><p className="panel-copy">点选相片可放大欣赏，也可以把自己的回忆挂上枝头。</p><div className="gallery">{allPhotos.map((p,i) => <button className="print" key={p.url + i} onClick={() => setSelected(i)}><img alt="" src={p.url}/><span>{p.title}</span></button>)}</div><div className="gallery-actions"><button className="soft-button" disabled={importing || ownPhotos.length >= 12} onClick={() => fileInput.current?.click()}><Icon name="upload" size={16}/>{importing ? '正在挂相片…' : '挂上我的相片'}</button><small>本次浏览可添加 12 张，仅在本机显示</small></div><p className="album-note" role="status">{albumNote}</p><input type="file" accept="image/*" multiple hidden ref={fileInput} onChange={e => void addImages(e.target.files)}/></> :
      <div className="photo-detail"><figure><img src={allPhotos[selected].url} alt={allPhotos[selected].title}/></figure><div className="detail-nav"><button className="icon-btn" aria-label="上一张" onClick={() => setSelected((selected+allPhotos.length-1)%allPhotos.length)}><Icon name="back"/></button><button className="soft-button" onClick={() => setSelected(null)}>返回相册</button><button className="icon-btn" aria-label="下一张" onClick={() => setSelected((selected+1)%allPhotos.length)}><Icon name="next"/></button></div></div>}</>}
    </dialog>
  </main>
}
