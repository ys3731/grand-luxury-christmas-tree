export type TreeMode = 'FORMED' | 'CHAOS'

export interface Landmark {
  x: number
  y: number
  z: number
}

const fingerBases = [5, 9, 13, 17]
const distance = (a: Landmark, b: Landmark) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** Uses world-space bone angles, so either hand can be held at any in-plane rotation. */
export function classifyHand(points: Landmark[]): TreeMode | null {
  if (points.length !== 21) return null
  const wrist = points[0]
  let extended = 0
  let curled = 0
  for (const base of fingerBases) {
    const knuckle = points[base]
    const joint = points[base + 1]
    const tip = points[base + 3]
    const segments = distance(joint, knuckle) * distance(tip, joint)
    if (segments < 1e-8) continue
    const alignment = ((joint.x - knuckle.x) * (tip.x - joint.x)
      + (joint.y - knuckle.y) * (tip.y - joint.y)
      + (joint.z - knuckle.z) * (tip.z - joint.z)) / segments
    const reach = distance(tip, wrist) / Math.max(1e-6, distance(joint, wrist))
    if (alignment > 0.50 && reach > 1.10) extended++
    else if (alignment < 0.20 || reach < 0.96) curled++
  }
  if (extended >= 3 && curled === 0) return 'CHAOS'
  if (curled >= 3 && extended === 0) return 'FORMED'
  return null
}

/** Only a steady pose fires. Relaxing or losing the hand rearms the same gesture. */
export function createPoseLatch() {
  let candidate: TreeMode | null = null
  let fired: TreeMode | null = null
  let since = 0
  return (pose: TreeMode | null, now: number): TreeMode | null => {
    if (pose !== candidate) {
      candidate = pose
      since = now
    }
    if (now - since < 230) return null
    if (!pose) {
      fired = null
      return null
    }
    if (pose === fired) return null
    fired = pose
    return pose
  }
}

export function palmView(points: Landmark[]) {
  // The palm base stays put while the fingertips fold. Mirror the selfie-camera X axis.
  const palm = [points[0], points[5], points[9], points[13], points[17]]
  const meanX = palm.reduce((sum, p) => sum + p.x, 0) / palm.length
  const meanY = palm.reduce((sum, p) => sum + p.y, 0) / palm.length
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  return { x: clamp((0.5 - meanX) * 3.1), y: clamp((0.5 - meanY) * 2.65) }
}
