# Local verification · 15 December 2026

Tested on Windows with Node 22.19, Next.js 16.5.1 and headless Chrome. No remote database, cloud bucket or deployment was modified.

| Check | Outcome |
| --- | --- |
| ESLint, strict TypeScript and optimized build | Passed |
| Node test suite | 7 passed |
| Playwright browser suite | 9 passed |
| Layout and responsive reading | 320, 360, 390, 768, 1440 and 1920 CSS pixels checked on 11 public URLs. No horizontal document overflow observed. |
| Zoom | 2× visual viewport at 768 CSS pixels checked on the cover, map, shared chapter and owner screen. This is a simulated pinch zoom. |
| Navigation | Tested keyboard skip focus, Escape, touch menu, phone route sheet, chapter selection, image viewer, copy, history and reload. |
| Map | Loaded actual MapLibre terrain. Tested rotation, tilt, reset, 2D and 3D, replay, speed, follow selection, seeking and year/region intersections. Simulated unavailable WebGL and verified the projection, stops and playback. |
| Resilience | Reduced motion, slow connection with blocked photographs, out-of-order filters and restored anchors checked. |
| Publishing | Created a demo record, previewed it, saved a draft, published and unpublished. Verified corresponding changes on the archive, map, statistics, timeline and detail page. Local automated drafts were archived after testing. |
| Uploads and privacy | Checked unsigned writes, an unreferenced private derivative, original GPX denial, upload sanitization, EXIF stripping, gap handling and exclusion zones. |
| Metadata | The optimized demo supplied noindex, blocking robots, a PNG share card, 404 for a draft, and a 403 session response. SITE_URL must be set for a real canonical origin. |

## Local timing sample

One run of tests/performance.mjs against the optimized local demo on loopback, without CPU or network throttling. A desktop Chrome process emulated both viewport sizes. The interaction probe switches the photograph, opens the menu and closes it with Escape.

| Signal | Target | 1440 × 900 | 390 × 844 |
| --- | ---: | ---: | ---: |
| Largest contentful paint | ≤ 2,500 ms | 820 ms | 256 ms |
| Initial layout shifts, summed | < 0.1 | 0.019 | 0.030 |
| Slowest sampled interaction | INP goal ≤ 200 ms | 72 ms | 40 ms |

The interaction durations are a short Event Timing sample. A field INP percentile and real-user Core Web Vitals require deployed traffic. The layout shift sum excludes recent user input and covers a short session. It is not a field percentile. The slow-connection test exercises the fallback separately from these numbers.

## Screenshots

| Page | Desktop | Phone |
| --- | --- | --- |
| Cover | [1440](screenshots/cover-1440.jpg) | [390](screenshots/cover-390.jpg) |
| Route replay | [1440](screenshots/map-1440.jpg) | [390](screenshots/map-390.jpg) |
| Khunjerab chapter | [1440](screenshots/expeditions-1440.jpg) | [390](screenshots/expeditions-390.jpg) |
| Garage | [1440](screenshots/garage-1440.jpg) | [390](screenshots/garage-390.jpg) |
| Statistics | [1440](screenshots/stats-1440.jpg) | [390](screenshots/stats-390.jpg) |

## Open checks before launch

Use actual devices, Safari and Firefox for a final pass. Exercise Supabase sign-in and RLS with owner and unrelated accounts, private R2 writes, host request limits and recording transcoding with FFmpeg. Verify the rig and hotspots on the authentic GLB. Check original ride logs, coordinates, permissions, media, store links and deep links. There was no supplied model, owner footage, app URL or service configuration for these checks.
