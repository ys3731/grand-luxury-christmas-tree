import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createDecor, morphProgress, randomSequence, updateTransform } from './design'
import type { Placement, V3 } from './design'

export type Progress = {current:number}
type Part = {geometry:T.BufferGeometry, material:T.Material, transform:T.Matrix4, tint?:boolean}
function local(p:V3=[0,0,0],s:V3=[1,1,1],r:V3=[0,0,0]) {
  return new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s))
}

function Cluster({items,parts,progress,response,tumble=1}:{items:Placement[],parts:Part[],progress:Progress,response:number,tumble?:number}){
  const refs=useRef<(T.InstancedMesh | null)[]>([])
  const object=useMemo(()=>new T.Object3D(),[])
  const m=useMemo(()=>new T.Matrix4(),[])
  const previous=useRef(-1)
  useLayoutEffect(()=>{
    previous.current=-1
    const color=new T.Color()
    parts.forEach((part,k)=>{
      const mesh=refs.current[k]
      if(!mesh) return
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if(part.tint) {
        items.forEach((it,i)=>mesh.setColorAt(i,color.set(it.color)))
        if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true
      }
    })
  },[parts,items])
  useFrame(()=>{
    const p=morphProgress(progress.current,response)
    if(previous.current===p) return
    previous.current=p
    items.forEach((it,i)=>{
      updateTransform(object,it,p,tumble)
      parts.forEach((part,k)=>refs.current[k]?.setMatrixAt(i,m.multiplyMatrices(object.matrix,part.transform)))
    })
    refs.current.forEach(mesh=>{if(mesh) mesh.instanceMatrix.needsUpdate=true})
  })
  return <>{parts.map((part,k)=><instancedMesh key={k}
    ref={mesh=>{refs.current[k]=mesh}} args={[part.geometry,part.material,items.length]} frustumCulled={false}/>)}</>
}

const cols=5, rows=5, tile=224
function paintCard(ctx:CanvasRenderingContext2D,index:number,img?:HTMLImageElement) {
  const x=(index%cols)*tile, y=Math.floor(index/cols)*tile
  ctx.save()
  ctx.translate(x,y)
  const paper=ctx.createLinearGradient(0,0,tile,tile)
  paper.addColorStop(0,'#fff9e9');paper.addColorStop(0.73,'#f6e8d2');paper.addColorStop(1,'#dbc8ac')
  ctx.fillStyle=paper;ctx.fillRect(0,0,tile,tile)
  const left=12,top=10,w=200,h=170
  ctx.fillStyle='#b8aa95';ctx.fillRect(left-1,top-1,w+2,h+2)
  if(img) {
    const aspect=(w/h)/1.23
    let sw=img.naturalWidth,sh=img.naturalHeight
    if(sw/sh>aspect) sw=sh*aspect
    else sh=sw/aspect
    ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,left,top,w,h)
  } else {
    // Printed wintry landscape until a selected photo has decoded.
    const rnd=randomSequence(1738+index*49)
    ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip()
    const sky=ctx.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,['#445e65','#795359','#416074','#365c56'][index%4])
    sky.addColorStop(0.95,'#eccb96')
    ctx.fillStyle=sky;ctx.fillRect(left,top,w,h)
    ctx.fillStyle='#f5dbac';ctx.beginPath();ctx.arc(42+rnd()*120,25+rnd()*42,9,0,Math.PI*2);ctx.fill()
    for(let band=0;band<3;band++){
      ctx.beginPath();ctx.moveTo(left-2,top+h)
      for(let i=0;i<12;i++) ctx.lineTo(left-4+i*w/10,80+band*24+rnd()*29)
      ctx.lineTo(w+left+5,h+top+1);ctx.closePath()
      ctx.fillStyle=['#c5c2ac','#84918d','#456258'][band];ctx.fill()
    }
    for(let j=0;j<18;j++){
      const pos=rnd()*210, height=8+rnd()*38
      ctx.fillStyle=j%2?'#32483d':'#283f38'
      ctx.beginPath();ctx.moveTo(pos,top+h-height);ctx.lineTo(pos-height*.23,top+h);ctx.lineTo(pos+height*.23,top+h);ctx.closePath();ctx.fill()
    }
    ctx.restore()
  }
  ctx.fillStyle='rgba(58,44,32,.18)'
  for(let i=0;i<5;i++) ctx.fillRect(tile-40+i*3.1,tile-14,1,3)
  ctx.restore()
}

