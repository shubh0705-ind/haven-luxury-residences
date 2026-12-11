import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = new URL('../src/App.jsx', import.meta.url)
const hook = new URL('../src/animation/useCinematicScroll.js', import.meta.url)
const preloader = new URL('../src/components/Preloader.jsx', import.meta.url)
const explorer = new URL('../src/components/VillaExperience.jsx', import.meta.url)

test('cinematic story has dedicated architecture and gallery destinations', async () => {
  const source = await readFile(app, 'utf8')
  for (const id of ['architecture', 'gallery', '3d-tour', 'interiors', 'location', 'contact']) {
    assert.match(source, new RegExp(`id=["']${id}["']`), `Missing #${id} destination`)
    assert.match(source, new RegExp(`#${id}["']`), `Missing #${id} navigation link`)
  }
  assert.match(source, /AI-GENERATED ARCHITECTURAL CONCEPT IMAGERY/)
  assert.match(source, /onTouchStart/)
  assert.match(source, /ArrowRight/)
})

test('GSAP scroll integration is scoped, responsive and reduced-motion aware', async () => {
  const source = await readFile(hook, 'utf8')
  assert.match(source, /gsap\.registerPlugin\(ScrollTrigger\)/)
  assert.match(source, /gsap\.context/)
  assert.match(source, /context\.revert\(\)/)
  assert.match(source, /prefers-reduced-motion: reduce/)
  assert.match(source, /pin: viewport/)
  assert.match(source, /scrub: 0\.85/)
})

test('preloader has a bounded fallback and does not wait for the 3D model', async () => {
  const source = await readFile(preloader, 'utf8')
  assert.match(source, /1300/)
  assert.match(source, /poster\.decode\(\)/)
  assert.match(source, /onComplete\(false\)/)
  assert.doesNotMatch(source, /haven-original-villa\.gltf/)
})

test('3D explorer has exterior camera presets and tweened day/evening lighting', async () => {
  const source = await readFile(explorer, 'utf8')
  for (const preset of ['overview', 'pool', 'arrival', 'terrace']) assert.match(source, new RegExp(`${preset}:`))
  assert.match(source, /gsap\.to\(scene\.background/)
  assert.match(source, /gsap\.to\(controls\.object\.position/)
  assert.match(source, /OrbitControls/)
})
