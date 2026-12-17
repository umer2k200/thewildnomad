'use client'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Box3, Vector3, VSMShadowMap, PMREMGenerator, type Scene, type Camera } from 'three'
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  Component,
  type ReactNode,
  type RefObject,
} from 'react'
import { touringModel, touringPoints, type GarageDetail } from '@/lib/garage'

export type ModelControls = { zoom: (factor: number) => void; rotate: () => void }

class Guard extends Component<{ children: ReactNode; fail: () => void }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.broken ? null : this.props.children
  }
}
function mountEnvironment(scene: Scene, map: ReturnType<PMREMGenerator['fromScene']>) {
  scene.environment = map.texture
  scene.environmentIntensity = 0.62
  return () => {
    scene.environment = null
    map.dispose()
  }
}
function StudioLights() {
  const { gl, scene, invalidate } = useThree()
  useEffect(() => {
    const generator = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const env = generator.fromScene(room, 0.025)
    const release = mountEnvironment(scene, env)
    room.dispose()
    generator.dispose()
    invalidate()
    return release
  }, [gl, scene, invalidate])
  return null
}
function Orbit({ reset, selected, controls: controlsRef, url }: Props) {
  const { camera, gl, invalidate, size } = useThree()
  const previous = useRef(new Vector3(0, 0.78, 0))
  const ratio = size.width / size.height
  const xyz = selected?.xyz
  useEffect(
    () =>
      mountOrbit(camera, gl.domElement, invalidate, previous.current, controlsRef, xyz, ratio, url),
    [camera, gl, invalidate, reset, xyz, controlsRef, ratio, url],
  )
  return null
}

function mountOrbit(
  camera: Camera,
  canvas: HTMLCanvasElement,
  invalidate: () => void,
  previous: Vector3,
  controlsRef: Props['controls'],
  xyz: GarageDetail['xyz'],
  ratio: number,
  url: string,
) {
  const orbit = new OrbitControls(camera, canvas)
  orbit.minDistance = 0.74
  orbit.maxDistance = 9
  orbit.enablePan = false
  orbit.maxPolarAngle = Math.PI * 0.495
  orbit.minPolarAngle = 0.18
  const start = camera.position.clone()
  const origin = previous.clone()
  const target = xyz ? new Vector3(...xyz) : new Vector3(0, 0.78, 0)
  const direction = xyz ? new Vector3(xyz[0] * 0.38, 0.2, 1) : new Vector3(0.56, 0.165, 1)
  const distance = xyz
    ? 2.15
    : url === touringModel
      ? Math.max(4.67, 6.82 / ratio)
      : Math.max(5.8, 6.9 / ratio)
  const end = direction.setLength(distance).add(target)
  const redraw = () => invalidate()
  orbit.addEventListener('change', redraw)
  let raf = 0
  const stop = () => cancelAnimationFrame(raf)
  orbit.addEventListener('start', stop)
  const started = performance.now()
  const instant = matchMedia('(prefers-reduced-motion: reduce)').matches
  function draw(now: number) {
    const t = instant ? 1 : Math.min(1, Math.max(0, (now - started) / 650))
    const k = t * t * (3 - 2 * t)
    orbit.target.lerpVectors(origin, target, k)
    camera.position.lerpVectors(start, end, k)
    orbit.update()
    invalidate()
    if (t < 1) raf = requestAnimationFrame(draw)
  }
  draw(started)
  controlsRef.current = {
    zoom(factor) {
      stop()
      camera.position.sub(orbit.target).multiplyScalar(factor).add(orbit.target)
      orbit.update()
    },
    rotate() {
      stop()
      camera.position
        .sub(orbit.target)
        .applyAxisAngle(camera.up, Math.PI / 6)
        .add(orbit.target)
      orbit.update()
    },
  }
  return () => {
    stop()
    previous.copy(orbit.target)
    controlsRef.current = null
    orbit.removeEventListener('change', redraw)
    orbit.removeEventListener('start', stop)
    orbit.dispose()
  }
}
type Props = {
  controls: RefObject<ModelControls | null>
  url: string
  entries: GarageDetail[]
  choose: (e: GarageDetail) => void
  selected?: GarageDetail
  reset: number
  fail: () => void
  ready: () => void
}
function Machine({ url, entries, choose, selected, ready }: Props) {
  const { scene } = useLoader(GLTFLoader, url)
  const obj = useMemo(() => {
    const model = scene.clone()
    const box = new Box3().setFromObject(model),
      size = box.getSize(new Vector3()),
      center = box.getCenter(new Vector3())
    const scale = 2.5 / Math.max(size.x, size.y, size.z)
    model.scale.multiplyScalar(scale)
    model.position.sub(new Vector3(center.x, box.min.y, center.z).multiplyScalar(scale))
    model.traverse((child) => {
      child.castShadow = true
      child.receiveShadow = true
    })
    return model
  }, [scene])
  useEffect(() => {
    ready()
  }, [ready])
  return (
    <>
      <primitive object={obj} />
      {entries
        .filter((e) => e.xyz && !selected)
        .map((e) => (
          <mesh
            key={e.id}
            position={e.xyz}
            onClick={(ev) => {
              ev.stopPropagation()
              if (ev.delta < 6) choose(e)
            }}
          >
            <sphereGeometry args={[0.02, 20, 12]} />
            <meshBasicMaterial color="#ff7832" toneMapped={false} />
            <mesh>
              <sphereGeometry args={[0.041, 20, 12]} />
              <meshBasicMaterial color="#fff2dc" transparent opacity={0.3} depthWrite={false} />
            </mesh>
          </mesh>
        ))}
    </>
  )
}
export default function BikeModel(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const { fail } = props
  const entries = useMemo(
    () =>
      props.url === touringModel
        ? props.entries.map((e) => ({ ...e, xyz: e.xyz ?? touringPoints[e.id] }))
        : props.entries,
    [props.entries, props.url],
  )
  const selected = entries.find((e) => e.id === props.selected?.id)
  useEffect(() => {
    const el = host.current!
    el.addEventListener('webglcontextlost', fail, true)
    return () => el.removeEventListener('webglcontextlost', fail, true)
  }, [fail])
  return (
    <div className="model" ref={host}>
      <Guard fail={fail}>
        <Canvas
          fallback={<p>Use the photographic view below.</p>}
          dpr={[1, 1.6]}
          camera={{ fov: 24, position: [3.6, 2, 4.55], near: 0.03, far: 30 }}
          shadows={{ type: VSMShadowMap }}
          frameloop="demand"
        >
          <StudioLights />
          <hemisphereLight intensity={1.15} groundColor="#726057" />
          <directionalLight
            castShadow
            position={[2, 7, 3]}
            intensity={2.15}
            shadow-radius={8}
            shadow-blurSamples={6}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-1.8}
            shadow-camera-right={1.8}
            shadow-camera-top={1.8}
            shadow-camera-bottom={-1.8}
            shadow-normalBias={0.003}
            shadow-bias={-0.00015}
          />
          <directionalLight position={[-4, 3, -2]} intensity={2.4} color="#ffc990" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <shadowMaterial opacity={0.49} />
          </mesh>
          <Orbit {...props} selected={selected} />
          <Suspense fallback={null}>
            <Machine {...props} selected={selected} entries={entries} />
          </Suspense>
        </Canvas>
      </Guard>
    </div>
  )
}