function makeAtlas(){
  const canvas=document.createElement('canvas')
  canvas.width=tile*cols;canvas.height=tile*rows
  const ctx=canvas.getContext('2d')!
  for(let i=0;i<rows*cols;i++) paintCard(ctx,i)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return {ctx,texture}
}

function Polaroids({items,urls,progress}:{items:Placement[],urls:string[],progress:Progress}) {
  const atlas=useMemo(makeAtlas,[])
  const assets=useMemo(()=>{
    const face=new T.PlaneGeometry(1,1)
    const offsets=new Float32Array(items.length*2)
    items.forEach((_,i)=>{offsets[i*2]=i%cols; offsets[i*2+1]=rows-1-Math.floor(i/cols)})
    face.setAttribute('aTile',new T.InstancedBufferAttribute(offsets,2))
    const print=new T.MeshBasicMaterial({map:atlas.texture, color:'#ffffff',toneMapped:false})
    print.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aTile;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(vMapUv*.998+.001+aTile)/vec2(5.,5.);')
    }
    const paper=new T.MeshBasicMaterial({color:'#ab9671'})
    const wire=new T.MeshStandardMaterial({color:'#d4a762',metalness:.73,roughness:.24})
    const box=new T.BoxGeometry(1,1,1), loop=new T.TorusGeometry(1,.10,4,20), pin=new T.SphereGeometry(1,10,8)
    const parts=[
      {geometry:box,material:paper,transform:local([0,0,-.018],[1,1,.038])},
      {geometry:face,material:print,transform:local([0,0,.0025])},
      {geometry:loop,material:wire,transform:local([0,.568,-.014],[.11,.15,.09])},
      {geometry:pin,material:wire,transform:local([0,.451,.014],[.028,.023,.015])}
    ]
    return {parts,dispose:()=>{[face,box,loop,pin,wire,paper,print].forEach(v=>v.dispose())}}
  },[atlas,items])
  useEffect(()=>{
    let active=true
    for(let i=0;i<items.length;i++) paintCard(atlas.ctx,i)
    atlas.texture.needsUpdate=true
    Array.from(new Set(urls.slice(0,items.length))).forEach(src=>{
      const image=new Image()
      image.crossOrigin='anonymous'
      image.onload=()=>{
        if(!active) return
        for(let i=0;i<items.length;i++) if(urls[i%urls.length]===src) paintCard(atlas.ctx,i,image)
        atlas.texture.needsUpdate=true
      }
      image.src=src
    })
    return ()=>{active=false}
  },[urls,items,atlas])
  useEffect(()=>()=>{assets.dispose();atlas.texture.dispose()},[assets,atlas])
  return <Cluster items={items} progress={progress} parts={assets.parts} response={1.13} tumble={.52}/>
}

