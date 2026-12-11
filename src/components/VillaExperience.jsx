import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RotateCcw, Sun, Moon, Move3D } from 'lucide-react'
import gsap from 'gsap'

function addArchitecturalSurfaceDetail(material) {
  if (!material?.isMeshStandardMaterial || material.transparent) return
  const name = (material.name || '').toLowerCase()
  const isTimber = name.includes('teak') || name.includes('wood')
  const isConcrete = name.includes('concrete')
  const scale = isTimber ? 3.8 : isConcrete ? 2.4 : name.includes('foliage') ? 4.6 : 5.2
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      '#include <common>\nvarying vec3 vHavenWorldPosition;'
    )
    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvHavenWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;'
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
  ? 'float havenWoodGrain = 0.5 + 0.5 * sin(vHavenWorldPosition.x * 13.0 + havenSurfaceNoise * 3.2);\ndiffuseColor.rgb *= mix(0.89, 1.09, havenWoodGrain);'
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

function createVillaScene(scene) {
  const materials = {
    ground: new THREE.MeshStandardMaterial({ color: '#8b927a', roughness: 1 }),
    stone: new THREE.MeshStandardMaterial({ color: '#d9d2c1', roughness: .92 }),
    plaster: new THREE.MeshStandardMaterial({ color: '#e8e3d7', roughness: .86 }),
    timber: new THREE.MeshStandardMaterial({ color: '#78553b', roughness: .72 }),
    darkTimber: new THREE.MeshStandardMaterial({ color: '#3d4035', roughness: .8 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#78979a', roughness: .16, metalness: .08, transparent: true, opacity: .7 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#5d9fa0', roughness: .14, metalness: .12, transparent: true, opacity: .88 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#4d6849', roughness: 1 }),
    leafLight: new THREE.MeshStandardMaterial({ color: '#78916b', roughness: 1 }),
    warm: new THREE.MeshStandardMaterial({ color: '#d3b77f', roughness: .65 }),
    dark: new THREE.MeshStandardMaterial({ color: '#28362d', roughness: .8 })
  }

  const addBox = (name, size, position, material, castShadow = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
    mesh.name = name
    mesh.position.set(...position)
    mesh.castShadow = castShadow
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }

  const addCylinder = (name, radiusTop, radiusBottom, height, position, material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 10), material)
    mesh.name = name
    mesh.position.set(...position)
    mesh.castShadow = true
    scene.add(mesh)
    return mesh
  }

  const addPalm = (x, z, height, spread = 1) => {
    const trunk = addCylinder('Palm trunk', .12, .2, height, [x, height / 2, z], materials.timber)
    trunk.rotation.z = (x % 2 ? -.08 : .08)
    const crownY = height
    for (let i = 0; i < 7; i += 1) {
      const angle = (Math.PI * 2 * i) / 7
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(.28 * spread, 2.2 * spread, 5),
        i % 2 ? materials.leaf : materials.leafLight
      )
      leaf.position.set(x + Math.cos(angle) * .82 * spread, crownY - .08, z + Math.sin(angle) * .82 * spread)
      leaf.rotation.z = -Math.cos(angle) * .9
      leaf.rotation.x = Math.sin(angle) * .9
      leaf.castShadow = true
      scene.add(leaf)
    }
  }

  // Landscape plinth, path and reflecting pool.
  addBox('Landscape ground', [34, .25, 28], [0, -.18, 1], materials.ground, false)
  addBox('Villa foundation', [12.5, .38, 8.2], [0, .1, 0], materials.stone)
  addBox('Front terrace', [12, .18, 3.4], [0, .28, 5.5], materials.timber)
  addBox('Pool basin', [7.2, .3, 4.2], [8.4, .05, 5.8], materials.dark)
  addBox('Pool water', [6.9, .045, 3.9], [8.4, .24, 5.8], materials.water, false)
  addBox('Pool coping front', [7.5, .16, .18], [8.4, .31, 7.92], materials.stone)
  addBox('Pool coping back', [7.5, .16, .18], [8.4, .31, 3.68], materials.stone)
  addBox('Pool coping left', [.18, .16, 4.2], [4.65, .31, 5.8], materials.stone)
  addBox('Pool coping right', [.18, .16, 4.2], [12.15, .31, 5.8], materials.stone)

  // Main villa volume and roof planes.
  addBox('Main villa volume', [11.4, 3.2, 6.8], [0, 1.98, -.3], materials.plaster)
  addBox('Rear timber screen', [5.6, 2.7, .18], [-2.8, 2.0, -3.76], materials.timber)
  addBox('Upper private wing', [6.5, 2.2, 5.4], [-1.7, 4.55, -.65], materials.plaster)
  addBox('Flat roof', [12.2, .28, 7.4], [0, 3.72, -.3], materials.darkTimber)
  addBox('Upper roof', [7.2, .24, 5.95], [-1.7, 5.78, -.65], materials.darkTimber)
  addBox('Upper balcony', [7.2, .18, 1.45], [-1.7, 3.55, 2.65], materials.stone)
  addBox('Balcony fascia', [7.2, .24, .12], [-1.7, 3.48, 3.34], materials.timber)

  // Garden-facing glazing and slim structural posts.
  addBox('Living room glass', [6.8, 2.35, .08], [1.5, 1.88, 3.15], materials.glass, false)
  for (const x of [-4.9, -2.9, -.7, 1.6, 4.9]) {
    addBox('Terrace column', [.16, 2.85, .16], [x, 1.78, 3.22], materials.darkTimber)
  }
  addBox('Glazing header', [10.4, .18, .22], [0, 3.28, 3.16], materials.timber)
  addBox('Upper balcony glazing', [6.4, 1.0, .08], [-1.7, 4.25, 3.38], materials.glass, false)
  for (let x = -4.5; x <= 4.5; x += 1.5) {
    addBox('Vertical timber fins', [.09, 2.4, .12], [x, 2.0, -3.9], materials.warm)
  }

  // Entry steps and garden stepping stones.
  for (let i = 0; i < 4; i += 1) {
    addBox('Entry step', [3.4, .13, .48], [0, .16 + i * .12, 3.8 + i * .5], materials.stone)
  }
  for (let i = 0; i < 7; i += 1) {
    addBox('Garden paver', [1.1, .08, .7], [1.8 + (i % 2) * .16, -.01, 8.1 + i * 1.05], materials.stone, false)
  }

  // Tropical planting around the terrace and pool.
  addPalm(-10, -6, 5.6, 1.1)
  addPalm(-8, 8, 5.1, .9)
  addPalm(13.2, -5.5, 6.2, 1.05)
  addPalm(14, 10, 5.4, .95)
  addPalm(-12, 3, 4.8, .85)
  for (let i = 0; i < 14; i += 1) {
    const x = -10 + (i % 7) * 3.2
    const z = i < 7 ? -7.3 : 10.3
    const bush = new THREE.Mesh(new THREE.SphereGeometry(.58 + (i % 3) * .12, 9, 7), i % 2 ? materials.leaf : materials.leafLight)
    bush.position.set(x, .35, z)
    bush.scale.y = .72
    bush.castShadow = true
    bush.receiveShadow = true
    scene.add(bush)
  }

  // Low garden bollards.
  for (const [x, z] of [[-6, 5], [4, 9], [11, 9], [-9, -1]]) {
    addCylinder('Garden light', .08, .1, .65, [x, .3, z], materials.warm)
  }

  return materials
}

