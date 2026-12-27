import * as THREE from 'three'

// Everything in the scene is built from primitives: no external asset packs,
// nothing to license, nothing to download before the first run.

const MAT = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts })

function mesh(geo, mat, { pos, rot, scale, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat)
  if (pos) m.position.set(pos[0], pos[1], pos[2])
  if (rot) m.rotation.set(rot[0], rot[1], rot[2])
  if (scale) m.scale.set(scale[0], scale[1], scale[2])
  m.castShadow = shadow
  m.receiveShadow = shadow
  return m
}

function ground(scene) {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({ color: 0x74a04a, roughness: 1 })
  )
  grass.rotation.x = -Math.PI / 2
  grass.receiveShadow = true
  scene.add(grass)

  // A few darker mown patches so the ground is not one flat colour.
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x6a9642, roughness: 1 })
  const patches = [
    [-9, 5, 9, 7],
    [8, -8, 11, 6],
    [3, 12, 8, 5],
    [-14, -6, 7, 9],
  ]
  for (const [x, z, w, h] of patches) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), patchMat)
    p.rotation.x = -Math.PI / 2
    p.position.set(x, 0.005, z)
    p.receiveShadow = true
    scene.add(p)
  }

  // Dirt track from the barn door out past the cow to the clover patch.
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0xa98a5f, roughness: 1 })
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 17), dirtMat)
  path.rotation.x = -Math.PI / 2
  path.position.set(0.2, 0.012, -3.2)
  path.receiveShadow = true
  scene.add(path)

  const branch = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.5), dirtMat)
  branch.rotation.set(-Math.PI / 2, 0, 0)
  branch.position.set(-3.4, 0.013, 3.0)
  branch.receiveShadow = true
  scene.add(branch)
}