export default function Ornaments({progress,photos}:{progress:Progress,photos:string[]}) {
  const decor=useMemo(createDecor,[])
  const assets=useMemo(()=>{
    const sphere=new T.SphereGeometry(1,18,14), smallSphere=new T.IcosahedronGeometry(1,1)
    const pearl=new T.SphereGeometry(1,7,5), cap=new T.CylinderGeometry(0.25,0.30,0.30,10)
    const box=new RoundedBoxGeometry(1,1,1,1,.028)
    const bow=new T.TorusGeometry(1,.145,5,15)
    const foil=new T.MeshStandardMaterial({color:0xffffff,metalness:.79,roughness:.19,envMapIntensity:1.45})
    const lacquer=new T.MeshPhysicalMaterial({color:0xffffff,metalness:.37,roughness:.18,clearcoat:.9,clearcoatRoughness:.18,envMapIntensity:1.20})
    const wrapping=new T.MeshStandardMaterial({color:0xffffff,metalness:.37,roughness:.34,envMapIntensity:1.12})
    const gold=new T.MeshStandardMaterial({color:'#e0af5a',metalness:.76,roughness:.26})
    const beads=new T.MeshStandardMaterial({metalness:.55,roughness:.22,emissive:'#c38a36',emissiveIntensity:.27})
    const bulbs=new T.MeshBasicMaterial({color:new T.Color(3.4,3.15,2.25)})
    const capPart={geometry:cap,material:gold,transform:local([0,1.04,0])}
    const gilded=[{geometry:sphere,material:foil,transform:local(),tint:true},capPart]
    const shiny=[{geometry:sphere,material:lacquer,transform:local(),tint:true},capPart]
    const lights=[{geometry:smallSphere,material:bulbs,transform:local(),tint:true}]
    const chain=[{geometry:pearl,material:beads,transform:local(),tint:true}]
    const gifts=[
      {geometry:box,material:wrapping,transform:local(),tint:true},
      {geometry:box,material:gold,transform:local([0,.001,0],[.13,1.014,1.014])},
      {geometry:box,material:gold,transform:local([0,.001,0],[1.018,1.018,.13])},
      {geometry:bow,material:gold,transform:local([.114,.585,0],[.147,.064,.076],[.25,0,.43])},
      {geometry:bow,material:gold,transform:local([-.114,.585,0],[.147,.064,.076],[-.25,0,-.43])}
    ]
    return {gilded,shiny,lights,chain,gifts,dispose:()=>{[sphere,smallSphere,pearl,cap,box,bow,foil,lacquer,wrapping,gold,beads,bulbs].forEach(v=>v.dispose())}}
  },[])
  useEffect(()=>()=>assets.dispose(),[assets])
  return <>
    <Cluster items={decor.baubles} parts={assets.gilded} progress={progress} response={.87}/>
    <Cluster items={decor.lacquer} parts={assets.shiny} progress={progress} response={.87}/>
    <Cluster items={decor.presents} parts={assets.gifts} progress={progress} response={1.66}/>
    <Cluster items={decor.pearls} parts={assets.chain} progress={progress} response={.79}/>
    <Cluster items={decor.lights} parts={assets.lights} progress={progress} response={.48}/>
    <Polaroids items={decor.photos} urls={photos} progress={progress}/>
    <Glints lights={decor.lights} progress={progress}/>
  </>
}

function Glints({lights,progress}:{lights:Placement[],progress:Progress}) {
  const geometry=useMemo(()=>{
    const pos:number[]=[],chaos:number[]=[],seed:number[]=[]
    lights.filter((it,i)=>i%3===0 || it.scale[0]>.039).forEach(it=>{
      pos.push(...it.target);chaos.push(...it.chaos);seed.push(it.seed)
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('aChaos',new T.Float32BufferAttribute(chaos,3))
    g.setAttribute('aSeed',new T.Float32BufferAttribute(seed,1))
    return g
  },[lights])
  const uniforms=useMemo(()=>({uProgress:{value:0},uPixels:{value:800},uTime:{value:0}}),[])
  const material=useRef<T.ShaderMaterial>(null)
  useFrame(({gl,clock})=>{
    if(!material.current) return
    const live=material.current.uniforms
    live.uProgress.value=morphProgress(progress.current,.48)
    live.uPixels.value=gl.domElement.height
    live.uTime.value=clock.elapsedTime
  })
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <points geometry={geometry} frustumCulled={false}>
    <shaderMaterial ref={material} uniforms={uniforms} transparent depthWrite={false} blending={T.AdditiveBlending}
      vertexShader={`
attribute vec3 aChaos;attribute float aSeed;uniform float uProgress;uniform float uPixels;uniform float uTime;varying float vSeed;varying float vLight;
void main(){
 float a=aSeed*6.2831853;
 vec3 center=mix(position,aChaos,uProgress)+sin(uProgress*3.14159)*vec3(.32*sin(a),.15+.40*aSeed,.32*cos(a));
 vec4 mv=modelViewMatrix*vec4(center,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((.16+.41*pow(aSeed,3.))*(uPixels*.5)*projectionMatrix[1][1]/-mv.z,4.,80.);
 vSeed=aSeed;vLight=.79+.21*sin(a*9.+uTime*(.8+aSeed));
}`}
      fragmentShader={`
varying float vSeed;varying float vLight;
void main(){
 vec2 p=2.*gl_PointCoord-1.;
 float c=cos(.35),s=sin(.35);p=mat2(c,-s,s,c)*p;
 float r=length(p);float halo=exp(-5.8*r)*.51;
 float rays=exp(-50.*min(abs(p.x),abs(p.y)))*pow(max(0.,1.-max(abs(p.x),abs(p.y))),2.8);
 float a=(halo+rays*.62*step(.62,vSeed))*vLight;
 gl_FragColor=vec4(vec3(1.45,.81,.26),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}/>
  </points>
}
