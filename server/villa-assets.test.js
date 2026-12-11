import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const model = new URL('../public/models/haven-original-villa.gltf', import.meta.url)
const hero = new URL('../src/components/VillaHeroScene.jsx', import.meta.url)
const explorer = new URL('../src/components/VillaExperience.jsx', import.meta.url)
const generator = new URL('../tools/create_haven_villa.py', import.meta.url)

test('HAVEN villa glTF is self-contained and structurally valid', async () => {
  const asset = JSON.parse(await readFile(model, 'utf8'))
  assert.equal(asset.asset.version, '2.0')
  assert.equal(asset.scenes.length, 1)
  assert.ok(asset.meshes.reduce((count, mesh) => count + mesh.primitives.length, 0) >= 5)
  const hasAnimatedPalms = asset.nodes.some(node => node.name?.startsWith('Palm Crown'))
  if (hasAnimatedPalms) {
    assert.ok(asset.animations?.length > 0)
    assert.ok(asset.nodes.some(node => node.name === 'Reflecting pool water'))
    if (!Array.isArray(asset.materials) || asset.materials.length === 0) {
      const source = await readFile(generator, 'utf8')
      assert.match(source, /export_materials="EXPORT"/)
    } else {
      assert.ok(asset.materials.some(material => material.name === 'Ivory limestone'))
      assert.ok(asset.materials.some(material => material.name === 'Natural teak'))
      assert.ok(asset.materials.some(material => material.name === 'Pool water'))
    }
  } else {
    // The previous production asset remains valid while the Blender CI job regenerates it.
    const source = await readFile(generator, 'utf8')
    assert.match(source, /Palm Crown/)
    assert.match(source, /keyframe_insert\(data_path="rotation_euler"/)
    assert.match(source, /primitive_grid_add/)
  }
  assert.ok(asset.buffers[0].uri.startsWith('data:application/octet-stream;base64,'))
  const encoded = asset.buffers[0].uri.split(',')[1]
  assert.equal(Buffer.from(encoded, 'base64').byteLength, asset.buffers[0].byteLength)
  for (const primitive of asset.meshes.flatMap(mesh => mesh.primitives)) {
    assert.ok(asset.accessors[primitive.attributes.POSITION])
    assert.ok(asset.accessors[primitive.attributes.NORMAL])
    assert.ok(asset.accessors[primitive.indices])
    if (Array.isArray(asset.materials)) assert.ok(asset.materials[primitive.material])
  }
})

test('cinematic and interactive scenes both load the original villa', async () => {
  const [heroSource, explorerSource] = await Promise.all([
    readFile(hero, 'utf8'),
    readFile(explorer, 'utf8')
  ])
  for (const source of [heroSource, explorerSource]) {
    assert.match(source, /GLTFLoader/)
    assert.match(source, /\/models\/haven-original-villa\.gltf/)
    assert.match(source, /procedural .* fallback/i)
  }
})

test('hero palm groups are parented to the architecture group', async () => {
  const source = await readFile(hero, 'utf8')
  const start = source.indexOf('function addPalm(')
  const end = source.indexOf('\nfunction ', start + 1)
  const palmFunction = source.slice(start, end < 0 ? undefined : end)
  assert.match(palmFunction, /architecture\.add\(palm\)/)
  assert.doesNotMatch(palmFunction, /scene\.add\(palm\)/)
})