function barn(scene, colliders) {
  const g = new THREE.Group()
  const wall = MAT(0x8c3d2e)
  const roofMat = MAT(0x5f2a21)
  const trim = MAT(0xf0e6d2)
  const wood = MAT(0x4a2b1c)

  const body = mesh(new THREE.BoxGeometry(7.4, 3.4, 5.2), wall, { pos: [0, 1.7, 0] })
  g.add(body)

  // Gable roof: two slabs leaning against each other.
  const slab = new THREE.BoxGeometry(4.6, 0.22, 5.8)
  const left = mesh(slab, roofMat, { pos: [-1.75, 4.05, 0], rot: [0, 0, 0.62] })
  const right = mesh(slab, roofMat, { pos: [1.75, 4.05, 0], rot: [0, 0, -0.62] })
  g.add(left, right)
  // Gable end panels so the roof does not read as a hole.
  const gableShape = new THREE.Shape()
  gableShape.moveTo(-3.7, 0)
  gableShape.lineTo(3.7, 0)
  gableShape.lineTo(0, 1.55)
  gableShape.lineTo(-3.7, 0)
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.18, bevelEnabled: false })
  const gableFront = mesh(gableGeo, wall, { pos: [0, 3.4, 2.42] })
  const gableBack = mesh(gableGeo, wall, { pos: [0, 3.4, -2.6] })
  g.add(gableFront, gableBack)

  // Door + white cross-brace, on the +Z face.
  g.add(mesh(new THREE.BoxGeometry(2.0, 2.5, 0.16), wood, { pos: [0, 1.25, 2.63] }))
  g.add(mesh(new THREE.BoxGeometry(2.2, 0.16, 0.2), trim, { pos: [0, 2.52, 2.65] }))
  g.add(mesh(new THREE.BoxGeometry(0.14, 2.5, 0.18), trim, { pos: [-0.95, 1.25, 2.66] }))
  g.add(mesh(new THREE.BoxGeometry(0.14, 2.5, 0.18), trim, { pos: [0.95, 1.25, 2.66] }))
  g.add(mesh(new THREE.BoxGeometry(2.1, 0.12, 0.2), trim, { pos: [0, 1.25, 2.67], rot: [0, 0, 0.72] }))
  g.add(mesh(new THREE.BoxGeometry(2.1, 0.12, 0.2), trim, { pos: [0, 1.25, 2.67], rot: [0, 0, -0.72] }))

  // Loft window.
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.9, 0.12), MAT(0x2a3238, { emissive: 0x1a2530 }), { pos: [0, 3.0, 2.62] }))

  g.position.set(0, 0, -12)
  scene.add(g)

  // Silo beside the barn.
  const silo = new THREE.Group()
  const steel = MAT(0x9aa3a8, { metalness: 0.35, roughness: 0.6 })
  silo.add(mesh(new THREE.CylinderGeometry(1.25, 1.25, 5.2, 16), steel, { pos: [0, 2.6, 0] }))
  silo.add(mesh(new THREE.ConeGeometry(1.45, 1.3, 16), MAT(0x6d767c), { pos: [0, 5.85, 0] }))
  silo.add(mesh(new THREE.TorusGeometry(1.26, 0.06, 6, 18), MAT(0x7d868b), { pos: [0, 1.6, 0], rot: [Math.PI / 2, 0, 0] }))
  silo.add(mesh(new THREE.TorusGeometry(1.26, 0.06, 6, 18), MAT(0x7d868b), { pos: [0, 3.6, 0], rot: [Math.PI / 2, 0, 0] }))
  silo.position.set(5.6, 0, -13.4)
  scene.add(silo)

  // Hay bales by the door.
  const hay = MAT(0xd9b45c)
  const baleGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12)
  const bales = [
    [-3.4, 0.55, -8.6, 0.1],
    [-2.1, 0.55, -8.9, -0.3],
    [-2.8, 1.6, -8.7, 0.4],
  ]
  for (const [x, y, z, r] of bales) {
    const b = mesh(baleGeo, hay, { pos: [x, y, z], rot: [Math.PI / 2, 0, r] })
    g.add(b)
  }

  colliders.push({ minX: -3.9, maxX: 3.9, minZ: -14.8, maxZ: -9.2 })
  colliders.push({ minX: 4.3, maxX: 6.9, minZ: -14.7, maxZ: -12.1 })
  return g
}

