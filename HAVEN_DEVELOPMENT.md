# HAVEN 3D villa development

The original architectural concept is authored in Blender with an editable scene, cinematic camera animation, tropical landscaping, limestone, concrete, teak, bronze glazing and reflecting pool. The Blender generator is `tools/create_haven_villa.py`.

## Web integration
- `public/models/haven-original-villa.gltf` is the self-contained web-ready glTF consumed by Three.js. The Blender generator creates this file directly by embedding its exported binary buffer.
- `VillaHeroScene.jsx` loads the model into the cinematic hero and keeps the procedural scene as a fallback.
- `VillaExperience.jsx` loads the same model into the OrbitControls explorer.
- GLTFLoader handles the uncompressed glTF asset; no mesh decoder is required.

## Regenerate Blender exports
Run `blender -b --python tools/create_haven_villa.py`. It creates the editable `.blend`, cinematic PNG render, `.glb` archive and self-contained `.gltf` used by the site. The `.gltf` is generated from the Blender export and embeds its binary buffer so Vercel serves it as one file.

The dimensions and room layout are illustrative visual-design dimensions, not survey data or construction documentation.
