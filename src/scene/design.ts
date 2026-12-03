import * as T from 'three'

export type V3 = [number, number, number]
export type Placement = {
  target: V3
  chaos: V3
  rotation: V3
  scale: V3
  color: string
  seed: number
}

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function scatter(random: () => number, reach = 1): V3 {
  const z = random() * 2 - 1
  const angle = random() * Math.PI * 2
  const r = (0.25 + 0.75 * Math.cbrt(random())) * reach
  const h = Math.sqrt(1 - z * z)
  return [r * h * Math.sin(angle) * 6.1, r * z * 4.75, r * h * Math.cos(angle) * 4.6]
}

export const bottom = -3.12
export const treeHeight = 6.78
export const tau = Math.PI * 2
export function radius(h: number) {
  return 2.7 * (1 - h) ** 0.91 * (1 - 0.052 * Math.cos(h * 29)) + 0.045
}
export function onTree(h: number, a: number, extra: number): V3 {
  const r = radius(h) + extra
  return [Math.sin(a) * r, bottom + treeHeight * h, Math.cos(a) * r]
}

const metals = ['#dfa74c', '#eeb761', '#ffdf96', '#b77a28', '#e1be77', '#efcb8c']
const jewels = ['#a51c34', '#762031', '#0d7263', '#157c68', '#9b2834', '#214b43', '#f2d299']
const wrap = ['#761c31', '#143e32', '#c4964d', '#b54a3e', '#0d6456', '#d6c19b', '#9c2c37']

export function createDecor() {
  const rnd = randomSequence(2492)
  const pick = (colors: string[]) => colors[Math.floor(rnd() * colors.length)]
  const item = (target: V3, scale: V3, color: string, rotation: V3 = [0, 0, 0]): Placement =>
    ({ target, scale, color, rotation, chaos: scatter(rnd), seed: rnd() })
  const baubles: Placement[] = [], lacquer: Placement[] = [], lights: Placement[] = []
  const pearls: Placement[] = [], presents: Placement[] = [], photos: Placement[] = []
  for (let i = 0; i < 205; i++) {
    const h = 1 - Math.sqrt(0.008 + 0.98 * rnd())
    const a = tau * (i * 0.61803398875 + rnd() * 0.035)
    const size = (0.069 + rnd() ** 1.75 * 0.13) * (1.04 - h * 0.26)
    const red = rnd() > 0.52
    const target = onTree(h, a, 0.00 + rnd() * 0.08)
    const f = rnd() < 0.12 ? 1.38 : 1
    ;(red ? lacquer : baubles).push(item(target, [size, size * f, size], pick(red ? jewels : metals)))
  }
  // Petite pearl swags dip between the tie points of each spiral.
  for (let i = 0; i < 650; i++) {
    const t = i / 649
    const a = t * tau * 4.8 + 0.56
    const h = 0.036 + t * 0.90 - 0.038 * (1 - t * 0.6) * (0.5 + 0.5 * Math.cos(a * 4.3))
    const size = 0.025 + (1 - t) * 0.014
    pearls.push(item(onTree(h, a, 0.092), [size, size, size], pick(metals)))
  }
  // The electric garland has its own route through the branches.
  for (let i = 0; i < 465; i++) {
    const h = 0.018 + rnd() * 0.955
    const a = rnd() * tau
    const size = (rnd() < 0.12 ? 0.041 : 0.018 + rnd() * 0.014)
    const color = pick(['#ffd77c', '#ffdf9b', '#ffc75c', '#fff0bb', '#ffce72'])
    lights.push(item(onTree(h, a, -0.065 + rnd() * 0.22), [size, size, size], color))
  }
  for (let i=0; i<27; i++) {
    const h = 0.095 + 0.74 * ((i * 0.61803) % 1)
    const a = i * 2.39996 + 0.61
    const s = (0.17 + rnd() * 0.08) * (1-h * 0.3)
    presents.push(item(onTree(h, a, 0.10), [s, s * (0.8+rnd()*0.35), s*0.85], pick(wrap), [0, a+0.4, (rnd()-0.5)*0.26]))
  }
  const floorGifts: Array<[number,number,number,number,string]> = [
    [-1.65,1.02,0.85,0.65,'#7b182d'], [-2.30,0.52,0.64,0.49,'#c99d55'],
    [-1.81,1.56,0.6,0.43,'#0e5c4c'], [-1.14,1.74,0.45,0.41,'#aa713b'],
    [1.82,0.66,0.81,0.67,'#0e5147'], [2.14,1.14,0.53,0.40,'#b18446'],
    [1.51,1.66,0.65,0.46,'#772031'], [0.87,2.0,0.35,0.39,'#e1bb7b'],
    [-0.53,2.06,0.51,0.38,'#0e5144'], [2.40,-0.24,0.46,0.48,'#95293c'],
    [-2.56,-0.14,0.48,0.51,'#0d4f42'], [0.39,1.84,0.45,0.42,'#923044']
  ]
  for (const [x,z,w,h,color] of floorGifts)
    presents.push(item([x,-3.65+h*0.5,z],[w,h,w*(0.76+rnd()*0.20)],color,[0,(rnd()-0.5)*0.95,0]))
  // Successive rings offset their photos so the front is composed at the initial angle.
  const tiers = [[0.18,6,0.5],[0.36,6,-0.16],[0.54,5,0.51],[0.705,4,-0.28],[0.845,2,0.2]]
  for (const [h,n,start] of tiers) {
    for (let k=0;k<n;k++) {
      const a = start + tau*k/n
      const pos = onTree(h+(rnd()-0.5)*0.065, a, 0.24)
      const s = (0.50 + 0.10*rnd()) * (1-h*0.19)
      photos.push(item(pos,[s,s*1.23,s],'#f7eaca',[-0.04+rnd()*0.11,a,(rnd()-0.5)*0.27]))
    }
  }
  return {baubles, lacquer, lights, pearls, presents, photos}
}

export function morphProgress(p: number, response: number) {
  // Response biases progress while both endpoints remain exact.
  return p / (p + (1-p)*response || 1)
}

export function updateTransform(object: T.Object3D, item: Placement, p: number, tumble = 1) {
  const arc = Math.sin(p*Math.PI)
  const [x,y,z] = item.target
  const [cx,cy,cz] = item.chaos
  const phase = item.seed * tau
  object.position.set(
    T.MathUtils.lerp(x,cx,p) + arc * 0.32 * Math.sin(phase),
    T.MathUtils.lerp(y,cy,p) + arc * (0.15 + 0.40*item.seed),
    T.MathUtils.lerp(z,cz,p) + arc * 0.32 * Math.cos(phase),
  )
  object.rotation.set(item.rotation[0] + p*(item.seed-0.5)*1.9*tumble,
    item.rotation[1]+p*Math.sin(phase)*2.7*tumble, item.rotation[2]+p*Math.cos(phase)*1.25*tumble)
  object.scale.set(...item.scale)
  object.updateMatrix()
}
