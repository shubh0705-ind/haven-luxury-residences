# HAVEN 3D villa development

The original architectural concept is authored in Blender with an editable scene, cinematic camera animation, tropical landscaping, limestone, concrete, teak, bronze glazing and reflecting pool. The Blender generator is `tools/create_haven_villa.py`.

## Web integration
- `public/models/haven-original-villa.gltf` is the compact web-ready architectural model.
- `VillaHeroScene.jsx` loads the model into the cinematic hero and keeps the procedural scene as a fallback.
- `VillaExperience.jsx` loads the same model into the OrbitControls explorer.
- GLTFLoader handles the uncompressed glTF asset; no mesh decoder is required.

## Regenerate Blender exports
Run `blender -b --python tools/create_haven_villa.py`, then optimize the exported GLB with `gltf-transform optimize public/models/haven-original-villa.glb /tmp/haven-optimized.glb --compress meshopt` if you are preparing a GLB deployment asset.

The dimensions and room layout are illustrative visual-design dimensions, not survey data or construction documentation.
