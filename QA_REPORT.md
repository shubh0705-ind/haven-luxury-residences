# HAVEN QA Report

**Test date:** 2026-12-08  
**Repository:** `shubh0705-ind/haven-luxury-residences`  
**Branch:** `main`  
**Verdict:** **Not ready for client launch**

## Executive summary

The React/Vite source now passes the production build in GitHub Actions. The deployed website is not yet functionally complete because the required image and video files are not present in the GitHub repository. The enquiry form is a front-end demonstration and does not send leads to a server.

## Test results

| Area | Result | Evidence |
|---|---|---|
| Dependency installation | PASS | GitHub Actions installed 70 packages |
| Production build | PASS | Vite 6.4.6 transformed 1,933 modules and built successfully |
| JSX/JavaScript syntax | PASS | `src/App.jsx`, `src/main.jsx`, and `vite.config.js` syntax-checked |
| In-page navigation targets | PASS | `#home`, `#villa`, `#interiors`, `#experiences`, `#gallery`, `#location`, and `#contact` exist |
| Required image assets in GitHub | FAIL | `public/images/` contains only its README; the five referenced WebP files are missing |
| Required video assets in GitHub | FAIL | `public/videos/` contains only its README; the orbit and property-film MP4 files are missing |
| Gallery/video visual runtime | BLOCKED | The UI references the missing local media, so image and video requests will return 404 until uploaded |
| Enquiry delivery | FAIL / NOT IMPLEMENTED | Submit handler only changes React state; there is no API, email or CRM request |
| Keyboard accessibility | NEEDS IMPROVEMENT | Clickable `PhotoFrame` is a `div` with button role/tab index but no Enter/Space handler; gallery tile images have no descriptive alt text |
| Browser/device E2E | NOT RUN | Build and source-level checks were performed; a live browser test is still required after assets are present |

## Defects to resolve before launch

### P0 — Restore the media bundle

Upload these files to the repository at the exact paths expected by the application:

**Images**
- `public/images/villa-exterior.webp`
- `public/images/living-room.webp`
- `public/images/kitchen.webp`
- `public/images/bedroom.webp`
- `public/images/pool-garden.webp`

**Videos**
- `public/videos/haven-360-orbit-wide.mp4`
- `public/videos/haven-property-film.mp4`

The V6 project archive contains the generated media. These binary files were not uploaded by the GitHub text-file integration.

### P1 — Connect the enquiry form

The current submit handler calls `setSubmitted(true)` only. Connect it to a secure server endpoint, CRM or email service; add server-side validation, spam protection and consent/privacy handling before receiving real enquiries.

### P2 — Accessibility and interaction polish

- Add Enter/Space keyboard activation to clickable `PhotoFrame` elements, or replace them with semantic buttons.
- Add descriptive `alt` text to gallery images.
- Add Escape-key close and sensible focus management to the modal dialogs.
- Test menu, galleries and video modal with keyboard and screen-reader navigation.

### P2 — Browser/device verification

After restoring media, run the site in desktop Chrome, mobile Chrome and Safari. Verify every image/video request returns HTTP 200, test the mobile menu and video playback, and submit a test enquiry against the connected backend.

## Build evidence

GitHub Actions workflow: [HAVEN CI](https://github.com/shubh0705-ind/haven-luxury-residences/actions)

The CI workflow currently checks dependency installation and `npm run build`. It is a build check, not a full browser end-to-end test.

## Asset and data accuracy

The villa imagery is AI-generated concept artwork, not verified photography of a completed property. Verify property dimensions, room counts, location and all marketing claims with the client before publication.
