'use client'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Box3, Vector3, PCFSoftShadowMap } from 'three'
import { Suspense, useEffect, useMemo, useRef, Component, type ReactNode } from 'react'
import type { Entry } from '@/lib/model'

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
function Orbit({ reset }: { reset: number }) {
  const { camera, gl, invalidate } = useThree()
  useEffect(() => {
    camera.position.set(2.7, 1.45, 3.7)
    const orbit = new OrbitControls(camera, gl.domElement)
    orbit.target.set(0, 0.68, 0)
    orbit.minDistance = 1
    orbit.maxDistance = 7
    orbit.enablePan = false
    orbit.maxPolarAngle = Math.PI * 0.49
    const redraw = () => invalidate()
    orbit.addEventListener('change', redraw)
    orbit.update()
    invalidate()
    return () => {
      orbit.removeEventListener('change', redraw)
      orbit.dispose()
    }
  }, [camera, gl, invalidate, reset])
  return null
}
type Props = {
  url: string
  entries: Entry[]
  choose: (e: Entry) => void
  selected?: Entry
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
        .filter((e) => e.xyz)
        .map((e) => (
          <mesh
            key={e.id}
            position={e.xyz}
            onClick={(ev) => {
              ev.stopPropagation()
              choose(e)
            }}
          >
            <sphereGeometry args={[0.048, 24, 16]} />
            <meshBasicMaterial color={e.id === selected?.id ? 'white' : '#ed7135'} />
          </mesh>
        ))}
    </>
  )
}
export default function BikeModel(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const { fail } = props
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
          camera={{ fov: 36, position: [2.7, 1.45, 3.7] }}
          shadows={{ type: PCFSoftShadowMap }}
          frameloop="demand"
        >
          <hemisphereLight intensity={1.4} groundColor="#726057" />
          <directionalLight
            castShadow
            position={[3, 6, 4]}
            intensity={3}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-bias={-0.0002}
          />
          <directionalLight position={[-4, 3, -2]} intensity={2.4} color="#ffc990" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[30, 30]} />
            <shadowMaterial opacity={0.65} />
          </mesh>
          <Orbit reset={props.reset} />
          <Suspense fallback={null}>
            <Machine {...props} />
          </Suspense>
        </Canvas>
      </Guard>
    </div>
  )
}
