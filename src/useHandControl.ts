import { useCallback, useEffect, useRef, useState } from 'react'
import { classifyHand, createPoseLatch, palmView, type Landmark, type TreeMode } from './gesture/handPose'

type Status = 'off' | 'loading' | 'searching' | 'tracking' | 'error'
type Info = { status: Status, message: string }
type Options = { onMode: (mode: TreeMode) => void, view: { current: { x: number, y: number } } }
type Result = { landmarks: Landmark[][], worldLandmarks: Landmark[][] }
type Detector = { detectForVideo(video: HTMLVideoElement, time: number): Result, close(): void }
type VisionLibrary = {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> }
  HandLandmarker: { createFromOptions(files: unknown, options: {
    baseOptions: { modelAssetPath: string, delegate: 'CPU' }, runningMode: 'VIDEO',
    numHands: number, minHandDetectionConfidence: number, minTrackingConfidence: number
  }): Promise<Detector> }
}
type CameraSession = {
  frame: number, stream?: MediaStream, video?: HTMLVideoElement, detector?: Detector,
  onEnded?: () => void
}

const idle: Info = { status: 'off', message: '摄像头已关闭' }
const searching: Info = { status: 'searching', message: '把一只手放入镜头画面' }
const tracking: Info = { status: 'tracking', message: '已识别手部，张开或握拳切换场景' }

async function loadDetector(): Promise<Detector> {
  const root = new URL(import.meta.env.BASE_URL + 'hand/', document.baseURI).href
  const moduleUrl = root + 'vision_bundle.mjs'
  const vision: VisionLibrary = await import(/* @vite-ignore */ moduleUrl)
  const files = await vision.FilesetResolver.forVisionTasks(root + 'wasm')
  return vision.HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: root + 'hand_landmarker.task', delegate: 'CPU' },
    runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.55, minTrackingConfidence: 0.52,
  })
}

function explainError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      return '摄像头权限未开启。可以在浏览器地址栏允许使用，也可以用下方按钮操作。'
    if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError')
      return '没有找到可用的摄像头。连接摄像头后可重试，也可以使用按钮。'
    if (error.name === 'NotReadableError' || error.name === 'AbortError')
      return '摄像头暂时无法读取。请关闭占用摄像头的应用，再试一次。'
  }
  return '手势识别暂时无法启动。请刷新页面重试，或使用按钮和拖动控制。'
}

export function useHandControl(options: Options) {
  const [info, setInfo] = useState<Info>(idle)
  const optionsRef = useRef(options)
  const videoRef = useRef<HTMLVideoElement>(null)
  const active = useRef<CameraSession | null>(null)
  useEffect(() => { optionsRef.current = options }, [options])

  const release = useCallback(() => {
    const session = active.current
    active.current = null
    if (!session) return
    cancelAnimationFrame(session.frame)
    for (const track of session.stream?.getTracks() ?? []) {
      if (session.onEnded) track.removeEventListener('ended', session.onEnded)
      track.stop()
    }
    if (session.video) {
      session.video.pause()
      session.video.srcObject = null
    }
    session.detector?.close()
  }, [])

  const stop = useCallback(() => { release(); setInfo(idle) }, [release])

  useEffect(() => {
    const onVisibility = () => { if (document.hidden && active.current) stop() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', stop)
    return () => {
      window.removeEventListener('pagehide', stop)
      document.removeEventListener('visibilitychange', onVisibility)
      release()
    }
  }, [release, stop])

  const start = useCallback(async () => {
    if (active.current) return
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setInfo({ status: 'error', message: '请在支持摄像头的浏览器中通过 HTTPS 或 localhost 打开此页面。' })
      return
    }
    const session: CameraSession = { frame: 0 }
    active.current = session
    const isCurrent = () => active.current === session
    const fail = (message: string) => {
      if (!isCurrent()) return
      release()
      setInfo({ status: 'error', message })
    }
    setInfo({ status: 'loading', message: '正在请求摄像头权限…' })
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } },
      })
      if (!isCurrent()) { stream.getTracks().forEach(track => track.stop()); return }
      session.stream = stream
      session.onEnded = () => fail('摄像头连接已中断，请重新开启手势控制。')
      stream.getVideoTracks().forEach(track => track.addEventListener('ended', session.onEnded!))
      const video = videoRef.current
      if (!video) { fail('摄像头预览尚未就绪，请重新开启手势控制。'); return }
      session.video = video
      video.playsInline = true
      video.muted = true
      video.srcObject = stream
      await video.play()
      if (!isCurrent()) return
      setInfo({ status: 'loading', message: '正在载入本地手势模型…' })
      const detector = await loadDetector()
      if (!isCurrent()) { detector.close(); return }
      session.detector = detector
      setInfo(searching)
      const latch = createPoseLatch()
      let wasTracked = false
      let lastSample = -Infinity
      let lastVideoTime = -1
      let lastSeen = -Infinity

      function sample(now: number) {
        if (!isCurrent()) return
        // Cap synchronous inference at 10 Hz, leaving render frames for the 3D scene.
        if (video && video.readyState >= 2 && now - lastSample >= 100 && video.currentTime !== lastVideoTime) {
          lastSample = now
          lastVideoTime = video.currentTime
          try {
            const result = detector.detectForVideo(video, now)
            const points = result.landmarks[0]
            if (points?.length === 21) {
              lastSeen = now
              if (!wasTracked) { wasTracked = true; setInfo(tracking) }
              const target = palmView(points)
              const current = optionsRef.current.view.current
              current.x += (target.x - current.x) * 0.32
              current.y += (target.y - current.y) * 0.32
              const mode = latch(classifyHand(result.worldLandmarks[0] ?? []), now)
              if (mode) optionsRef.current.onMode(mode)
            } else {
              latch(null, now)
              if (wasTracked && now - lastSeen > 380) { wasTracked = false; setInfo(searching) }
            }
          } catch { fail('手势模型读取画面失败。可以重新开启，或使用按钮和拖动。'); return }
        }
        session.frame = requestAnimationFrame(sample)
      }
      session.frame = requestAnimationFrame(sample)
    } catch (err) { fail(explainError(err)) }
  }, [release])

  return { ...info, start, stop, videoRef }
}
