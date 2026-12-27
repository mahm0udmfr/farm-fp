import * as THREE from 'three'
import { createWorld } from './world.js'

const EYE_HEIGHT = 1.62
const WALK_SPEED = 3.6
const RUN_SPEED = 5.8
const LOOK_SPEED = 0.0024
const PLAY_LIMIT = 26
const CLOVER_RANGE = 2.1
const COW_RANGE = 3.3
const REGROW_SECONDS = 5

export class FarmGame {
  constructor(canvas, { onState } = {}) {
    this.canvas = canvas
    this.onState = onState || (() => {})
    this.state = { phase: 'title', carrying: false, near: null, fed: 0, touch: isTouchDevice() }

    this.keys = new Set()
    this.joystick = { x: 0, y: 0 }
    this.lookDrag = null
    this.yaw = 0
    this.pitch = -0.16
    this.bob = 0
    this.feeding = null
    this.hearts = []
    this.cloverCarry = null
    this.lastTime = 0
    this.pointerLocked = false
    this.running = false

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0xcfe6f7)
    this.scene.fog = new THREE.Fog(0xcfe6f7, 36, 80)

    this.camera = new THREE.PerspectiveCamera(76, 1, 0.08, 200)
    this.camera.rotation.order = 'YXZ'
    this.camera.position.set(-1.4, EYE_HEIGHT, 8.5)

    this.world = createWorld(this.scene)
    this.buildCarriedClover()
    this.bind()

