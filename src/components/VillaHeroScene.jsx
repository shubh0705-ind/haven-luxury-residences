import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

function addArchitecturalSurfaceDetail(material) {
  if (!material?.isMeshStandardMaterial || material.transparent) return
  const name = (material.name || '').toLowerCase()
  const isTimber = name.includes('teak') || name.includes('wood')
  const isConcrete = name.includes('concrete')
  const scale = isTimber ? 3.8 : isConcrete ? 2.4 : name.includes('foliage') ? 4.6 : 5.2
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      '#include <common>\\nvarying vec3 vHavenWorldPosition;'
    )
    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\\nvHavenWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
varying vec3 vHavenWorldPosition;
float havenHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float havenNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(havenHash(i), havenHash(i + vec3(1,0,0)), f.x),
        mix(havenHash(i + vec3(0,1,0)), havenHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(havenHash(i + vec3(0,0,1)), havenHash(i + vec3(1,0,1)), f.x),
        mix(havenHash(i + vec3(0,1,1)), havenHash(i + vec3(1,1,1)), f.x), f.y), f.z
  );
}`
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float havenSurfaceNoise = havenNoise(vHavenWorldPosition * ${scale.toFixed(1)});
${isTimber
  ? 'float havenWoodGrain = 0.5 + 0.5 * sin(vHavenWorldPosition.x * 13.0 + havenSurfaceNoise * 3.2);\\ndiffuseColor.rgb *= mix(0.89, 1.09, havenWoodGrain);'
  : 'diffuseColor.rgb *= mix(0.91, 1.09, havenSurfaceNoise);'}`
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (havenSurfaceNoise - 0.5) * 0.08, 0.12, 1.0);`
    )
  }
  material.customProgramCacheKey = () => `haven-pbr-${name}-${scale}`
  material.needsUpdate = true
}

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const mix = (a, b, t) => a + (b - a) * t

function box(scene, name, size, position, material, options = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.name = name
  mesh.position.set(...position)
  mesh.castShadow = options.castShadow !== false
  mesh.receiveShadow = options.receiveShadow !== false
  scene.add(mesh)
  return mesh
}

function addPalm(architecture, materials, x, z, height, phase = 0) {
  const palm = new THREE.Group()
  palm.position.set(x, 0, z)
  architecture.add(palm)

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.12, .25, height, 9, 7),
    materials.timber
  )
  trunk.position.y = height / 2
  trunk.rotation.z = x > 0 ? -.055 : .055
  trunk.castShadow = true
  palm.add(trunk)

  const crown = new THREE.Group()
  crown.position.y = height
  palm.add(crown)

  // A small number of broad fronds keeps the silhouette rich without hundreds of draw calls.
  for (let index = 0; index < 9; index += 1) {
    const angle = (Math.PI * 2 * index) / 9
    const direction = new THREE.Vector3(Math.cos(angle), -.24, Math.sin(angle)).normalize()
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(.24, 2.65, 5, 2),
      index % 2 ? materials.leaf : materials.leafLight
    )
    leaf.position.copy(direction).multiplyScalar(1.05)
    leaf.position.y += -.18
    leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction)
    leaf.castShadow = true
    crown.add(leaf)
  }

  palm.userData.crown = crown
  palm.userData.phase = phase
  return palm
}

function createWaterGeometry(width, depth, segmentsX = 46, segmentsZ = 26) {
  const positions = []
  const indices = []
  for (let z = 0; z <= segmentsZ; z += 1) {
    for (let x = 0; x <= segmentsX; x += 1) {
      positions.push((x / segmentsX - .5) * width, 0, (z / segmentsZ - .5) * depth)
    }
  }
  for (let z = 0; z < segmentsZ; z += 1) {
    for (let x = 0; x < segmentsX; x += 1) {
      const a = z * (segmentsX + 1) + x
      const b = a + segmentsX + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createArchitecture(scene) {
  const architecture = new THREE.Group()
  architecture.name = 'HAVEN architectural concept'
  scene.add(architecture)

  const materials = {
    ground: new THREE.MeshStandardMaterial({ color: '#89917c', roughness: 1 }),
    stone: new THREE.MeshStandardMaterial({ color: '#d7cfbd', roughness: .9 }),
    wall: new THREE.MeshStandardMaterial({ color: '#e9e2d3', roughness: .86 }),
    wallShade: new THREE.MeshStandardMaterial({ color: '#b9b29f', roughness: .95 }),
    timber: new THREE.MeshStandardMaterial({ color: '#76543c', roughness: .72 }),
    timberLight: new THREE.MeshStandardMaterial({ color: '#a77b53', roughness: .72 }),
    dark: new THREE.MeshStandardMaterial({ color: '#28352e', roughness: .8 }),
    frame: new THREE.MeshStandardMaterial({ color: '#353c34', roughness: .62, metalness: .22 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#82a4a1', roughness: .14, metalness: .08, transparent: true, opacity: .52, transmission: .2, thickness: .18 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#395b43', roughness: .92 }),
    leafLight: new THREE.MeshStandardMaterial({ color: '#71866a', roughness: 1 }),
    warm: new THREE.MeshStandardMaterial({ color: '#d7b77c', roughness: .5, emissive: '#6c4d27', emissiveIntensity: .16 }),
    sofa: new THREE.MeshStandardMaterial({ color: '#c9c1ae', roughness: .96 }),
    fabric: new THREE.MeshStandardMaterial({ color: '#ded8c9', roughness: 1 })
  }

  // A quiet landscape plinth anchors the architectural concept.
  box(architecture, 'Landscape ground', [54, .42, 48], [0, -.34, 0], materials.ground, { castShadow: false })
  box(architecture, 'Arrival drive', [7.5, .08, 15], [-12, -.08, 7], materials.wallShade, { castShadow: false })
  box(architecture, 'Villa foundation', [15.2, .42, 9.3], [0, .04, -.6], materials.stone)
  box(architecture, 'Garden terrace', [17, .16, 7.4], [1.4, .28, 5.3], materials.timber)
  box(architecture, 'Stone terrace edge', [17.1, .2, .18], [1.4, .38, 9.02], materials.stone)

  // Pool, coping and a separate animated water surface.
  box(architecture, 'Pool basin', [8.2, .48, 5.2], [10.8, -.02, 7.0], materials.dark)
  box(architecture, 'Pool base', [7.88, .08, 4.88], [10.8, .2, 7.0], materials.wallShade)
  const waterGeometry = createWaterGeometry(7.72, 4.72)
  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: '#73a8a2', roughness: .16, metalness: .18, clearcoat: 1,
    clearcoatRoughness: .08, transparent: true, opacity: .9
  })
  const water = new THREE.Mesh(waterGeometry, waterMaterial)
  water.name = 'Reflecting pool water'
  water.position.set(10.8, .28, 7)
  water.receiveShadow = true
  architecture.add(water)
  box(architecture, 'Pool coping front', [8.6, .18, .22], [10.8, .4, 9.65], materials.stone)
  box(architecture, 'Pool coping rear', [8.6, .18, .22], [10.8, .4, 4.35], materials.stone)
  box(architecture, 'Pool coping left', [.22, .18, 5.3], [6.5, .4, 7], materials.stone)
  box(architecture, 'Pool coping right', [.22, .18, 5.3], [15.1, .4, 7], materials.stone)

  // Ground floor, upper private wing, deep roof planes and overhangs.
  box(architecture, 'Main residence volume', [13.8, 3.35, 7.6], [-.6, 2.0, -.9], materials.wall)
  box(architecture, 'Stone entrance volume', [3.5, 2.7, 7.75], [-5.4, 1.65, -.9], materials.wallShade)
  box(architecture, 'Upper private wing', [8.5, 2.55, 6.15], [-2.1, 4.88, -1.15], materials.wall)
  box(architecture, 'Ground roof plane', [15.2, .3, 8.8], [-.6, 3.82, -.9], materials.dark)
  box(architecture, 'Upper roof plane', [9.0, .27, 6.6], [-2.1, 6.27, -1.15], materials.timber)
  box(architecture, 'Upper balcony slab', [9.2, .2, 1.8], [-2.1, 3.76, 3.0], materials.stone)
  box(architecture, 'Balcony fascia', [9.2, .24, .14], [-2.1, 3.68, 3.88], materials.timber)

  // Floor-to-ceiling glass, slim mullions and layered timber screens.
  box(architecture, 'Garden-facing glazing', [9.6, 2.55, .08], [1.2, 1.93, 2.92], materials.glass, { castShadow: false })
  box(architecture, 'Living room dark frame', [9.9, 2.72, .1], [1.2, 1.93, 2.9], materials.frame, { castShadow: false })
  box(architecture, 'Glass inset', [9.55, 2.42, .12], [1.2, 1.93, 2.84], materials.glass, { castShadow: false })
  for (const x of [-3.5, -1.2, 1.2, 3.6, 5.8]) {
    box(architecture, 'Glazing mullion', [.075, 2.55, .14], [x, 1.92, 2.9], materials.frame, { castShadow: false })
  }
  for (const x of [-5.7, -4.8, -3.9, -3.0, -2.1, -1.2]) {
    box(architecture, 'Vertical timber screen', [.11, 2.55, .18], [x, 1.95, -4.79], materials.timberLight)
  }
  for (const x of [-5.6, -3.8, -2.0, -.2, 1.6, 3.4]) {
    box(architecture, 'Terrace structural post', [.16, 2.95, .16], [x, 1.76, 3.0], materials.frame)
  }
  box(architecture, 'Terrace beam', [13.2, .16, .2], [-.2, 3.18, 3.0], materials.timber)

  // Fine balcony rails and entry sequence.
  box(architecture, 'Balcony glass', [8.9, .96, .06], [-2.1, 4.36, 3.86], materials.glass, { castShadow: false })
  box(architecture, 'Balcony top rail', [9.0, .055, .09], [-2.1, 4.87, 3.9], materials.frame, { castShadow: false })
  for (let step = 0; step < 5; step += 1) {
    box(architecture, 'Entry step', [3.4, .12, .48], [-.2, .12 + step * .105, 3.55 + step * .46], materials.stone)
  }
  for (let step = 0; step < 8; step += 1) {
    box(architecture, 'Garden stepping stone', [1.0, .08, .72], [2.2 + (step % 2) * .18, .0, 8.8 + step * .95], materials.stone, { castShadow: false })
  }

  // Furniture gives the scene scale without implying a verified interior layout.
  box(architecture, 'Outdoor daybed base', [3.0, .42, 1.15], [3.0, .78, 6.3], materials.timber)
  box(architecture, 'Outdoor daybed cushion', [2.92, .2, 1.08], [3.0, 1.09, 6.3], materials.fabric)
  box(architecture, 'Lounge table', [1.0, .12, .72], [5.6, .85, 6.2], materials.stone)
  box(architecture, 'Lounge table pedestal', [.18, .62, .18], [5.6, .48, 6.2], materials.dark)
  box(architecture, 'Outdoor bench', [2.2, .25, .55], [6.0, .65, 8.1], materials.timber)
  box(architecture, 'Outdoor bench cushion', [2.14, .12, .5], [6.0, .84, 8.1], materials.sofa)

  // Tropical canopy, understory and low architectural lighting.
  const palms = [
    addPalm(architecture, materials, -13, -7, 6.2, .2),
    addPalm(architecture, materials, -11, 10, 5.3, 1.3),
    addPalm(architecture, materials, 17, -5, 6.5, 2.1),
    addPalm(architecture, materials, 17, 12, 5.5, 2.8),
    addPalm(architecture, materials, -17, 2, 5.2, 1.8)
  ]

  for (let index = 0; index < 32; index += 1) {
    const angle = index * 2.399
    const radius = 10 + (index % 5) * 1.1
    const x = Math.cos(angle) * radius
    const z = Math.sin(angle) * radius
    if (Math.abs(x) < 8 && z > -5 && z < 9) continue
    const shrub = new THREE.Mesh(
      new THREE.SphereGeometry(.45 + (index % 4) * .09, 9, 7),
      index % 2 ? materials.leaf : materials.leafLight
    )
    shrub.position.set(x, .3, z)
    shrub.scale.y = .68
    shrub.castShadow = true
    shrub.receiveShadow = true
    architecture.add(shrub)
  }

  for (const [x, z] of [[-7, 5], [4, 10], [13, 10], [-10, -1], [8, -6]]) {
    const lightBase = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, .55, 8), materials.dark)
    lightBase.position.set(x, .28, z)
    architecture.add(lightBase)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), materials.warm)
    lamp.position.set(x, .57, z)
    architecture.add(lamp)
  }

  // Gentle concentric ripples add motion without a heavy post-processing pass.
  const ripples = Array.from({ length: 3 }, (_, index) => {
    const rippleMaterial = new THREE.MeshBasicMaterial({
      color: '#e5eee1',
      transparent: true,
      opacity: .16,
      depthWrite: false,
      side: THREE.DoubleSide
    })
    const ripple = new THREE.Mesh(
      new THREE.TorusGeometry(.58, .012, 5, 48),
      rippleMaterial
    )
    ripple.rotation.x = -Math.PI / 2
    ripple.position.set(9.2 + index * .72, .315, 6.25 + (index % 2) * .48)
    ripple.userData.phase = index / 3
    architecture.add(ripple)
    return ripple
  })

  // Tiny warm points drift through the planting and become more visible at dusk.
  const fireflyCount = 28
  const fireflyPositions = new Float32Array(fireflyCount * 3)
  const fireflyBasePositions = new Float32Array(fireflyCount * 3)
  for (let index = 0; index < fireflyCount; index += 1) {
    const angle = index * 2.399
    const radius = 4.2 + (index % 5) * .82
    const x = 8.2 + Math.cos(angle) * radius
    const y = 1.1 + (index % 4) * .46
    const z = 7.1 + Math.sin(angle) * radius
    fireflyBasePositions.set([x, y, z], index * 3)
    fireflyPositions.set([x, y, z], index * 3)
  }
  const fireflyGeometry = new THREE.BufferGeometry()
  fireflyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(fireflyPositions, 3))
  const fireflyMaterial = new THREE.PointsMaterial({
    color: '#f5d99e',
    size: 2.1,
    transparent: true,
    opacity: .08,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: false
  })
  const fireflies = new THREE.Points(fireflyGeometry, fireflyMaterial)
  fireflies.name = 'Subtle garden fireflies'
  architecture.add(fireflies)

  return {
    architecture,
    materials,
    water,
    palms,
    ripples,
    fireflies,
    fireflyBasePositions
  }
}

const CAMERA_PATHS = {
  desktop: {
    position: new THREE.CatmullRomCurve3([
      new THREE.Vector3(22, 12, 25),
      new THREE.Vector3(19, 9, 22),
      new THREE.Vector3(14, 7.2, 16),
      new THREE.Vector3(7, 16, 14)
    ], false, 'centripetal'),
    target: new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.4, 0),
      new THREE.Vector3(.4, 1.4, 1),
      new THREE.Vector3(1, 1.25, 2.1),
      new THREE.Vector3(0, .2, 0)
    ], false, 'centripetal')
  },
  mobile: {
    position: new THREE.CatmullRomCurve3([
      new THREE.Vector3(29, 18, 33),
      new THREE.Vector3(25, 14, 29),
      new THREE.Vector3(20, 11, 23),
      new THREE.Vector3(13, 20, 22)
    ], false, 'centripetal'),
    target: new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.7, .2),
      new THREE.Vector3(.3, 1.6, 1.2),
      new THREE.Vector3(1, 1.5, 2.1),
      new THREE.Vector3(0, .2, 0)
    ], false, 'centripetal')
  }
}

function cameraPose(progress, smallScreen, positionTarget, lookTarget) {
  const path = smallScreen ? CAMERA_PATHS.mobile : CAMERA_PATHS.desktop
  const normalizedProgress = clamp(progress)
  path.position.getPoint(normalizedProgress, positionTarget)
  path.target.getPoint(normalizedProgress, lookTarget)
}
export default function VillaHeroScene({ night = false, scrollProgress = 0 }) {
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const nightRef = useRef(night)
  const progressRef = useRef(scrollProgress)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => { nightRef.current = night }, [night])
  useEffect(() => {
    if (typeof scrollProgress === 'number') {
      progressRef.current = scrollProgress
      return undefined
    }

    progressRef.current = scrollProgress.get()
    return scrollProgress.on('change', value => {
      progressRef.current = value
    })
  }, [scrollProgress])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined

    let renderer
    let frame = 0
    let resizeObserver
    let visibilityObserver
    let visible = true
    let disposed = false
    let pointerMoveHandler = null
    let pointerLeaveHandler = null
    let villaWater = null
    let villaWaterBase = null
    let palmCrowns = []
    let resizeHandler = null
    let visibilityHandler = null
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 }
    const clock = new THREE.Clock()

    try {
      const scene = new THREE.Scene()
      scene.background = new THREE.Color('#b9c1b4')
      scene.fog = new THREE.FogExp2('#b9c1b4', .008)
      const smallScreen = window.matchMedia('(max-width: 700px)').matches
      const camera = new THREE.PerspectiveCamera(smallScreen ? 44 : 34, 1, .1, 180)
      camera.position.set(22, 12, 25)
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !smallScreen,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen ? 1.15 : 1.5))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight, false)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.12
      renderer.setClearColor(0x000000, 0)
      renderer.domElement.setAttribute('aria-hidden', 'true')
      renderer.domElement.className = 'villa-hero-webgl'
      mount.appendChild(renderer.domElement)

      const hemisphere = new THREE.HemisphereLight('#f8f1df', '#53634f', 2.2)
      scene.add(hemisphere)
      const sun = new THREE.DirectionalLight('#fff0d7', 3.15)
      sun.position.set(-10, 17, 12)
      sun.castShadow = true
      sun.shadow.mapSize.set(smallScreen ? 512 : 1024, smallScreen ? 512 : 1024)
      sun.shadow.camera.left = -28
      sun.shadow.camera.right = 28
      sun.shadow.camera.top = 28
      sun.shadow.camera.bottom = -28
      sun.shadow.bias = -.00025
      scene.add(sun)

      const ambient = new THREE.AmbientLight('#f4e9d6', .28)
      scene.add(ambient)
      const coolFill = new THREE.DirectionalLight('#c8d9d5', .62)
      coolFill.position.set(16, 9, -12)
      scene.add(coolFill)
      const gardenBounce = new THREE.PointLight('#d6a875', .85, 25, 2)
      gardenBounce.position.set(10, 3.2, 8)
      scene.add(gardenBounce)
      const interiorGlow = new THREE.PointLight('#f4c98b', 3.2, 18, 2)
      interiorGlow.position.set(1.2, 2.3, 2.45)
      scene.add(interiorGlow)

      const {
        architecture, water, palms, ripples, fireflies, fireflyBasePositions
      } = createArchitecture(scene)
      const gltfLoader = new GLTFLoader()
      gltfLoader.load('/models/haven-original-villa.gltf', gltf => {
        if (disposed) {
          gltf.scene.traverse(object => {
            object.geometry?.dispose()
            if (object.material) {
              const materials = Array.isArray(object.material) ? object.material : [object.material]
              materials.forEach(material => material.dispose())
            }
          })
          return
        }
        architecture.visible = false
        water.visible = false
        ripples.forEach(ripple => { ripple.visible = false })
        gltf.scene.name = 'HAVEN original Blender villa'
        palmCrowns = []
        villaWater = null
        gltf.scene.traverse(object => {
          if (object.isMesh) {
            object.castShadow = true
            object.receiveShadow = true
            const surfaceMaterials = Array.isArray(object.material) ? object.material : [object.material]
            surfaceMaterials.forEach(addArchitecturalSurfaceDetail)
            if (object.name === 'Reflecting pool water') {
              villaWater = object
              villaWaterBase = object.geometry.attributes.position.array.slice()
            }
          }
          if (object.name.startsWith('Palm Crown')) {
            palmCrowns.push({ object, phase: palmCrowns.length * .83, base: object.rotation.z })
          }
        })
        scene.add(gltf.scene)
      }, undefined, error => {
        console.warn('HAVEN Blender model unavailable; using procedural hero fallback.', error)
      })
      const waterPositions = water.geometry.attributes.position
      const baseWater = waterPositions.array.slice()
      const fireflyPositions = fireflies.geometry.attributes.position
      let waterAccumulator = 0

      const desiredTarget = new THREE.Vector3(0, 1.4, 0)
      const desiredPosition = new THREE.Vector3(22, 12, 25)
      const currentTarget = desiredTarget.clone()
      const currentPosition = desiredPosition.clone()
      let elapsedTime = 0

      const resize = () => {
        if (disposed) return
        const width = Math.max(1, mount.clientWidth || window.innerWidth)
        const height = Math.max(1, mount.clientHeight || window.innerHeight)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setSize(width, height, false)
      }
      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(mount)
      } else {
        resizeHandler = resize
        window.addEventListener('resize', resizeHandler)
      }
      resize()

      const pointerTarget = mount.parentElement || mount
      pointerMoveHandler = event => {
        if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) return
        const rect = pointerTarget.getBoundingClientRect()
        pointer.targetX = clamp((event.clientX - rect.left) / Math.max(rect.width, 1) - .5, -.5, .5)
        pointer.targetY = clamp((event.clientY - rect.top) / Math.max(rect.height, 1) - .5, -.5, .5)
      }
      pointerLeaveHandler = () => { pointer.targetX = 0; pointer.targetY = 0 }
      pointerTarget.addEventListener('pointermove', pointerMoveHandler, { passive: true })
      pointerTarget.addEventListener('pointerleave', pointerLeaveHandler)

      const render = () => {
        frame = 0
        if (disposed || !visible || document.hidden) return

        const delta = Math.min(clock.getDelta(), .05)
        elapsedTime += delta
        const elapsed = elapsedTime
        cameraPose(
          reduceMotion ? 0 : progressRef.current,
          smallScreen,
          desiredPosition,
          desiredTarget
        )
        const pointerAlpha = 1 - Math.exp(-delta * 4.5)
        pointer.x = mix(pointer.x, pointer.targetX, pointerAlpha)
        pointer.y = mix(pointer.y, pointer.targetY, pointerAlpha)

        const drift = reduceMotion ? 0 : Math.sin(elapsed * .16) * .28
        currentPosition.set(
          desiredPosition.x + pointer.x * 1.15 + drift,
          desiredPosition.y - pointer.y * .65 + (reduceMotion ? 0 : Math.sin(elapsed * .22) * .12),
          desiredPosition.z + pointer.x * -.85
        )
        const cameraAlpha = 1 - Math.exp(-delta * (reduceMotion ? 14 : 4.6))
        const targetAlpha = 1 - Math.exp(-delta * (reduceMotion ? 14 : 5.4))
        camera.position.lerp(currentPosition, cameraAlpha)
        currentTarget.lerp(desiredTarget, targetAlpha)
        camera.lookAt(currentTarget)

        // A brief architectural lift-in gives the opening scene a deliberate reveal.
        const reveal = reduceMotion ? 1 : clamp(elapsed / 1.7)
        const revealEase = 1 - Math.pow(1 - reveal, 3)
        architecture.position.y = -.42 * (1 - revealEase)
        architecture.scale.y = .94 + .06 * revealEase

        if (villaWater && villaWaterBase && !reduceMotion && elapsedTime % (1 / 30) < delta) {
          const positions = villaWater.geometry.attributes.position
          for (let index = 0; index < positions.array.length; index += 3) {
            const x = villaWaterBase[index]
            const z = villaWaterBase[index + 2]
            positions.array[index + 1] = villaWaterBase[index + 1]
              + .025 * Math.sin(x * 1.7 + elapsed * .9)
              + .014 * Math.cos(z * 2.1 - elapsed * .7)
          }
          positions.needsUpdate = true
          villaWater.geometry.computeVertexNormals()
        }
        if (!reduceMotion) {
          palmCrowns.forEach(({ object, phase, base }) => {
            object.rotation.z = base + Math.sin(elapsed * .28 + phase) * .018
            object.rotation.y = Math.cos(elapsed * .22 + phase) * .025
          })
        }
        const nightScene = nightRef.current
        const fogColor = nightScene ? '#15231c' : '#b9c1b4'
        scene.background.set(fogColor)
        scene.fog.color.set(fogColor)
        hemisphere.intensity = nightScene ? .58 : 2.2
        hemisphere.color.set(nightScene ? '#8d9a91' : '#f8f1df')
        sun.intensity = nightScene ? .92 : 3.15
        sun.color.set(nightScene ? '#d4ad78' : '#fff0d7')
        ambient.intensity = nightScene ? .42 : .28
        coolFill.intensity = nightScene ? .22 : .62
        gardenBounce.intensity = nightScene ? 1.7 : .55
        interiorGlow.intensity = nightScene ? 5.2 : 2.1

        if (!reduceMotion) {
          // Update the water mesh at 30Hz; camera and the rest of the scene remain fluid.
          waterAccumulator += delta
          if (waterAccumulator >= 1 / 30) {
            const positions = waterPositions.array
            for (let index = 0; index < positions.length; index += 3) {
              const x = baseWater[index]
              const z = baseWater[index + 2]
              positions[index + 1] = .035 * Math.sin(x * .7 + elapsed * .8) + .022 * Math.cos(z * 1.05 - elapsed * .65)
            }
            waterPositions.needsUpdate = true
            water.geometry.computeVertexNormals()
            waterAccumulator = 0
          }

          palms.forEach(palm => {
            palm.userData.crown.rotation.y = Math.sin(elapsed * .24 + palm.userData.phase) * .07
            palm.userData.crown.rotation.z = Math.sin(elapsed * .31 + palm.userData.phase) * .025
          })

          for (let index = 0; index < ripples.length; index += 1) {
            const ripple = ripples[index]
            const wave = (elapsed * .19 + ripple.userData.phase) % 1
            const scale = .34 + wave * 1.25
            ripple.scale.set(scale, scale, scale)
            ripple.material.opacity = (nightRef.current ? .2 : .09) * (1 - wave)
          }

          const particles = fireflyPositions.array
          for (let index = 0; index < fireflyBasePositions.length; index += 3) {
            const particle = index / 3
            particles[index] = fireflyBasePositions[index] + Math.sin(elapsed * .34 + particle) * .24
            particles[index + 1] = fireflyBasePositions[index + 1] + Math.sin(elapsed * .72 + particle * .7) * .2
            particles[index + 2] = fireflyBasePositions[index + 2] + Math.cos(elapsed * .3 + particle) * .22
          }
          fireflyPositions.needsUpdate = true
        }

        fireflies.material.opacity = nightRef.current ? .72 : .07

        renderer.render(scene, camera)
        frame = window.requestAnimationFrame(render)
      }

      const startRender = () => {
        if (!disposed && visible && !document.hidden && !frame) {
          frame = window.requestAnimationFrame(render)
        }
      }
      const stopRender = () => {
        if (frame) window.cancelAnimationFrame(frame)
        frame = 0
      }
      visibilityObserver = 'IntersectionObserver' in window
        ? new IntersectionObserver(entries => {
            visible = entries.some(entry => entry.isIntersecting)
            if (visible) startRender()
            else stopRender()
          }, { threshold: 0 })
        : null
      visibilityObserver?.observe(mount)
      visibilityHandler = () => {
        if (document.hidden) stopRender()
        else startRender()
      }
      document.addEventListener('visibilitychange', visibilityHandler)

      sceneRef.current = { scene, renderer, camera }
      setReady(true)
      startRender()
    } catch (error) {
      renderer?.dispose()
      setReady(false)
      setFailed(true)
    }

    return () => {
      disposed = true
      window.cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      visibilityObserver?.disconnect()
      const pointerTarget = mount.parentElement || mount
      if (pointerMoveHandler) pointerTarget.removeEventListener('pointermove', pointerMoveHandler)
      if (pointerLeaveHandler) pointerTarget.removeEventListener('pointerleave', pointerLeaveHandler)
      if (resizeHandler) window.removeEventListener('resize', resizeHandler)
      if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler)
      if (sceneRef.current?.scene) {
        sceneRef.current.scene.traverse(object => {
          object.geometry?.dispose()
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material]
            materials.forEach(material => material.dispose())
          }
        })
      }
      renderer?.dispose()
      if (renderer?.domElement && mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
      sceneRef.current = null
    }
  }, [])

  const sceneClass = failed ? 'villa-hero-scene is-fallback' : ready ? 'villa-hero-scene is-ready' : 'villa-hero-scene'
  return <div className={sceneClass}>
    <img className="villa-hero-fallback" src="/images/villa-exterior.webp" alt="Architectural concept of a contemporary tropical villa with a pool and planted garden"/>
    <div className="villa-hero-canvas" ref={mountRef}/>
    <span className="villa-hero-concept-note">REAL-TIME 3D CONCEPT · VISUALISATION ONLY</span>
  </div>
}
