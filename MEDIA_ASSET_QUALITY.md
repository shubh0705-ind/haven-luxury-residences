# HAVEN media quality notes

## What was found

The current repository contains these media source files:

| Asset | Current file size |
|---|---:|
| `public/images/bedroom.webp` | 7.4 KB |
| `public/images/kitchen.webp` | 6.9 KB |
| `public/images/living-room.webp` | 19.4 KB |
| `public/images/pool-garden.webp` | 36.7 KB |
| `public/images/villa-exterior.webp` | 66.4 KB |
| `public/videos/haven-property-film.mp4` | 501.7 KB |
| `public/videos/haven-360-orbit-wide.mp4` | 318.4 KB |

The image and video source files are the primary quality constraint. A browser cannot restore details that were removed by low-resolution export or strong compression. These file sizes do not reveal the exact pixel dimensions, so inspect the original files before deciding on a final export profile.

## Display changes in the media-clarity review

- Removed scroll-driven transforms from the main editorial photo component, avoiding continuous resampling while the image moves.
- Removed automatic image enlargement on hover in the main photo, room and gallery components.
- Relaxed darkening filters on the experience and contact photographs.
- Changed the video player to respect the video's intrinsic dimensions and only scale down to fit the available viewport. It no longer stretches a smaller source to fill the full 1120px modal width.

## Recommended replacement assets

Replace the files in-place using the same filenames so existing page references continue to work:

- Still images: use the original camera/render output, ideally 2560 px or wider on the long edge, exported as WebP or AVIF at a visually inspected quality setting (typically 82–90). Keep an archival master outside the web export.
- Property film and orbit clip: use the original edit at 1920×1080 or higher, H.264 MP4, 24/30 fps, 8-bit 4:2:0, with a high-quality CRF export (roughly 18–21) and `+faststart` for progressive playback.
- Do not upscale a small existing file and treat it as a true quality improvement. Upscaling can enlarge pixels but cannot recreate the missing architectural detail.

## Final validation still required

After original media files are supplied, inspect their dimensions and visual quality, then test the site at desktop and mobile viewport sizes. Confirm both video clips are sharp at their intended display size and that large still images retain detail after cropping.