    this.resize()
    this.state.phase = 'title'
    this.emit()
  }

  // ---------- setup ----------

  buildCarriedClover() {
    // A small clover sprig held in a simple arm at the bottom-right of the view.
    const g = new THREE.Group()
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x46a03f, roughness: 0.7 })
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f6f2c, roughness: 0.9 })
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.34, 6), stemMat))
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), leafMat)
      leaf.position.set(Math.cos(a) * 0.06, 0.17, Math.sin(a) * 0.06)
      leaf.scale.set(1, 0.42, 1)
      g.add(leaf)
    }
    g.scale.setScalar(0.55)
    g.position.set(0.3, -0.26, -0.46)
    g.rotation.set(0.35, -0.6, 0.3)
    g.visible = false
    this.camera.add(g)
    this.scene.add(this.camera)
    this.cloverCarry = g
  }

  bind() {
    this.onKeyDown = (e) => {
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
        if (this.state.phase === 'title') {
          this.start()
          return
        }
        if (e.code === 'KeyE') this.interact()
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
        this.keys.add(e.code)
        e.preventDefault()
      }
    }
    this.onKeyUp = (e) => this.keys.delete(e.code)

    this.onMouseMove = (e) => {
      if (!this.pointerLocked) return
      this.look(e.movementX, e.movementY)
    }

    this.onPointerDown = (e) => {
      if (this.state.phase === 'title') return
      if (e.pointerType === 'touch') {
        if (e.clientX < window.innerWidth * 0.38) return // joystick side
        this.lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      } else if (!this.pointerLocked && this.canvas.requestPointerLock) {
        const p = this.canvas.requestPointerLock()
        if (p && typeof p.catch === 'function') p.catch(() => {})
      }
    }
    this.onPointerMove = (e) => {
      if (!this.lookDrag || e.pointerId !== this.lookDrag.id) return
      this.look(e.clientX - this.lookDrag.x, e.clientY - this.lookDrag.y)
      this.lookDrag.x = e.clientX
      this.lookDrag.y = e.clientY
    }
    this.onPointerUp = (e) => {
      if (this.lookDrag && e.pointerId === this.lookDrag.id) this.lookDrag = null
    }

    this.onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.canvas
    }
    this.onResize = () => this.resize()

    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('mousemove', this.onMouseMove)
    window.addEventListener('resize', this.onResize)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointermove', this.onPointerMove)
    window.addEventListener('pointerup', this.onPointerUp)
    window.addEventListener('pointercancel', this.onPointerUp)
  }

  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  // ---------- public API ----------

  start() {
    if (this.state.phase === 'playing') return
    this.state.phase = 'playing'
    this.emit()
    if (!this.state.touch && this.canvas.requestPointerLock) {
      const p = this.canvas.requestPointerLock()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    }
  }

  setJoystick(x, y) {
    this.joystick.x = clamp(x, -1, 1)
    this.joystick.y = clamp(y, -1, 1)
  }

  interact() {
    if (this.state.phase !== 'playing' || this.feeding) return
    const near = this.state.near
    if (near === 'clover') this.pickClover()
    else if (near === 'cow') this.feedCow()
  }

  // ---------- gameplay ----------

  pickClover() {
    const target = this.nearestClover()
    if (!target) return
    target.available = false
    target.group.visible = false
    target.regrowAt = this.elapsed + REGROW_SECONDS
    this.state.carrying = true
    this.cloverCarry.visible = true
    this.cloverCarry.scale.setScalar(0.001)
    this.carryGrow = 0
    this.emit()
  }

  feedCow() {
    if (!this.state.carrying) return
    this.state.carrying = false
    this.cloverCarry.visible = false
    this.feeding = { t: 0, dur: 2.4, eaten: false }
    this.emit()
  }

  nearestClover() {
    const p = this.camera.position
    let best = null
    let bestD = CLOVER_RANGE
    for (const t of this.world.clovers) {
      if (!t.available) continue
      const d = Math.hypot(t.group.position.x - p.x, t.group.position.z - p.z)
      if (d < bestD) {
        bestD = d
        best = t
      }
    }
    return best
  }

  cowDistance() {
    const p = this.camera.position
    const c = this.world.cow.position
    return Math.hypot(c.x - p.x, c.z - p.z)
  }

  look(dx, dy) {
    this.yaw -= dx * LOOK_SPEED
    this.pitch -= dy * LOOK_SPEED
    this.pitch = clamp(this.pitch, -1.25, 1.15)
  }

  updateNear() {
    let near = null
    if (!this.feeding) {
      if (this.state.carrying) {
        if (this.cowDistance() < COW_RANGE) near = 'cow'
      } else if (this.nearestClover()) {
        near = 'clover'
      }
    }
    if (near !== this.state.near) {
      this.state.near = near
      this.emit()
    }
  }

  spawnHearts() {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.font = '52px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ff5d8f'
    ctx.fillText('♥', 32, 36)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })

    for (let i = 0; i < 5; i++) {
      const sprite = new THREE.Sprite(material.clone())
      sprite.scale.setScalar(0.34)
      sprite.position.set(
        this.world.cow.position.x + (Math.random() - 0.5) * 0.7,
        1.9 + Math.random() * 0.4,
        this.world.cow.position.z + 0.4 + (Math.random() - 0.5) * 0.7
      )
      this.scene.add(sprite)
      this.hearts.push({ sprite, t: 0, life: 1.4 + Math.random() * 0.5, drift: (Math.random() - 0.5) * 0.3 })
    }
  }

  updateFeeding(dt) {
    const f = this.feeding
    if (!f) return
    f.t += dt
    const cow = this.world.cow
    const dip = Math.min(1, f.t / 0.5)
    cow.head.rotation.x = dip * 0.75
    if (!f.eaten && f.t > 0.55) {
      f.eaten = true
      this.state.fed += 1
      this.spawnHearts()
      this.emit()
    }
    if (f.t > 1.3) {
      const rise = Math.min(1, (f.t - 1.3) / 0.5)
      cow.head.rotation.x = 0.75 * (1 - rise)
      // chewing
      cow.head.position.y = 1.55 + Math.sin(f.t * 18) * 0.02 * (1 - rise)
    }
    if (f.t >= f.dur) {
      cow.head.rotation.x = 0
      cow.head.position.y = 1.55
      this.feeding = null
    }
  }

  updateMovement(dt) {
    if (this.state.phase !== 'playing') return
    let forward = 0
    let strafe = 0
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1
    forward += this.joystick.y
    strafe += this.joystick.x

    const len = Math.hypot(forward, strafe)
    if (len > 1) {
      forward /= len
      strafe /= len
    }
    const moving = len > 0.08
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || Math.hypot(this.joystick.x, this.joystick.y) > 0.92
    const speed = (running ? RUN_SPEED : WALK_SPEED) * (moving ? 1 : 0)

    if (moving) {
      const sin = Math.sin(this.yaw)
      const cos = Math.cos(this.yaw)
      const dx = (strafe * cos - forward * sin) * speed * dt
      const dz = (-strafe * sin - forward * cos) * speed * dt
      this.camera.position.x += dx
      this.camera.position.z += dz
      this.bob += dt * (running ? 11 : 8)
    } else {
      this.bob += dt * 2
    }

    this.resolveCollisions()

    const bobAmount = moving ? (running ? 0.055 : 0.035) : 0.008
    this.camera.position.y = EYE_HEIGHT + Math.sin(this.bob) * bobAmount
    this.camera.rotation.y = this.yaw
    this.camera.rotation.x = this.pitch
  }

  resolveCollisions() {
    const p = this.camera.position
    const r = 0.45

    for (const box of this.world.colliders) {
      const insideX = p.x > box.minX - r && p.x < box.maxX + r
      const insideZ = p.z > box.minZ - r && p.z < box.maxZ + r
      if (!insideX || !insideZ) continue
      const pushLeft = Math.abs(p.x - (box.minX - r))
      const pushRight = Math.abs(box.maxX + r - p.x)
      const pushNear = Math.abs(p.z - (box.minZ - r))
      const pushFar = Math.abs(box.maxZ + r - p.z)
      const min = Math.min(pushLeft, pushRight, pushNear, pushFar)
      if (min === pushLeft) p.x = box.minX - r
      else if (min === pushRight) p.x = box.maxX + r
      else if (min === pushNear) p.z = box.minZ - r
      else p.z = box.maxZ + r
    }

    const c = this.world.cow.position
    const cowR = 1.25
    const d = Math.hypot(p.x - c.x, p.z - c.z)
    if (d < cowR && d > 0.0001) {
      p.x = c.x + ((p.x - c.x) / d) * cowR
      p.z = c.z + ((p.z - c.z) / d) * cowR
    }

    p.x = clamp(p.x, -PLAY_LIMIT, PLAY_LIMIT)
    p.z = clamp(p.z, -PLAY_LIMIT, PLAY_LIMIT)
  }

  updateClover(dt) {
    for (const t of this.world.clovers) {
      if (!t.available && t.regrowAt && this.elapsed >= t.regrowAt) {
        t.available = true
        t.group.visible = true
        t.group.scale.setScalar(0.001)
        t.grow = 0
      }
      if (t.grow !== undefined && t.grow < 1) {
        t.grow = Math.min(1, t.grow + dt * 2.2)
        t.group.scale.setScalar(t.base * t.grow)
      }
    }

    if (this.cloverCarry && this.cloverCarry.visible) {
      this.carryGrow = Math.min(1, (this.carryGrow || 0) + dt * 6)
      this.cloverCarry.scale.setScalar(0.55 * this.carryGrow)
      const sway = Math.sin(this.elapsed * 3.2) * 0.05
      this.cloverCarry.position.x = 0.3 + sway
      this.cloverCarry.position.y = -0.26 + Math.sin(this.elapsed * 5) * 0.01
      this.cloverCarry.rotation.z = 0.3 + sway
    }
  }

  updateHearts(dt) {
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i]
      h.t += dt
      const k = h.t / h.life
      h.sprite.position.y += dt * 0.9
      h.sprite.position.x += h.drift * dt
      h.sprite.material.opacity = Math.max(0, 1 - k)
      const s = 0.34 * (0.7 + k * 0.7)
      h.sprite.scale.setScalar(s)
      if (k >= 1) {
        this.scene.remove(h.sprite)
        h.sprite.material.map.dispose()
        h.sprite.material.dispose()
        this.hearts.splice(i, 1)
      }
    }
  }

  updateCowIdle(dt) {
    const cow = this.world.cow
    if (this.feeding) return
    cow.tail.rotation.z = Math.sin(this.elapsed * 1.8) * 0.35
    // turn the head toward the player when close
    const p = this.camera.position
    const dx = p.x - cow.position.x
    const dz = p.z - cow.position.z
    const targetYaw = Math.atan2(dx, dz) - cow.group.rotation.y
    if (Math.hypot(dx, dz) < 7) {
      cow.head.rotation.y += (clamp(targetYaw, -0.6, 0.6) - cow.head.rotation.y) * Math.min(1, dt * 4)
    }
  }

  // ---------- loop ----------

  start_loop() {
    this.running = true
    this.elapsed = 0
    let prev = performance.now()
    const tick = (now) => {
      if (!this.running) return
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      this.elapsed += dt
      this.updateMovement(dt)
      this.updateFeeding(dt)
      this.updateClover(dt)
      this.updateCowIdle(dt)
      this.updateHearts(dt)
      this.updateNear()
      this.renderer.render(this.scene, this.camera)
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  startGame() {
    this.start_loop()
  }

  emit() {
    this.onState({ ...this.state })
  }

  debug() {
    return {
      phase: this.state.phase,
      carrying: this.state.carrying,
      near: this.state.near,
      fed: this.state.fed,
      pos: this.camera.position.toArray().map((n) => +n.toFixed(2)),
      cloversLeft: this.world.clovers.filter((c) => c.available).length,
    }
  }

  // test hook: drop the player at a spot without walking there
  teleport(x, z, yaw = this.yaw) {
    this.camera.position.set(x, EYE_HEIGHT, z)
    this.yaw = yaw
  }

  dispose() {
    this.running = false
    if (this.raf) cancelAnimationFrame(this.raf)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('mousemove', this.onMouseMove)
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerup', this.onPointerUp)
    window.removeEventListener('pointercancel', this.onPointerUp)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.renderer.dispose()
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function isTouchDevice() {
  return (
    typeof window !== 'undefined' &&
    (('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0) &&
    window.matchMedia('(pointer: coarse)').matches
  )
}