function cow(scene, position) {
  const g = new THREE.Group()
  const hide = MAT(0xf3efe6)
  const spot = MAT(0x2f2b28)
  const pink = MAT(0xe9a3a3)
  const horn = MAT(0xe4d6b4)

  const body = mesh(new THREE.BoxGeometry(1.35, 1.0, 2.0), hide, { pos: [0, 1.25, 0] })
  g.add(body)
  g.add(mesh(new THREE.BoxGeometry(0.7, 0.5, 0.9), spot, { pos: [0.35, 1.45, -0.35] }))
  g.add(mesh(new THREE.BoxGeometry(0.55, 0.35, 0.6), spot, { pos: [-0.3, 1.1, 0.5] }))

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.12, 0.1, 0.85, 8)
  const hoof = MAT(0x3a3230)
  for (const [x, z] of [[0.45, 0.7], [-0.45, 0.7], [0.45, -0.7], [-0.45, -0.7]]) {
    g.add(mesh(legGeo, hide, { pos: [x, 0.45, z] }))
    g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 8), hoof, { pos: [x, 0.07, z] }))
  }

  // Head on a pivot so it can dip to eat.
  const head = new THREE.Group()
  head.position.set(0, 1.55, 1.0)
  const skull = mesh(new THREE.BoxGeometry(0.6, 0.52, 0.7), hide, { pos: [0, 0, 0.1] })
  head.add(skull)
  head.add(mesh(new THREE.BoxGeometry(0.62, 0.5, 0.5), hide, { pos: [0, -0.12, -0.28] }))
  // Collar and bell
  head.add(mesh(new THREE.BoxGeometry(0.66, 0.1, 0.5), MAT(0x8a4a2f), { pos: [0, -0.3, -0.3] }))
  head.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), MAT(0xd8b24a, { metalness: 0.4, roughness: 0.4 }), { pos: [0, -0.42, 0.02] }))
  head.add(mesh(new THREE.BoxGeometry(0.42, 0.24, 0.2), pink, { pos: [0, -0.11, 0.5] }))
  head.add(mesh(new THREE.SphereGeometry(0.032, 6, 5), MAT(0x241f1d), { pos: [0.1, -0.12, 0.6] }))
  head.add(mesh(new THREE.SphereGeometry(0.032, 6, 5), MAT(0x241f1d), { pos: [-0.1, -0.12, 0.6] }))
  head.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), MAT(0x241f1d), { pos: [0.19, 0.12, 0.45] }))
  head.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), MAT(0x241f1d), { pos: [-0.19, 0.12, 0.45] }))
  head.add(mesh(new THREE.ConeGeometry(0.11, 0.3, 6), horn, { pos: [0.26, 0.36, 0.02], rot: [0, 0, -0.5] }))
  head.add(mesh(new THREE.ConeGeometry(0.11, 0.3, 6), horn, { pos: [-0.26, 0.36, 0.02], rot: [0, 0, 0.5] }))
  head.add(mesh(new THREE.BoxGeometry(0.28, 0.14, 0.1), MAT(0xd8c6c6), { pos: [0.36, 0.16, 0.1], rot: [0, 0, 0.35] }))
  head.add(mesh(new THREE.BoxGeometry(0.28, 0.14, 0.1), MAT(0xd8c6c6), { pos: [-0.36, 0.16, 0.1], rot: [0, 0, -0.35] }))
  g.add(head)

  // Tail
  const tail = new THREE.Group()
  tail.position.set(0, 1.55, -1.0)
  tail.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), hide, { pos: [0, -0.4, 0] }))
  tail.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), spot, { pos: [0, -0.82, 0] }))
  g.add(tail)

  g.position.copy(position)
  g.scale.setScalar(1.05)
  g.rotation.y = -0.55
  scene.add(g)

  return { group: g, head, tail, body, position: position.clone() }
}

function cloverTuft() {
  const g = new THREE.Group()
  const leafMat = MAT(0x3f8f3a)
  const stemMat = MAT(0x2f6f2c)
  const flowerMat = MAT(0xf6f1e4)

  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2 + 0.4
    const stem = new THREE.Group()
    stem.position.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05)
    stem.rotation.z = Math.cos(a) * 0.16
    stem.rotation.x = -Math.sin(a) * 0.16
    stem.add(mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 4), stemMat, { pos: [0, 0.08, 0] }))
    const leafGeo = new THREE.SphereGeometry(0.045, 6, 4)
    for (let i = 0; i < 3; i++) {
      const la = (i / 3) * Math.PI * 2
      stem.add(
        mesh(leafGeo, leafMat, {
          pos: [Math.cos(la) * 0.035, 0.17, Math.sin(la) * 0.035],
          scale: [1, 0.4, 1],
        })
      )
    }
    g.add(stem)
  }

  g.add(mesh(new THREE.SphereGeometry(0.016, 5, 4), flowerMat, { pos: [0.09, 0.15, 0.05] }))
  g.add(mesh(new THREE.SphereGeometry(0.016, 5, 4), flowerMat, { pos: [-0.07, 0.13, 0.09] }))
  return g
}

function cloverPatch(scene, center) {
  // A worn patch of soil under the clover so the spot reads as a patch.
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 20),
    new THREE.MeshStandardMaterial({ color: 0x7d6446, roughness: 1 })
  )
  soil.rotation.x = -Math.PI / 2
  soil.position.set(center.x, 0.014, center.z)
  soil.receiveShadow = true
  scene.add(soil)

  const tufts = []
  const count = 22
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const r = Math.sqrt(Math.random()) * 1.9
    const tuft = cloverTuft()
    tuft.position.set(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r)
    tuft.rotation.y = Math.random() * Math.PI
    const base = 0.9 + Math.random() * 0.35
    tuft.scale.setScalar(base)
    scene.add(tuft)
    tufts.push({ group: tuft, available: true, regrowAt: 0, base })
  }
  return tufts
}

