import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { bottom, radius, randomSequence, scatter, tau, treeHeight } from './design'
import type { V3 } from './design'

function makePine() {
  const rnd = randomSequence(931145)
  const nodes: number[]=[], dest: number[]=[], colors: number[]=[], directions: number[]=[], sizes: number[]=[]
  const wood: number[]=[], woodDest: number[]=[], woodColors: number[]=[]
  const needlePalette = ['#286348','#175038','#1b573e','#184736','#526f49','#134331','#2b6349','#41654b'].map(c=>new T.Color(c))
  const underPalette = ['#0a2d20','#0b3524','#133b29','#093727','#0e3926'].map(c=>new T.Color(c))
  const shades = new T.Color()
  function blade(pos: V3, direction: V3, cluster: V3, color: T.Color, factor: number, s: number) {
    nodes.push(...pos)
    const end = scatter(rnd)
    const share = rnd()<0.80 ? 0.70 : 0.03
    dest.push(T.MathUtils.lerp(end[0],cluster[0],share),T.MathUtils.lerp(end[1],cluster[1],share),T.MathUtils.lerp(end[2],cluster[2],share))
    directions.push(...direction)
    shades.copy(color).multiplyScalar(factor)
    colors.push(shades.r,shades.g,shades.b)
    sizes.push(s)
  }
  function feather(root: V3, edge: V3, crest: V3, under: T.Color, brightness: number, cluster: V3) {
    for (const [i, point] of [root,crest,edge].entries()) {
      wood.push(...point)
      woodDest.push(...cluster)
      shades.copy(under).multiplyScalar(brightness*(i===1?1.24:i===0?0.79:1))
      woodColors.push(shades.r,shades.g,shades.b)
    }
  }
  // Each whorl has overlapping boughs. Each bough has paired, slightly drooping
  // side shoots, with individually angled needle sprites layered over the shoots.
  for (let layer=0; layer<30; layer++) {
    const level=(layer+0.22)/30.4
    const count=Math.round(7+24*(1-level)**0.78)
    for (let branch=0;branch<count;branch++) {
      const h=T.MathUtils.clamp(level+(rnd()-0.5)*0.018,0,0.99)
      const a=tau*(branch/count+layer*0.38197)+(rnd()-0.5)*0.08
      const sx=Math.sin(a), sz=Math.cos(a)
      const outward=radius(h)*(0.91+rnd()*0.12)
      const spread=(0.105+0.36*(1-h))*(0.75+rnd()*0.43)
      const sag=(0.13+0.24*(1-h))*(0.77+rnd()*0.40)
      const bend=(rnd()-0.5)*0.28
      const baseY=bottom+treeHeight*h
      const bendPos=(fraction: number, lateral: number, drop: number): V3 => {
        const r=outward*(0.22+0.81*fraction)
        const d=lateral+bend*fraction*fraction
        return [sx*r+sz*d,baseY+sag*(1.03-1.38*fraction+0.46*Math.sin(fraction*Math.PI))-drop,sz*r-sx*d]
      }
      const seedShade=0.76+0.32*rnd()+0.18*Math.cos(a-0.8)
      const tint=needlePalette[Math.floor(rnd()*needlePalette.length)]
      const under=underPalette[Math.floor(rnd()*underPalette.length)]
      for(let pair=0;pair<8;pair++) {
        const t=pair/9
        const cluster=scatter(rnd)
        for(const sign of [-1,1]) {
          const length=(0.11+0.105*(1-t))*(0.85+0.35*rnd())
          const fan=sign*spread*(0.55+0.66*Math.sin(Math.PI*(0.08+t*0.92)))*(0.85+rnd()*0.27)
          const root=bendPos(t,0,0), edge=bendPos(t+length,fan,0.045+0.1*(1-h))
          const crest=bendPos(t+length*.78,fan*.40,-0.012)
          feather(root,edge,crest,under,seedShade*(0.83+0.24*t),cluster)
          const dx=edge[0]-root[0], dy=edge[1]-root[1], dz=edge[2]-root[2]
          for(let needle=0;needle<9;needle++){
            const n=(needle+rnd())/9
            const barb=(rnd()-0.47)*(0.07+0.12*(1-h))
            const x=root[0]+n*dx+sz*barb, z=root[2]+n*dz-sx*barb
            const y=root[1]+dy*n+Math.sin(n*Math.PI)*0.035+(rnd()-0.5)*0.06
            const a1=a+sign*(0.39+0.97*rnd())+(rnd()-0.5)*0.73
            const highlight = rnd()<0.037 ? 1.62 : 1
            blade([x,y,z],[Math.sin(a1),-0.35-rnd()*0.7,Math.cos(a1)],cluster,tint,seedShade*(0.70+n*0.48+rnd()*0.40)*highlight,0.060+rnd()*0.073)
          }
        }
      }
    }
  }
  function geometry(p:number[],d:number[],c:number[]) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('aChaos',new T.Float32BufferAttribute(d,3))
    g.setAttribute('aColor',new T.Float32BufferAttribute(c,3))
    return g
  }
  const needles=geometry(nodes,dest,colors), boughs=geometry(wood,woodDest,woodColors)
  needles.setAttribute('aDirection',new T.Float32BufferAttribute(directions,3))
  needles.setAttribute('aSize',new T.Float32BufferAttribute(sizes,1))
  const rank=randomSequence(21671)
  needles.setAttribute('aRank',new T.BufferAttribute(Float32Array.from({length:sizes.length},rank),1))
  return {needles,boughs}
}

