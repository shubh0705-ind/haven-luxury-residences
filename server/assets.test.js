import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const requiredAssets = [
  ['public/images/villa-exterior.webp', 'webp'],
  ['public/images/living-room.webp', 'webp'],
  ['public/images/kitchen.webp', 'webp'],
  ['public/images/bedroom.webp', 'webp'],
  ['public/images/pool-garden.webp', 'webp'],
  ['public/videos/haven-360-orbit-wide.mp4', 'mp4'],
  ['public/videos/haven-property-film.mp4', 'mp4']
]

test('all referenced images and video assets exist and have valid file signatures', async () => {
  for (const [relativePath, format] of requiredAssets) {
    const filePath = path.resolve(relativePath)
    const info = await stat(filePath)
    assert.ok(info.isFile(), relativePath + ' must be a file')
    assert.ok(info.size > 512, relativePath + ' must not be empty')
    const header = await readFile(filePath, { encoding: null, flag: 'r' })
    if (format === 'webp') {
      assert.equal(header.toString('ascii', 0, 4), 'RIFF', relativePath + ' must have a RIFF header')
      assert.equal(header.toString('ascii', 8, 12), 'WEBP', relativePath + ' must be a WebP image')
    } else {
      assert.equal(header.toString('ascii', 4, 8), 'ftyp', relativePath + ' must be an MP4 file')
    }
  }
})
