import { useCallback, useEffect, useRef, useState } from 'react'
import { AudioLines, CircleHelp, Disc3, Lightbulb, Mic2, Pause, Play, RotateCcw, Save, SlidersHorizontal, Sparkles, X, Zap } from 'lucide-react'
import Stage from './Stage.jsx'
import { initialFixtures, look } from './rig.js'

const STORAGE_KEY = 'bpc-stage-light-cues-v2'
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
function readScenes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(stored) && stored.length === 4) return stored.map((slot, i) => slot?.fixtures?.length === 6 && slot.fixtures.every((f, n) => f.id === initialFixtures[n].id) ? slot : { name: `Cue ${String(i + 1).padStart(2, '0')}`, fixtures: null })
  } catch { /* Private browsing or older data: start with empty slots. */ }
  return Array.from({ length: 4 }, (_, i) => ({ name: `Cue ${String(i + 1).padStart(2, '0')}`, fixtures: null }))
}

function Range({ label, value, min = 0, max = 100, unit = '%', onChange, color = '#d29a75', compact = false }) {
  const percentage = ((value - min) / (max - min)) * 100
  return <label className={`range-row ${compact ? 'compact' : ''}`}>
    <span className="range-caption"><span>{label}</span><strong>{Math.round(value)}{unit}</strong></span>
    <input aria-label={label} type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} style={{ '--range-fill': `${percentage}%`, '--range-color': color }} />
  </label>
}

function MiniFader({ fixture, selected, onSelect, onChange }) {
  return <div className={`fader ${selected ? 'selected' : ''}`} onClick={onSelect}>
    <div className="fader-top"><span className="fader-dot" style={{ background: fixture.color, boxShadow: `0 0 12px ${fixture.color}` }} /><span>{fixture.id}</span></div>
    <div className="fader-track-wrap">
      <input type="range" className="vertical-slider" aria-label={`${fixture.name} intensity`} min="0" max="100" value={fixture.intensity} onClick={e => e.stopPropagation()} onChange={e => onChange(Number(e.target.value))} style={{ '--range-color': fixture.color, '--range-fill': `${fixture.intensity}%` }} />
      <div className="fader-ticks" aria-hidden="true">{[0,1,2,3,4,5,6,7,8,9].map(n => <i key={n} />)}</div>
    </div>
    <span className="fader-value">{fixture.intensity}</span>
    <span className="fader-label">{fixture.type === 'focus' ? 'FOCUS' : 'WASH'}</span>
  </div>
}