export default function VillaExperience() {
  const mountRef = useRef(null)
  const stateRef = useRef({ controls: null, renderer: null, scene: null, hemisphere: null, directional: null, frame: 0, viewTweens: [] })
  const [error, setError] = useState('')
  const [evening, setEvening] = useState(false)
  const [autoRotate, setAutoRotate] = useState(false)
  const [viewpoint, setViewpoint] = useState('overview')
  const [ready, setReady] = useState(false)
  const cameraViews = {
    overview: { position: [28, 18, 31], target: [0, 2, -1] },
    pool: { position: [21, 12, 16], target: [8.5, 1, 6] },
    arrival: { position: [-21, 10, 16], target: [-1, 1.8, -1] },
    terrace: { position: [4, 9, 23], target: [1, 2, 1] }
  }

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined

    let renderer
    let observer
    let disposed = false
    let villaWater = null
    let villaWaterBase = null
    let palmCrowns = []
    const sceneClock = new THREE.Clock()
    try {
      const scene = new THREE.Scene()
      scene.background = new THREE.Color('#d9ded2')
      scene.fog = new THREE.Fog('#d9ded2', 28, 64)

      const camera = new THREE.PerspectiveCamera(38, 1, .1, 180)
      camera.position.set(28, 18, 31)

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65))
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      renderer.domElement.setAttribute('aria-label', 'Interactive 3D concept model of a contemporary tropical villa')
      renderer.domElement.setAttribute('role', 'img')
      renderer.domElement.tabIndex = 0
      renderer.domElement.setAttribute('aria-describedby', 'villa-3d-keyboard-help')
      mount.appendChild(renderer.domElement)

      scene.add(new THREE.HemisphereLight('#f7efdd', '#59634f', 2.05))
      const directional = new THREE.DirectionalLight('#fff1d7', 3.2)
      directional.position.set(-8, 15, 10)
      directional.castShadow = true
      directional.shadow.mapSize.set(1024, 1024)
      directional.shadow.camera.left = -24
      directional.shadow.camera.right = 24
      directional.shadow.camera.top = 24
      directional.shadow.camera.bottom = -24
      directional.shadow.bias = -.0002
      scene.add(directional)

      const hemisphere = scene.children.find(child => child.isHemisphereLight)
      const fallbackScene = new THREE.Group()
      createVillaScene(fallbackScene)
      scene.add(fallbackScene)
      const loader = new GLTFLoader()
      loader.load('/models/haven-original-villa.gltf', gltf => {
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
        fallbackScene.visible = false
        gltf.scene.name = 'HAVEN original Blender villa'
        palmCrowns = []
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
            palmCrowns.push({ object, phase: palmCrowns.length * .83, base: object.rotation.x })
          }
        })
        scene.add(gltf.scene)
      }, undefined, loadError => {
        console.warn('HAVEN Blender model unavailable; using procedural explorer fallback.', loadError)
      })

      const controls = new OrbitControls(camera, renderer.domElement)
      controls.target.set(0, 2.0, -1.0)
      controls.enableDamping = true
      controls.dampingFactor = .055
      controls.enablePan = true
      controls.minDistance = 10
      controls.maxDistance = 36
      controls.maxPolarAngle = Math.PI * .48
      controls.autoRotate = autoRotate
      controls.autoRotateSpeed = .45
      controls.listenToKeyEvents(renderer.domElement)
      controls.update()

      stateRef.current = { controls, renderer, scene, hemisphere, directional, frame: 0, viewTweens: [] }

      const resize = () => {
        const width = Math.max(1, mount.clientWidth)
        const height = Math.max(1, mount.clientHeight)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setSize(width, height, false)
      }
      observer = new ResizeObserver(resize)
      observer.observe(mount)
      resize()

      const animate = () => {
        stateRef.current.frame = requestAnimationFrame(animate)
        const elapsed = sceneClock.getElapsedTime()
        if (villaWater && villaWaterBase && elapsed % (1 / 30) < .04) {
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
        palmCrowns.forEach(({ object, phase, base }) => {
          object.rotation.z = base + Math.sin(elapsed * .28 + phase) * .018
          object.rotation.y = Math.cos(elapsed * .22 + phase) * .025
        })
        controls.update()
        renderer.render(scene, camera)
      }
      animate()
      setReady(true)

      return () => {
        disposed = true
        stateRef.current.viewTweens?.forEach(tween => tween.kill())
        cancelAnimationFrame(stateRef.current.frame)
        observer?.disconnect()
        controls.dispose()
        scene.traverse(object => {
          if (object.geometry) object.geometry.dispose()
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material]
            materials.forEach(material => material.dispose())
          }
        })
        renderer.dispose()
        if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
        setReady(false)
      }
    } catch (cause) {
      if (renderer?.domElement && mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
      renderer?.dispose()
      setError('Interactive 3D is unavailable in this browser. Please use the image gallery or property film instead.')
      return undefined
    }
  }, [])

  useEffect(() => {
    const { scene, hemisphere, directional } = stateRef.current
    if (!scene || !hemisphere || !directional) return
    const background = new THREE.Color(evening ? '#18251d' : '#d9ded2')
    const hemisphereColor = new THREE.Color(evening ? '#89968b' : '#f7efdd')
    const directionalColor = new THREE.Color(evening ? '#d9b989' : '#fff1d7')
    const tweens = [
      gsap.to(scene.background, { r: background.r, g: background.g, b: background.b, duration: 0.9, ease: 'power2.inOut' }),
      gsap.to(scene.fog.color, { r: background.r, g: background.g, b: background.b, duration: 0.9, ease: 'power2.inOut' }),
      gsap.to(hemisphere, { intensity: evening ? .55 : 2.05, duration: 0.9, ease: 'power2.inOut' }),
      gsap.to(hemisphere.color, { r: hemisphereColor.r, g: hemisphereColor.g, b: hemisphereColor.b, duration: 0.9, ease: 'power2.inOut' }),
      gsap.to(directional, { intensity: evening ? 1.15 : 3.2, duration: 0.9, ease: 'power2.inOut' }),
      gsap.to(directional.color, { r: directionalColor.r, g: directionalColor.g, b: directionalColor.b, duration: 0.9, ease: 'power2.inOut' })
    ]
    return () => tweens.forEach(tween => tween.kill())
  }, [evening, ready])

  useEffect(() => {
    const controls = stateRef.current.controls
    if (controls) controls.autoRotate = autoRotate
  }, [autoRotate, ready])

  const focusView = view => {
    const controls = stateRef.current.controls
    const preset = cameraViews[view]
    if (!controls || !preset) return

    stateRef.current.viewTweens?.forEach(tween => tween.kill())
    controls.autoRotate = false
    setAutoRotate(false)
    const positionTween = gsap.to(controls.object.position, {
      x: preset.position[0], y: preset.position[1], z: preset.position[2],
      duration: 1.15, ease: 'power3.inOut'
    })
    const targetTween = gsap.to(controls.target, {
      x: preset.target[0], y: preset.target[1], z: preset.target[2],
      duration: 1.15, ease: 'power3.inOut', onUpdate: () => controls.update()
    })
    stateRef.current.viewTweens = [positionTween, targetTween]
    setViewpoint(view)
  }

  const resetView = () => {
    const controls = stateRef.current.controls
    if (!controls) return
    stateRef.current.viewTweens?.forEach(tween => tween.kill())
    controls.reset()
    controls.target.set(0, 2.0, -1.0)
    controls.update()
    setViewpoint('overview')
  }

  return <div className="villa-3d-shell">
    <div className="villa-3d-canvas" ref={mountRef}>
      {!ready && !error && <div className="villa-3d-loading">Preparing the interactive villa model…</div>}
      {error && <div className="villa-3d-error" role="status">{error}</div>}
    </div>
    <div className="villa-3d-controls" role="group" aria-label="3D scene controls">
      <button type="button" onClick={() => focusView('overview')} aria-pressed={viewpoint === 'overview'} disabled={!ready || Boolean(error)}>OVERVIEW</button>
      <button type="button" onClick={() => focusView('pool')} aria-pressed={viewpoint === 'pool'} disabled={!ready || Boolean(error)}>POOL TERRACE</button>
      <button type="button" onClick={() => focusView('arrival')} aria-pressed={viewpoint === 'arrival'} disabled={!ready || Boolean(error)}>ARRIVAL</button>
      <button type="button" onClick={() => focusView('terrace')} aria-pressed={viewpoint === 'terrace'} disabled={!ready || Boolean(error)}>GARDEN TERRACE</button>
      <button type="button" onClick={() => setAutoRotate(value => !value)} aria-pressed={autoRotate} disabled={!ready || Boolean(error)}><Move3D size={15}/>{autoRotate ? 'PAUSE ROTATION' : 'AUTO ROTATE'}</button>
      <button type="button" onClick={resetView} disabled={!ready || Boolean(error)}><RotateCcw size={15}/> RESET VIEW</button>
      <button type="button" onClick={() => setEvening(value => !value)} aria-pressed={evening} disabled={!ready || Boolean(error)}>{evening ? <Sun size={15}/> : <Moon size={15}/>} {evening ? 'DAYLIGHT' : 'EVENING'}</button>
    </div>
    <p className="villa-3d-hint" id="villa-3d-keyboard-help">DRAG TO ROTATE · SCROLL TO ZOOM · RIGHT-DRAG TO PAN · FOCUS THE VIEWER AND USE ARROW KEYS TO PAN</p>
  </div>
}