function fences(scene) {
  const wood = MAT(0xb98b57)
  const postGeo = new THREE.BoxGeometry(0.14, 1.1, 0.14)
  const railGeo = new THREE.BoxGeometry(2.0, 0.12, 0.08)

  const run = (x0, z0, x1, z1) => {
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    const steps = Math.round(len / 2)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      scene.add(mesh(postGeo, wood, { pos: [x0 + dx * t, 0.55, z0 + dz * t] }))
    }
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps
      const rail = mesh(railGeo, wood, {
        pos: [x0 + dx * t, 0.75, z0 + dz * t],
        rot: [0, Math.atan2(dx, dz) + Math.PI / 2, 0],
      })
      rail.scale.x = len / steps / 2
      scene.add(rail)
    }
  }

  run(-16, 6, -6, 6)
  run(-11, 6, -11, -4)
  run(10, 4, 10, -8)
  run(-16, 6, -16, -10)
}

function trees(scene) {
  const trunk = MAT(0x6b4a2f)
  const leafA = MAT(0x3f7a35)
  const leafB = MAT(0x4b8c3c)
  const spots = [
    [-18, 0, 10, 1.2],
    [-21, 0, -2, 1.0],
    [17, 0, 6, 1.15],
    [19, 0, -6, 0.95],
    [12, 0, 14, 1.05],
    [-13, 0, 15, 0.9],
    [22, 0, -16, 1.25],
    [-22, 0, -18, 1.1],
  ]
  for (const [x, y, z, s] of spots) {
    const t = new THREE.Group()
    t.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 7), trunk, { pos: [0, 1.1, 0] }))
    t.add(mesh(new THREE.ConeGeometry(1.7, 2.6, 8), leafA, { pos: [0, 3.2, 0] }))
    t.add(mesh(new THREE.ConeGeometry(1.35, 2.2, 8), leafB, { pos: [0, 4.5, 0] }))
    t.position.set(x, y, z)
    t.scale.setScalar(s)
    scene.add(t)
  }
}

function rocks(scene) {
  const rockMat = MAT(0x8b8b83)
  const spots = [
    [-6.5, 4.5, 0.5],
    [7.5, 2.0, 0.7],
    [9.0, -3.5, 0.4],
    [-9.0, -4.0, 0.6],
  ]
  for (const [x, z, s] of spots) {
    scene.add(
      mesh(new THREE.IcosahedronGeometry(s, 0), rockMat, {
        pos: [x, s * 0.55, z],
        rot: [Math.random(), Math.random(), Math.random()],
        scale: [1, 0.7, 1],
      })
    )
  }
}

export function createWorld(scene) {
  const colliders = []

  scene.add(new THREE.HemisphereLight(0xd6e8ff, 0x4a6b3a, 1.0))
  const sun = new THREE.DirectionalLight(0xfff3d6, 2.1)
  sun.position.set(14, 20, 10)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -30
  sun.shadow.camera.right = 30
  sun.shadow.camera.top = 30
  sun.shadow.camera.bottom = -30
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 80
  sun.shadow.bias = -0.0008
  scene.add(sun)
  scene.add(new THREE.AmbientLight(0xffffff, 0.18))

  ground(scene)
  barn(scene, colliders)
  const cowRef = cow(scene, new THREE.Vector3(5.4, 0, -3.4))
  const clovers = cloverPatch(scene, new THREE.Vector3(-7.0, 0, 3.0))
  fences(scene)
  trees(scene)
  rocks(scene)

  return { colliders, cow: cowRef, clovers }
}