function App() {
  const [fixtures, setFixtures] = useState(initialFixtures)
  const [selectedId, setSelectedId] = useState('W1')
  const [scenes, setScenes] = useState(readScenes)
  const [activeCue, setActiveCue] = useState(null)
  const [master, setMaster] = useState(100)
  const [haze, setHaze] = useState(64)
  const [blackout, setBlackout] = useState(false)
  const [fade, setFade] = useState(2.5)
  const [hold, setHold] = useState(4)
  const [chase, setChase] = useState(false)
  const [soundActive, setSoundActive] = useState(false)
  const [bassPulse, setBassPulse] = useState(1)
  const [micError, setMicError] = useState('')
  const [toast, setToast] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const fixturesRef = useRef(fixtures)
  const scenesRef = useRef(scenes)
  const fadeRef = useRef(fade)
  const holdRef = useRef(hold)
  const transitionRef = useRef(null)
  const microphoneRef = useRef(null)
  const cueIndexRef = useRef(-1)
  const selected = fixtures.find(f => f.id === selectedId) || fixtures[0]

  useEffect(() => { fixturesRef.current = fixtures }, [fixtures])
  useEffect(() => { scenesRef.current = scenes; try { localStorage.setItem(STORAGE_KEY, JSON.stringify(scenes)) } catch { /* Storage can be blocked. */ } }, [scenes])
  useEffect(() => { fadeRef.current = fade }, [fade])
  useEffect(() => { holdRef.current = hold }, [hold])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t) }, [toast])

  const stopTransition = useCallback(() => {
    if (transitionRef.current) cancelAnimationFrame(transitionRef.current)
    transitionRef.current = null
  }, [])

  const updateFixture = useCallback((id, patch) => {
    setChase(false)
    stopTransition()
    setFixtures(current => current.map(f => f.id === id ? { ...f, ...patch } : f))
    setActiveCue(null)
  }, [stopTransition])

  const transitionTo = useCallback((target, index) => {
    stopTransition()
    const source = fixturesRef.current
    const started = performance.now()
    const duration = fadeRef.current * 1000
    const frame = now => {
      const t = duration === 0 ? 1 : clamp((now - started) / duration, 0, 1)
      const eased = t * t * (3 - 2 * t)
      const next = target.map((fixture, i) => {
        const from = source[i]
        const a = new THREEColor(from.color), b = new THREEColor(fixture.color)
        return { ...fixture, intensity: from.intensity + (fixture.intensity - from.intensity) * eased, white: (from.white || 0) + ((fixture.white || 0) - (from.white || 0)) * eased, amber: (from.amber || 0) + ((fixture.amber || 0) - (from.amber || 0)) * eased, color: a.lerp(b, eased).hex() }
      })
      fixturesRef.current = next
      setFixtures(next)
      if (t < 1) transitionRef.current = requestAnimationFrame(frame)
      else { transitionRef.current = null; setActiveCue(index) }
    }
    transitionRef.current = requestAnimationFrame(frame)
  }, [stopTransition])

  function saveCue(index) {
    setScenes(current => current.map((s, i) => i === index ? { ...s, name: s.fixtures ? s.name : `Cue ${String(index + 1).padStart(2, '0')}`, fixtures: fixturesRef.current.map(f => ({ ...f })) } : s))
    setActiveCue(index); setToast(`Cue ${String(index + 1).padStart(2, '0')} saved locally`)
  }

  function recallCue(index) {
    if (!scenesRef.current[index].fixtures) return
    setBlackout(false)
    transitionTo(scenesRef.current[index].fixtures, index)
    cueIndexRef.current = index
  }

  useEffect(() => {
    if (!chase) return
    let timeout
    let cancelled = false
    const cycle = () => {
      if (cancelled) return
      const available = scenesRef.current.map((s, i) => s.fixtures ? i : -1).filter(i => i >= 0)
      if (!available.length) { setChase(false); return }
      const position = available.indexOf(cueIndexRef.current)
      const next = available[(position + 1) % available.length]
      cueIndexRef.current = next
      setBlackout(false)
      transitionTo(scenesRef.current[next].fixtures, next)
      timeout = setTimeout(cycle, (fadeRef.current + holdRef.current) * 1000)
    }
    cycle()
    return () => { cancelled = true; clearTimeout(timeout); stopTransition() }
  }, [chase, transitionTo, stopTransition])

  useEffect(() => {
    if (!soundActive) { setBassPulse(1); return }
    let cancelled = false
    let raf
    const start = async () => {
      let stream
      let context
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        context = new (window.AudioContext || window.webkitAudioContext)()
        await context.resume()
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); context.close(); return }
        const analyser = context.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.72
        context.createMediaStreamSource(stream).connect(analyser)
        microphoneRef.current = { stream, context }
        const samples = new Uint8Array(analyser.frequencyBinCount)
        let last = 0
        const tick = now => {
          if (now - last > 50) {
            analyser.getByteFrequencyData(samples)
            const lo = Math.max(1, Math.floor(40 * analyser.fftSize / context.sampleRate))
            const hi = Math.min(samples.length - 1, Math.ceil(160 * analyser.fftSize / context.sampleRate))
            let total = 0
            for (let i = lo; i <= hi; i++) total += samples[i]
            const level = total / (hi - lo + 1) / 255
            setBassPulse(0.35 + Math.min(1.25, level * 3.4))
            last = now
          }
          raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      } catch (error) {
        stream?.getTracks().forEach(t => t.stop())
        context?.close()
        if (cancelled) return
        setSoundActive(false)
        setMicError(error.name === 'NotAllowedError' ? 'Microphone access was denied. Allow it in your browser to use Sound Active.' : 'Microphone unavailable. Use localhost or HTTPS and check your input device.')
      }
    }
    start()
    return () => { cancelled = true; cancelAnimationFrame(raf); if (microphoneRef.current) { microphoneRef.current.stream.getTracks().forEach(t => t.stop()); microphoneRef.current.context.close(); microphoneRef.current = null } }
  }, [soundActive])

  function reset() {
    setChase(false); stopTransition(); setFixtures(initialFixtures.map(f => ({ ...f }))); setBlackout(false); setMaster(100); setHaze(64); setActiveCue(null); setToast('Stage restored to the opening look')
  }

  function applyLook(name) {
    setChase(false); stopTransition(); setFixtures(look(name)); setActiveCue(null); setBlackout(false); setToast(`${name} look loaded`)
  }

  return <div className="app-shell min-h-screen text-[#e9e8e7]">
    <header className="topbar">
      <div className="brand"><span className="brand-mark"><AudioLines size={21} strokeWidth={1.8} /></span><div><div className="brand-title">BPC<span className="brand-slash"> / </span>STAGE LAB</div><div className="brand-subtitle">LIGHTING EMULATOR <span className="brand-version">V 1.0</span></div></div></div>
      <div className="header-center"><span className="status-indicator" /> PREVIEW ONLY <span className="header-divider" /> LIVE OAK STAGE <span className="header-divider" /> 4 WASH + 2 FOCUS</div>
      <div className="header-actions"><button className="icon-button" title="How to use" aria-label="How to use" onClick={() => setShowHelp(true)}><CircleHelp size={18} /></button><span className="header-divider" /><button className="text-button" onClick={reset}><RotateCcw size={15} /> Reset stage</button></div>
    </header>

    <main className="main-content">
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> THE CREATIVE WORKSPACE</div><h1>Shape the <em>moment.</em></h1><p>Four floor washes. Two warm front focuses. Build a look around the band.</p></div><div className="heading-meta"><span>PROJECT</span><strong>Baul Prog Collective</strong><small>Live Oak · Audience perspective</small></div></div>

      <div className="workspace-grid">
        <section className="stage-panel" aria-label="3D stage preview">
          <div className="panel-toolbar"><div className="panel-title"><span className="panel-symbol"><Disc3 size={16} /></span><span>STAGE PREVIEW</span><span className="panel-separator" /> <span className="panel-muted">CAM 01</span></div><div className="toolbar-right"><span className="live-dot" /> REALTIME RENDER <span className="panel-separator" /> <span className="view-button">ORBIT ENABLED</span></div></div>
          <div className="stage-canvas"><Stage fixtures={fixtures} haze={haze} master={master} blackout={blackout} bassPulse={bassPulse} /><div className="canvas-top-left"><span className="canvas-bracket">⌜</span><span>3D STAGE ENVIRONMENT<br/><b>DRAG TO ORBIT · SCROLL TO ZOOM</b></span></div><div className="canvas-top-right">BPC / 001</div><div className="canvas-bottom-left"><span className="crosshair">✳</span> AUDIENCE VIEW <span className="canvas-divider">/</span> 16:9 PROJECTION</div><div className="canvas-bottom-right"><span>●</span> {blackout ? 'BLACKOUT' : chase ? 'CHASE PREVIEW' : 'PREVIEW ACTIVE'}</div></div>
          <div className="stage-footer"><div><span className="tiny-led" /> <strong>STAGE PREVIEW</strong><span>{blackout ? 'Blackout' : 'Active'}</span></div><div><span className="foot-stat">FLOOR WASH <b>04</b></span><span className="foot-stat">FRONT FOCUS <b>02</b></span><span className="foot-stat">HAZE <b>{haze}%</b></span></div></div>
        </section>

        <aside className="inspector"><div className="panel-toolbar"><div className="panel-title"><SlidersHorizontal size={16} className="accent-icon" /> FIXTURE INSPECTOR</div><span className="inspector-count">{String(fixtures.findIndex(f => f.id === selectedId) + 1).padStart(2, '0')} / 06</span></div>
          <div className="inspector-body"><div className="inspector-heading"><div className="eyebrow">SELECTED FIXTURE</div><h2>{selected.name}</h2><div className="fixture-meta"><span className="fixture-badge">{selected.id}</span><span>•</span><span>{selected.zone}</span><span>•</span><span>{selected.type === 'focus' ? 'FIXED FOCUS' : 'RGBWA WASH'}</span></div></div>
            <div className="fixture-select"><div className="select-icon"><Lightbulb size={19} /></div><div><strong>{selected.id} <span>{selected.type === 'focus' ? 'FRONT FOCUS' : 'FLOOR WASH'}</span></strong><small>{selected.type === 'focus' ? `Preview aim: ${selected.target.toLowerCase()}` : 'Floor mounted · angled inward'}</small></div><span className="select-led" style={{ background: selected.color, boxShadow: `0 0 12px ${selected.color}` }} /></div>
            <div className="section-heading"><span>LIGHT ENGINE</span><span>{selected.type === 'focus' ? '01' : '01 — 04'}</span></div>
            <Range label="Intensity" value={selected.intensity} onChange={v => updateFixture(selected.id, { intensity: v })} color={selected.color} />
            {selected.type === 'wash' && <><div className="color-control"><div className="range-caption"><span>RGB color mix</span><strong>{selected.color.toUpperCase()}</strong></div><div className="color-input-row"><input type="color" aria-label="RGB color mix" value={selected.color} onChange={e => updateFixture(selected.id, { color: e.target.value })} /><div className="color-swatches">{['#225bd6','#7663b8','#ae3b7d','#c45e25','#f4d8ad','#ffffff'].map(c => <button key={c} aria-label={`Set color ${c}`} title={c} style={{ background: c }} onClick={() => updateFixture(selected.id, { color: c })} />)}</div></div></div><Range label="White emitter" value={selected.white} onChange={v => updateFixture(selected.id, { white: v })} color="#e8e7df" /><Range label="Amber emitter" value={selected.amber} onChange={v => updateFixture(selected.id, { amber: v })} color="#e6a347" /><div className="par-info"><Sparkles size={16} /><span>RGB, white and amber are separate preview controls. UV and strobe are excluded from this baseline.</span></div></>}
            {selected.type === 'focus' && <div className="par-info"><Lightbulb size={16} /><span>Fixed warm front focus on the {selected.target.toLowerCase()} area. Intensity is the only control until the lamp model and DMX mode are confirmed.</span></div>}
          </div>
        </aside>
      </div>

      <section className="console"><div className="console-heading"><div><div className="eyebrow">YOUR CONTROL SURFACE</div><h2>Lighting console <span>/</span> <small>PREVIEW CONTROL DECK</small></h2></div><div className="console-status"><span className="status-indicator" /> LOCAL PREVIEW · NO DMX OUTPUT</div></div>
        <div className="console-grid">
          <div className="console-card fader-card"><div className="card-heading"><div><SlidersHorizontal size={16} /><span>FIXTURE LEVELS</span></div><span>01 — 06</span></div><div className="faders">{fixtures.map(f => <MiniFader key={f.id} fixture={f} selected={selectedId === f.id} onSelect={() => setSelectedId(f.id)} onChange={v => updateFixture(f.id, { intensity: v })} />)}</div><div className="fader-legend"><span><i className="legend-dot wash" /> FLOOR WASH</span><span><i className="legend-dot focus" /> FIXED FOCUS</span><span>SELECT A FIXTURE TO EDIT</span></div></div>
          <div className="console-card atmosphere-card"><div className="card-heading"><div><Sparkles size={16} /><span>ATMOSPHERE</span></div><span>MASTER</span></div><Range label="Master dimmer" value={master} onChange={setMaster} /><Range label="Atmospheric haze" value={haze} onChange={setHaze} color="#a7a6ef" /><div className="atmosphere-note"><span className="haze-icon">✳</span><span>Preview haze reveals the beams and softens their glow.</span></div><button className={`sound-button ${soundActive ? 'on' : ''}`} onClick={() => { setMicError(''); setSoundActive(v => !v) }}><span className="sound-icon"><Mic2 size={17} /></span><span><strong>SOUND ACTIVE</strong><small>Bass frequencies pulse four washes</small></span><span className={`toggle ${soundActive ? 'on' : ''}`}><i /></span></button>{micError && <p className="mic-error" role="alert">{micError}</p>}<button className={`blackout-button ${blackout ? 'is-on' : ''}`} onClick={() => setBlackout(v => !v)}><Zap size={17} fill="currentColor" /> {blackout ? 'RESTORE PREVIEW' : 'BLACKOUT'} <span>{blackout ? 'ON' : 'OFF'}</span></button></div>
          <div className="console-card scene-card"><div className="card-heading"><div><Disc3 size={16} /><span>PREVIEW CUES & CHASE</span></div><span>04 MEMORY SLOTS</span></div><div className="quick-looks"><span>START WITH A LOOK</span><div>{['Blue hour','Amber / indigo','Afterglow'].map(name => <button key={name} onClick={() => applyLook(name)}>{name}</button>)}</div></div><p className="scene-intro">Capture a look locally. Fade between preview cues, or cycle through them to plan the show.</p><div className="scene-list">{scenes.map((scene, i) => <div key={i} className={`scene-row ${activeCue === i ? 'active' : ''}`}><button className="scene-recall" disabled={!scene.fixtures} onClick={() => recallCue(i)} aria-label={`Recall ${scene.name}`} title={scene.fixtures ? 'Recall cue' : 'Save a look first'}><span className="scene-number">{String(i + 1).padStart(2, '0')}</span><span className="scene-name"><strong>{scene.name}</strong><small>{scene.fixtures ? activeCue === i ? 'ACTIVE LOOK' : 'SAVED LOOK' : 'EMPTY SLOT'}</small></span>{scene.fixtures && <Play size={13} fill="currentColor" />}</button><button className="save-button" title={`Save current look to cue ${i + 1}`} aria-label={`Save current look to cue ${i + 1}`} onClick={() => saveCue(i)}><Save size={15} /></button></div>)}</div><div className="chase-controls"><div className="chase-timers"><label>FADE <input aria-label="Fade time in seconds" type="number" min="0" max="20" step="0.5" value={fade} onChange={e => setFade(clamp(Number(e.target.value) || 0, 0, 20))} /> SEC</label><label>HOLD <input aria-label="Hold time in seconds" type="number" min="0.5" max="60" step="0.5" value={hold} onChange={e => setHold(clamp(Number(e.target.value) || 0.5, 0.5, 60))} /> SEC</label></div><button className={`chase-button ${chase ? 'running' : ''}`} onClick={() => { if (!chase && scenes.filter(s => s.fixtures).length === 0) { setToast('Save at least one cue to run a chase'); return } setChase(v => !v) }}>{chase ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}{chase ? 'STOP CHASE' : 'RUN CHASE'}</button></div></div>
        </div>
      </section>
      <footer className="app-footer"><span>BAUL PROG COLLECTIVE <span className="footer-accent">✳</span> STAGE LAB</span><span>Designed for experimentation · Cues saved in this browser</span><span>BUILT TO FEEL THE LIGHT</span></footer>
    </main>
    {toast && <div className="toast" role="status"><span className="status-indicator" />{toast}</div>}
    {showHelp && <div className="modal-backdrop" onClick={() => setShowHelp(false)}><div className="help-modal" role="dialog" aria-modal="true" aria-label="How to use Stage Lab" onClick={e => e.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setShowHelp(false)}><X size={19} /></button><div className="eyebrow">QUICK START</div><h2>Make the stage yours.</h2><p>Four floor washes have RGB, white, amber and intensity controls. Two fixed warm front focuses have intensity controls. Select a fader to edit its fixture and drag the preview to orbit.</p><p>Save up to four preview cues, recall one or run a timed chase. Sound Active asks for microphone permission and uses bass energy to pulse the four wash previews; audio is never recorded or uploaded.</p><p>This baseline does not send DMX. Focus lamp modes and QLC+ control will be mapped when the physical fixture details are available.</p><button className="chase-button" onClick={() => setShowHelp(false)}>LET'S BEGIN</button></div></div>}
  </div>
}

// Tiny RGB interpolation helper keeps cue fades smooth without storing Three objects in state.
class THREEColor {
  constructor(hex) { this.channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) }
  lerp(other, t) { this.channels = this.channels.map((v, i) => v + (other.channels[i] - v) * t); return this }
  hex() { return '#' + this.channels.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('') }
}

export default App
