import { useEffect, useRef, useState } from 'react'
import { FarmGame } from './game/Game.js'

const PROMPTS = {
  clover: { desktop: 'دوس E تلم البرسيم', touch: 'دوس "الم" تلم البرسيم' },
  cow: { desktop: 'دوس E تاكل البقرة', touch: 'دوس "الم" تاكل البقرة' },
}

export default function App() {
  const canvasRef = useRef(null)
  const gameRef = useRef(null)
  const [state, setState] = useState({ phase: 'title', carrying: false, near: null, fed: 0, touch: false })
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false })

  useEffect(() => {
    const game = new FarmGame(canvasRef.current, { onState: setState })
    game.startGame()
    gameRef.current = game
    window.__farm = game
    return () => game.dispose()
  }, [])

  const start = () => gameRef.current?.start()
  const interact = () => gameRef.current?.interact()

  const joystickPointer = (e) => {
    const pad = e.currentTarget
    const rect = pad.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const max = rect.width / 2
    let dx = (e.clientX - cx) / max
    let dy = (e.clientY - cy) / max
    const len = Math.hypot(dx, dy)
    if (len > 1) {
      dx /= len
      dy /= len
    }
    gameRef.current?.setJoystick(dx, -dy)
    setKnob({ x: dx * max * 0.6, y: dy * max * 0.6, active: true })
  }

  const joystickEnd = () => {
    gameRef.current?.setJoystick(0, 0)
    setKnob({ x: 0, y: 0, active: false })
  }

  const prompt = state.near ? PROMPTS[state.near][state.touch ? 'touch' : 'desktop'] : null

  return (
    <div className="app">
      <canvas ref={canvasRef} className="scene" />

      {state.phase === 'playing' && (
        <>
          {!state.touch && <div className="crosshair" />}

          <div className="hud-top">
            <div className="badge">البقرة أكلت: {state.fed}</div>
            {state.carrying && <div className="badge carry">معاك برسيم</div>}
          </div>

          {prompt && (
            <button
              className="prompt"
              onPointerDown={(e) => {
                e.stopPropagation()
                interact()
              }}
            >
              {prompt}
            </button>
          )}

          {state.touch && (
            <>
              <div
                className="joystick"
                onPointerDown={(e) => {
                  e.stopPropagation()
                  e.currentTarget.setPointerCapture(e.pointerId)
                  joystickPointer(e)
                }}
                onPointerMove={(e) => {
                  if (e.buttons === 0 && e.pointerType === 'touch' && !knob.active) return
                  e.stopPropagation()
                  if (knob.active) joystickPointer(e)
                }}
                onPointerUp={(e) => {
                  e.stopPropagation()
                  joystickEnd()
                }}
                onPointerCancel={joystickEnd}
              >
                <div
                  className="knob"
                  style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
                />
              </div>
              <button
                className="action"
                onPointerDown={(e) => {
                  e.stopPropagation()
                  interact()
                }}
              >
                الم
              </button>
            </>
          )}

          {!state.touch && (
            <div className="hint">WASD تمشي · الماوس تبص · Shift تجري · E تتفاعل</div>
          )}
        </>
      )}

      {state.phase === 'title' && (
        <div className="overlay">
          <h1>مزرعة</h1>
          <p className="sub">النسخة الأولى: برسيم، بقرة، مخزن.</p>
          <button className="start" onPointerDown={start} onClick={start}>
            ابدأ اللعب
          </button>
          <div className="controls">
            <span>{state.touch ? 'جويستيك تمشي · اسحب على الشاشة تبص' : 'WASD تمشي · ماوس تبص · E تتفاعل'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
