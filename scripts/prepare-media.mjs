import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const assets = [
  {
    directory: 'media-assets/haven-stone-residence.mp4.b64.parts',
    output: 'public/videos/haven-stone-residence.mp4',
    sha256: 'cf603dc99ba2bf1af7348e0da1d32d5265b7e560a899979647a581a77b4a000f'
  },
  {
    directory: 'media-assets/haven-stone-residence-hero.webp.b64.parts',
    output: 'public/images/haven-stone-residence-hero.webp',
    sha256: 'a3c394553cc5000a6846b82462d5407f857585c319e86c9e7ac51774116c6c28'
  }
]

for (const asset of assets) {
  const names = (await readdir(asset.directory)).filter(name => name.startsWith('part_')).sort()
  if (!names.length) throw new Error(`Missing media source chunks: ${asset.directory}`)

  const encoded = (await Promise.all(
    names.map(name => readFile(path.join(asset.directory, name), 'utf8'))
  )).join('').replace(/\s+/g, '')

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error(`Invalid base64 media source: ${asset.directory}`)
  }

  const bytes = Buffer.from(encoded, 'base64')
  if (bytes.toString('base64') !== encoded) {
    throw new Error(`Incomplete/corrupt base64 media source: ${asset.directory}`)
  }

  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (sha256 !== asset.sha256) {
    throw new Error(`Media checksum mismatch for ${asset.output}: ${sha256}`)
  }

  await mkdir(path.dirname(asset.output), { recursive: true })
  await writeFile(asset.output, bytes)
  console.log(`Prepared ${asset.output} (${bytes.length} bytes)`)
}