const common = `
attribute vec3 aChaos;
attribute vec3 aColor;
uniform float uProgress;
varying vec3 vColor;
vec3 place() {
  float p=uProgress;
  return mix(position,aChaos,p)+vec3(sin(aChaos.y),0.7,cos(aChaos.x))*sin(p*3.14159)*0.2;
}`
const vertex = common + `
attribute float aSize;
attribute float aRank;
attribute vec3 aDirection;
uniform float uPixels;
varying vec2 vDirection;
void main() {
  vec4 mv=modelViewMatrix*vec4(place(),1.);
  gl_Position=projectionMatrix*mv;
  vec3 axis=mat3(modelViewMatrix)*aDirection;
  vDirection=normalize(vec2(axis.x,-axis.y)+vec2(.0001));
  float dispersed=smoothstep(.06,.92,uProgress);
  float visibility=1.-smoothstep(aRank,aRank+.065,.945*dispersed);
  gl_PointSize=clamp(aSize*(uPixels*.5)*projectionMatrix[1][1]/-mv.z,1.45,18.)
    *mix(1.,.57,dispersed)*visibility;
  if(visibility<.025) gl_Position=vec4(2.,2.,2.,1.);
  vColor=aColor*mix(1.,.76,dispersed);
}`
const frag = `
varying vec3 vColor;
varying vec2 vDirection;
void main() {
  vec2 q=gl_PointCoord-.5;
  vec2 dir=normalize(vDirection);
  float along=dot(q,dir);
  float across=abs(dot(q,vec2(-dir.y,dir.x)));
  float width=.046+.062*(.5-along);
  float cover=(1.-smoothstep(width*.55,width+fwidth(across),across))*(1.-smoothstep(.40,.51,abs(along)));
  if(cover<.24) discard;
  gl_FragColor=vec4(vColor*(.82+.26*(along+.5)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const underVertex = common + `
void main() {
  float p=smoothstep(0.,.88,uProgress);
  vec3 tip=mix(position,aChaos,p);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(tip,1.);vColor=aColor;
}`
const underFrag = `
varying vec3 vColor;
void main() {
  gl_FragColor=vec4(vColor,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export default function Evergreen({progress}:{progress:{current:number}}) {
  const {gl}=useThree()
  const pine=useMemo(makePine,[])
  const uniforms=useMemo(()=>({uProgress:{value:0},uPixels:{value:800}}),[])
  const needles=useRef<T.ShaderMaterial>(null)
  const undergrowth=useRef<T.ShaderMaterial>(null)
  useFrame(()=>{
    for(const material of [needles.current,undergrowth.current]){
      if(!material) continue
      material.uniforms.uProgress.value=progress.current
      material.uniforms.uPixels.value=gl.domElement.height
    }
  })
  useEffect(()=>()=>{pine.needles.dispose(); pine.boughs.dispose()},[pine])
  return <>
    <mesh geometry={pine.boughs} frustumCulled={false}>
      <shaderMaterial ref={undergrowth} vertexShader={underVertex} fragmentShader={underFrag} uniforms={uniforms} side={T.DoubleSide}/>
    </mesh>
    <points geometry={pine.needles} frustumCulled={false}>
      <shaderMaterial ref={needles} vertexShader={vertex} fragmentShader={frag} uniforms={uniforms}/>
    </points>
  </>
}
