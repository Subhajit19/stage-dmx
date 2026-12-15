import { useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { WASH_ORIGINS, WASH_TARGETS, FOCUS_ORIGINS, FOCUS_TARGETS } from './rig.js'

const DOWN = new THREE.Vector3(0, -1, 0)

function mixedColor(fixture) {
  return new THREE.Color(fixture.color)
    .lerp(new THREE.Color('#fff5e9'), (fixture.white || 0) / 180)
    .lerp(new THREE.Color('#ffaf47'), (fixture.amber || 0) / 180)
}

function Beam({ origin, direction, angle, length, color, power, haze }) {
  const rotation = useMemo(() => new THREE.Quaternion().setFromUnitVectors(DOWN, direction), [direction])
  const center = useMemo(() => new THREE.Vector3(...origin).addScaledVector(direction, length / 2), [origin, direction, length])
  if (power <= 0.002 || haze <= 0) return null
  const radius = Math.tan(angle) * length
  return (
    <group position={center} quaternion={rotation}>
      {[1, 0.72, 0.42].map((scale, i) => (
        <mesh key={i} renderOrder={2 + i}>
          <coneGeometry args={[radius * scale, length, 32, 1, true]} />
          <meshBasicMaterial color={color} transparent opacity={Math.min(0.3, (0.035 + i * 0.03) * power * haze)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Wash({ fixture, index, haze, master, bassPulse }) {
  const origin = WASH_ORIGINS[index]
  const direction = useMemo(() => new THREE.Vector3(...WASH_TARGETS[index]).sub(new THREE.Vector3(...origin)).normalize(), [index])
  const color = useMemo(() => mixedColor(fixture), [fixture])
  const power = fixture.intensity / 100 * master * bassPulse
  const target = useMemo(() => new THREE.Object3D(), [])
  target.position.set(...WASH_TARGETS[index])
  return (
    <group>
      <group position={origin} rotation={[-0.28, 0, 0]}>
        <mesh><cylinderGeometry args={[0.24, 0.31, 0.38, 12]} /><meshStandardMaterial color="#181d24" metalness={0.8} roughness={0.3} /></mesh>
        <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.21, 32]} /><meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.35 + power * 0.65} />
        </mesh>
      </group>
      <primitive object={target} />
      {power > 0 && <spotLight position={origin} target={target} angle={0.37} penumbra={0.82} distance={8} color={color} intensity={power * 27} decay={2} />}
      <Beam origin={origin} direction={direction} angle={0.19} length={5.0} color={color} power={power * 0.72} haze={haze} />
    </group>
  )
}

function Focus({ fixture, index, haze, master }) {
  const origin = FOCUS_ORIGINS[index]
  const direction = useMemo(() => new THREE.Vector3(...FOCUS_TARGETS[index]).sub(new THREE.Vector3(...origin)).normalize(), [index])
  const rotation = useMemo(() => new THREE.Quaternion().setFromUnitVectors(DOWN, direction), [direction])
  const color = useMemo(() => new THREE.Color(fixture.color), [fixture.color])
  const power = fixture.intensity / 100 * master
  const angle = 0.105
  const target = useMemo(() => new THREE.Object3D(), [])
  target.position.set(...FOCUS_TARGETS[index])
  return (
    <group>
      <mesh position={[origin[0], 5.48, origin[2]]}><boxGeometry args={[0.48, 0.2, 0.34]} /><meshStandardMaterial color="#202630" metalness={0.8} roughness={0.3} /></mesh>
      <group position={origin} quaternion={rotation}>
        <mesh position={[0, -0.16, 0]}><cylinderGeometry args={[0.23, 0.3, 0.46, 12]} /><meshStandardMaterial color="#242b35" metalness={0.7} roughness={0.28} /></mesh>
        <mesh position={[0, -0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.19, 24]} /><meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.25 + power * 0.75} /></mesh>
      </group>
      <primitive object={target} />
      {power > 0 && <spotLight position={origin} target={target} color={color} intensity={power * 60} angle={angle} penumbra={0.4} distance={12} decay={2} />}
      <Beam origin={origin} direction={direction} angle={angle} length={6.2} color={color} power={power * 0.4} haze={haze} />
    </group>
  )
}

function Projection() {
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024; c.height = 512
    const g = c.getContext('2d')
    g.fillStyle = '#130e17'; g.fillRect(0, 0, 1024, 512)
    const grad = g.createRadialGradient(500, 230, 35, 500, 230, 560)
    grad.addColorStop(0, '#573329'); grad.addColorStop(0.45, '#271923'); grad.addColorStop(1, '#100e17')
    g.fillStyle = grad; g.fillRect(0, 0, 1024, 512)
    g.save(); g.translate(510, 245)
    for (let i = 0; i < 14; i++) {
      g.beginPath(); g.ellipse(0, 0, 105 + i * 24, 45 + i * 15, -0.27, -2.8, 2.2)
      g.strokeStyle = `rgba(205,126,86,${0.17 - i * 0.009})`; g.lineWidth = 1.2; g.stroke()
    }
    g.restore()
    g.fillStyle = '#e7bd95'; g.textAlign = 'center'
    g.font = 'italic 30px Georgia'; g.letterSpacing = '2px'; g.fillText('jalshaghor presents:', 512, 153)
    g.fillStyle = '#f2dcc5'; g.font = 'bold 148px Georgia'; g.letterSpacing = '7px'; g.fillText('BPC', 512, 307)
    g.fillStyle = '#b98666'; g.font = 'italic 24px Georgia'; g.letterSpacing = '2px'; g.fillText('where the old soul meets a new sound', 512, 364)
    g.fillStyle = '#8b6558'; g.fillRect(352, 397, 320, 1)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  return (
    <group position={[0, 2.73, -4.82]}>
      <mesh position={[0, 0, -0.08]}><boxGeometry args={[11.5, 5.75, 0.12]} /><meshStandardMaterial color="#1c2029" metalness={0.4} roughness={0.6} /></mesh>
      <mesh><planeGeometry args={[11.18, 5.43]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>
      <mesh position={[0, -2.84, 0.06]}><boxGeometry args={[11.65, 0.07, 0.2]} /><meshStandardMaterial color="#343640" metalness={0.7} roughness={0.3} /></mesh>
    </group>
  )
}

function Truss() {
  return <group>
    {[-0.9, -1.55].map(z => <group key={z}>
      {[-0.18, 0.18].map(y => <mesh key={y} position={[0, 5.65 + y, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 11.5, 8]} /><meshStandardMaterial color="#4f5863" metalness={0.9} roughness={0.28} /></mesh>)}
      {[-5.7, -4.5, -3.3, -2.1, -0.9, 0.3, 1.5, 2.7, 3.9, 5.1, 5.7].map(x => <mesh key={x} position={[x, 5.65, z]}><boxGeometry args={[0.035, 0.47, 0.035]} /><meshStandardMaterial color="#4f5863" metalness={0.9} /></mesh>)}
    </group>)}
    {[-5.6, 5.6].map(x => <mesh key={x} position={[x, 2.95, -1.2]}><cylinderGeometry args={[0.06, 0.06, 5.9, 8]} /><meshStandardMaterial color="#303842" metalness={0.8} /></mesh>)}
  </group>
}

function Person({ x, z, pose = 'stand', instrument }) {
  const seated = pose === 'sit'
  const y = seated ? 0.55 : 0.08
  return <group position={[x, y, z]}>
    <mesh position={[0, seated ? 1.0 : 1.7, 0]}><sphereGeometry args={[0.19, 12, 10]} /><meshStandardMaterial color="#111319" roughness={0.8} /></mesh>
    <mesh position={[0, seated ? 0.56 : 1.05, 0]}><cylinderGeometry args={[0.25, 0.33, seated ? 0.78 : 1.04, 9]} /><meshStandardMaterial color="#161a22" roughness={0.8} /></mesh>
    {[-1, 1].map(s => <group key={s}>
      <mesh position={[s * 0.19, seated ? 0.1 : 0.34, 0]} rotation={[0,0,s * 0.07]}><cylinderGeometry args={[0.075, 0.09, seated ? 0.55 : 0.88, 8]} /><meshStandardMaterial color="#111319" /></mesh>
      <mesh position={[s * 0.33, seated ? 0.52 : 1.12, 0.04]} rotation={[0,0,s * (instrument ? 0.88 : 0.18)]}><cylinderGeometry args={[0.07, 0.08, 0.7, 8]} /><meshStandardMaterial color="#191b20" /></mesh>
    </group>)}
    {instrument === 'guitar' && <group position={[0.05, 0.82, 0.32]} rotation={[0, 0, -0.35]}>
      <mesh><sphereGeometry args={[0.38, 12, 12]} /><meshStandardMaterial color="#32272b" metalness={0.3} /></mesh>
      <mesh position={[0.32, 0.46, 0]} rotation={[0,0,-0.6]}><boxGeometry args={[0.12, 1.03, 0.09]} /><meshStandardMaterial color="#393038" /></mesh>
    </group>}
    {instrument === 'bass' && <group position={[0, 0.94, 0.32]} rotation={[0,0,-0.45]}>
      <mesh><sphereGeometry args={[0.29, 12, 12]} /><meshStandardMaterial color="#242d37" metalness={0.45} /></mesh>
      <mesh position={[0.4, 0.48, 0]} rotation={[0,0,-0.65]}><boxGeometry args={[0.11, 1.25, 0.08]} /><meshStandardMaterial color="#333c46" /></mesh>
    </group>}
  </group>
}

function Band() {
  return <group>
    <mesh position={[-3.8, 0.18, -1.25]}><cylinderGeometry args={[1.22, 1.22, 0.36, 32]} /><meshStandardMaterial color="#20242b" /></mesh>
    <Person x={-3.8} z={-1.4} pose="sit" />
    <mesh position={[-3.8, 0.78, -0.75]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.48, 0.48, 0.42, 20]} /><meshStandardMaterial color="#452f31" metalness={0.3} /></mesh>
    {[-4.65, -2.95].map(x => <mesh key={x} position={[x, 1.28, -1.12]}><cylinderGeometry args={[0.44, 0.44, 0.035, 24]} /><meshStandardMaterial color="#ae9168" metalness={0.7} roughness={0.35} /></mesh>)}
    <mesh position={[3.85, 0.15, -1.3]}><cylinderGeometry args={[0.92, 0.92, 0.3, 32]} /><meshStandardMaterial color="#22242a" /></mesh>
    <Person x={3.85} z={-1.55} pose="sit" />
    {[3.54, 4.16].map((x,i) => <mesh key={x} position={[x, 0.65, -0.85]}><cylinderGeometry args={[0.24 + i * 0.04, 0.19 + i * 0.04, 0.52, 20]} /><meshStandardMaterial color="#7f5140" roughness={0.6} /></mesh>)}
    <Person x={-4.45} z={1.4} instrument="guitar" />
    <Person x={-1.35} z={1.55} />
    <Person x={1.8} z={1.45} instrument="bass" />
    <mesh position={[-1.35, 1.13, 1.94]}><cylinderGeometry args={[0.025, 0.025, 2.2, 8]} /><meshStandardMaterial color="#777b7d" metalness={0.9} /></mesh>
    <mesh position={[-1.35, 2.26, 1.9]}><sphereGeometry args={[0.11, 12, 8]} /><meshStandardMaterial color="#858c8f" metalness={0.8} /></mesh>
  </group>
}

function Room() {
  return <group>
    <color attach="background" args={['#080a0f']} />
    <fog attach="fog" args={['#080a0f', 15, 29]} />
    <ambientLight intensity={0.18} />
    <hemisphereLight args={['#68718a', '#08090e', 0.43]} />
    <mesh position={[0, -0.15, -0.7]} receiveShadow><boxGeometry args={[12.5, 0.3, 9.9]} /><meshStandardMaterial color="#171b22" roughness={0.82} metalness={0.12} /></mesh>
    <mesh position={[0, -0.3, 4.13]}><boxGeometry args={[12.8, 0.26, 0.13]} /><meshStandardMaterial color="#9f6d46" metalness={0.35} roughness={0.5} /></mesh>
    {[-5.95, 5.95].map(x => <mesh key={x} position={[x, 2.6, -0.75]}><boxGeometry args={[0.1, 5.2, 10.1]} /><meshStandardMaterial color="#0d1016" /></mesh>)}
    <mesh position={[0, 5.7, -0.75]}><boxGeometry args={[12.2, 0.12, 10]} /><meshStandardMaterial color="#0c0e14" /></mesh>
    {[-4.1, -2.6, -1.1, 0.4, 1.9, 3.4].map(z => <mesh key={z} position={[0, 0.008, z]}><boxGeometry args={[12, 0.006, 0.012]} /><meshBasicMaterial color="#30343c" transparent opacity={0.3} /></mesh>)}
    <Projection />
    <Truss />
    <Band />
  </group>
}

export default function Stage({ fixtures, haze, master, blackout, bassPulse }) {
  const effectiveMaster = blackout ? 0 : master / 100
  return <Canvas camera={{ position: [0, 4.45, 13.8], fov: 45, near: 0.1, far: 60 }} dpr={[1, 1.8]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Room />
    {fixtures.slice(0, 4).map((f, i) => <Wash key={f.id} fixture={f} index={i} haze={haze / 100} master={effectiveMaster} bassPulse={bassPulse} />)}
    {fixtures.slice(4).map((f, i) => <Focus key={f.id} fixture={f} index={i} haze={haze / 100} master={effectiveMaster} />)}
    <EffectComposer multisampling={0}><Bloom mipmapBlur intensity={0.45 + haze / 100 * 0.7} luminanceThreshold={0.33} luminanceSmoothing={0.55} /><Vignette eskil={false} offset={0.25} darkness={0.42} /></EffectComposer>
    <OrbitControls enablePan={false} minDistance={9} maxDistance={22} minPolarAngle={0.65} maxPolarAngle={1.55} minAzimuthAngle={-0.85} maxAzimuthAngle={0.85} target={[0, 2.2, -0.7]} />
  </Canvas>
}
