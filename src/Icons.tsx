import type { CSSProperties } from 'react'

export type IconName = 'hand' | 'tree' | 'scatter' | 'album' | 'guide' | 'expand' | 'close' | 'move' | 'fist' | 'upload' | 'camera' | 'turn' | 'back' | 'next' | 'star'

const paths: Record<IconName, React.ReactNode> = {
  hand: <><path d="M8 12V6.4a1.45 1.45 0 0 1 2.9 0V11 4.5a1.45 1.45 0 0 1 2.9 0V11 5.8a1.45 1.45 0 0 1 2.9 0v6-3a1.45 1.45 0 0 1 2.9 0v5.4c0 4.7-2.9 7.2-6.4 7.2-2.8 0-4.2-1.4-5.8-3.6l-3.2-4.6c-.9-1.5.9-3 2.2-1.9l2.5 2.4"/></>,
  tree: <><path d="m12 2.8 4.3 5.8h-2.4l4.5 5.4h-3.2l4.4 4.4H4.4l4.4-4.4H5.6l4.5-5.4H7.7zM12 18.6v3"/></>,
  scatter: <><path d="m9 3 1.2 3.7L14 8l-3.8 1.3L9 13l-1.2-3.7L4 8l3.8-1.3zM17 12l1 2.9 3 1.1-3 1-1 3-1-3-3-1 3-1.1z"/><path d="M5 16v4m-2-2h4m12-15v4m-2-2h4"/></>,
  album: <><rect x="6.5" y="3" width="13" height="16.5" rx="1.5"/><path d="M4 5.5v15.1c0 .5.4.9.9.9h12M9 6.2h8v8.2H9zM9.1 13.5l2.5-3 2.1 2 1.4-1.8 1.8 2.4"/></>,
  guide: <><circle cx="12" cy="12" r="9"/><path d="M9.6 9.1c.1-1.3 1.1-2 2.5-2 1.5 0 2.5.9 2.5 2.2 0 2-2.7 2-2.7 4M12 16.3h.01"/></>,
  expand: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  move: <path d="M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4"/>,
  fist: <><path d="M5.5 13V9.2a1.6 1.6 0 0 1 3.2 0V7.4a1.6 1.6 0 0 1 3.2 0V6.5a1.6 1.6 0 0 1 3.2 0v.8a1.6 1.6 0 0 1 3.2 0v5.5l1-.5a1.4 1.4 0 0 1 1.8 1.8l-2.5 4.5a5.5 5.5 0 0 1-4.6 2.2h-2.5c-4 0-6-3.2-6-7.8Z"/><path d="M8.7 9.2V12m3.2-4.6v4m3.2-4v4"/></>,
  upload: <path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>,
  camera: <><rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="m15.5 10 6-3v10l-6-3"/></>,
  turn: <><path d="M4 9a8 8 0 1 1 .6 7M4 4v5h5"/></>,
  back: <path d="m15 5-7 7 7 7"/>,
  next: <path d="m9 5 7 7-7 7"/>,
  star: <path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/>,
}
export function Icon({name,size=20,style}: {name:IconName;size?:number;style?:CSSProperties}) {
  return <svg aria-hidden="true" width={size} height={size} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}
export function Mark() {
  return <svg className="mark" viewBox="0 0 44 48" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round" aria-hidden="true"><path d="M22 1 25.9 15.7l11.8-6.9-6.3 12.6 11.2 2.7-11.2 3.1 6.3 12.4-12.1-7.2L22 47l-3.8-14.6-12 7.2 6.3-12.4L1.4 24l11.1-2.6L6.2 8.8l11.9 6.9Z"/><path d="M22 1v46M1.4 24h41.2M6.2 8.8l31.5 30.8M6.2 39.6 37.7 8.8M22 13l4 11-4 11-4-11z"/></svg>
}
