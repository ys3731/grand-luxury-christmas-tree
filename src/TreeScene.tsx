import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { Bloom, EffectComposer, FXAA, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as T from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import Evergreen from './scene/Evergreen'
import Ornaments from './scene/Ornaments'
import type { Progress } from './scene/Ornaments'

type View = { current:{x:number,y:number} }
type Props = {
  mode:'FORMED'|'CHAOS'
  view:View
  photos:string[]
  onReady:()=>void
  onError?:(message:string)=>void
}

function BallroomLight() {
  const {gl,scene}=useThree()
  useEffect(()=>{
    let active=true
    const pmrem=new T.PMREMGenerator(gl)
    const room=new RoomEnvironment()
    const neutral=pmrem.fromScene(room,0.04)
    room.dispose()
    scene.environment=neutral.texture
    scene.environmentIntensity=.39
    let lobby:T.WebGLRenderTarget | undefined
    new RGBELoader().load(import.meta.env.BASE_URL+'assets/lobby.hdr',hdr=>{
      if(!active) {hdr.dispose();return}
      lobby=pmrem.fromEquirectangular(hdr)
      scene.environment=lobby.texture
      scene.environmentRotation.set(0,.64,0)
      hdr.dispose()
    },undefined,()=>{ /* The locally generated studio light remains available. */ })
    return ()=>{
      active=false
      if(scene.environment===lobby?.texture || scene.environment===neutral.texture) scene.environment=null
      neutral.dispose();lobby?.dispose();pmrem.dispose()
    }
  },[gl,scene])
  return <>
    <hemisphereLight args={['#fff1cd','#67857a',.66]}/>
    <directionalLight position={[4,8,6]} color="#fff0cd" intensity={1.55}/>
    <directionalLight position={[-5,3,-1]} color="#94e2cf" intensity={.79}/>
    <directionalLight position={[0,3,-5]} color="#ffe1a3" intensity={1.12}/>
  </>
}

function starGeometry() {
  const points:number[]=[], colors:number[]=[]
  const rim:T.Vector3[]=[]
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5, r=i%2?.245:.545
    rim.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,0))
  }
  const front=new T.Vector3(0,0,.177),back=new T.Vector3(0,0,-.16)
  const facets=['#ffdc82','#be8030','#fff0ad','#c58231','#ffe69e','#ce913e','#ffdd84','#b47730','#fff0a8','#cf923a']
  const color=new T.Color()
  for(let i=0;i<10;i++){
    color.set(facets[i])
    for(const p of [front,rim[i],rim[(i+1)%10],back,rim[(i+1)%10],rim[i]]){
      points.push(p.x,p.y,p.z)
      colors.push(color.r,color.g,color.b)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}

function Crown({progress}:{progress:Progress}){
  const ref=useRef<T.Group>(null)
  const geometry=useMemo(starGeometry,[])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  useFrame(({clock})=>{
    if(!ref.current) return
    const p=progress.current
    ref.current.position.set(p*.87,3.96+p*.65,1.08*p)
    ref.current.rotation.set(-.02,p*.47+.12*Math.sin(clock.elapsedTime*.33),p*-.19)
  })
  return <group ref={ref} position={[0,3.96,0]}>
    <mesh geometry={geometry}><meshStandardMaterial vertexColors metalness={.64} roughness={.24} emissive="#ffc45c" emissiveIntensity={.36}/></mesh>
    <mesh position={[0,0,-.069]}><torusGeometry args={[.574,.012,7,78]}/><meshStandardMaterial color="#eac371" metalness={.65} roughness={.22} emissive="#e4a147" emissiveIntensity={.28}/></mesh>
    <mesh position={[0,-.53,0]}><cylinderGeometry args={[.023,.062,.27,10]}/><meshStandardMaterial color="#ebbb64" metalness={.75} roughness={.26}/></mesh>
  </group>
}

function Dais() {
  const shade=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=128;canvas.height=128
    const ctx=canvas.getContext('2d')!
    const grad=ctx.createRadialGradient(64,64,1,64,64,64)
    grad.addColorStop(0,'rgba(0,0,0,0.86)')
    grad.addColorStop(.62,'rgba(0,0,0,0.72)')
    grad.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
    return new T.CanvasTexture(canvas)
  },[])
  useEffect(()=>()=>shade.dispose(),[shade])
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-3.918,.14]}>
      <planeGeometry args={[9.6,8.6]}/><meshBasicMaterial map={shade} transparent opacity={.72} depthWrite={false}/>
    </mesh>
    <mesh position={[0,-3.85,0]}><cylinderGeometry args={[3.23,3.31,.10,96]}/><meshBasicMaterial color="#172f29"/></mesh>
    <mesh position={[0,-3.79,0]}><cylinderGeometry args={[3.29,3.28,.027,96]}/><meshBasicMaterial color="#95713c"/></mesh>
    <mesh position={[0,-3.725,0]}><cylinderGeometry args={[3.19,3.24,.115,96]}/><meshBasicMaterial color="#193b30"/></mesh>
    <mesh position={[0,-3.663,0]}><cylinderGeometry args={[3.19,3.19,.013,96]}/>
      <shaderMaterial vertexShader={`varying vec3 vLocal;void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec3 vLocal;void main(){
          float r=length(vLocal.xz)/3.2;
          float sheen=exp(-.66*pow(vLocal.x+.5*vLocal.z-1.5,2.));
          vec3 green=mix(vec3(.004,.015,.011),vec3(.023,.071,.046),.33*r+.49*sheen);
          gl_FragColor=vec4(green,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}/>
    </mesh>
    {[3.17,3.08,2.94].map((r,i)=><mesh key={r} rotation={[-Math.PI/2,0,0]} position={[0,-3.6505,0]}><torusGeometry args={[r,i===0?.013:.006,6,110]}/><meshBasicMaterial color={i===0?'#c7ab71':'#8e794e'}/></mesh>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-3.64,0]}>
      <planeGeometry args={[6.38,6.38]}/><meshBasicMaterial map={shade} transparent opacity={.77} depthWrite={false}/>
    </mesh>
    <mesh position={[0,-3.37,0]}><cylinderGeometry args={[.16,.23,.55,12]}/><meshStandardMaterial color="#4f3827" roughness={.88}/></mesh>
  </group>
}

function CameraRig({view,progress,mode,onReady,onError}:Pick<Props,'view'|'mode'|'onReady'|'onError'> & {progress:Progress}) {
  const {camera,size,gl}=useThree()
  const angles=useRef({x:0,y:0})
  const drag=useRef({id:-1,x:0,y:0,azimuth:0,elevation:0})
  const ready=useRef(false)
  const reduced=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches,[])
  useLayoutEffect(()=>{
    const cam=camera as T.PerspectiveCamera
    const verticalSpan=Math.max(10.26,7.35/(size.width/Math.max(1,size.height)))
    cam.fov=T.MathUtils.radToDeg(2*Math.atan(verticalSpan/(2*Math.hypot(20,4))))
    cam.updateProjectionMatrix();cam.lookAt(0,.10,0)
  },[camera,size.width,size.height])
  useEffect(()=>{
    const canvas=gl.domElement
    const d=drag.current
    function down(e:PointerEvent){
      if(e.button!==0 || d.id!==-1) return
      d.id=e.pointerId;d.x=e.clientX;d.y=e.clientY
      canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
    }
    function move(e:PointerEvent){
      if(e.pointerId!==d.id)return
      d.azimuth-=(e.clientX-d.x)*.008
      d.elevation=T.MathUtils.clamp(d.elevation+(e.clientY-d.y)*.0034,-.24,.34)
      d.x=e.clientX;d.y=e.clientY
    }
    function up(e:PointerEvent){
      if(e.pointerId!==d.id)return
      d.id=-1;canvas.style.cursor='grab'
      if(canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    }
    function lost(e:Event){e.preventDefault();onError?.('WebGL context lost')}
    canvas.style.touchAction='none';canvas.style.cursor='grab'
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move)
    canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
    canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('webglcontextlost',lost)
    return ()=>{
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up)
      canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('webglcontextlost',lost)
    }
  },[gl,onError])
  useFrame((_,dt)=>{
    const target=mode==='CHAOS'?1:0
    const p=T.MathUtils.damp(progress.current,target,reduced?14:2.25,Math.min(dt,.1))
    progress.current=Math.abs(p-target)<.0008?target:p
    const a=angles.current
    a.x=T.MathUtils.damp(a.x,drag.current.azimuth+view.current.x*1.10,8,Math.min(dt,.1))
    a.y=T.MathUtils.damp(a.y,drag.current.elevation+view.current.y*.18,8,Math.min(dt,.1))
    const distance=Math.hypot(20,3.9)+progress.current*2.2
    const elevation=Math.atan2(3.9,20)+a.y
    camera.position.set(Math.sin(a.x)*distance*Math.cos(elevation),.10+distance*Math.sin(elevation),Math.cos(a.x)*distance*Math.cos(elevation))
    camera.lookAt(0,.10,0)
    if(!ready.current){ready.current=true;onReady()}
  },-2)
  return null
}

function Scene(props:Props) {
  const progress=useRef(props.mode==='CHAOS'?1:0)
  return <>
    <CameraRig {...props} progress={progress}/>
    <BallroomLight/>
    <Dais/>
    <Evergreen progress={progress}/>
    <Ornaments photos={props.photos} progress={progress}/>
    <Crown progress={progress}/>
    <Sparkles count={94} scale={[12,9,5]} position={[0,.1,-2.9]} size={1.45} speed={.18} opacity={.49} color="#ffe2a1" noise={.8}/>
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom luminanceThreshold={.8} intensity={1.2} luminanceSmoothing={.16} mipmapBlur radius={.53}/>
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC}/>
      <FXAA/>
    </EffectComposer>
  </>
}

export default function TreeScene(props:Props) {
  return <Canvas camera={{position:[0,4,20],near:.15,far:100,fov:27}}
    dpr={[1,1.55]} gl={{alpha:true,antialias:false,powerPreference:'high-performance'}}
    onCreated={({gl})=>{gl.setClearColor(0,0)}}>
    <Scene {...props}/>
  </Canvas>
}
