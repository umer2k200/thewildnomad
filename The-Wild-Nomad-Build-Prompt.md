# Build The Wild Nomad

Act as the creative director, interaction designer and senior full-stack developer for my personal motorcycle travel website. Work in the connected project and implement the site. Inspect the existing files, assets, package manager and project instructions first. Preserve unrelated work. If the repository is empty, initialize it. Give me a short plan, then start coding in the same turn. Continue through implementation, testing and visual refinement. A design description or a homepage alone is incomplete.

## 1. The experience I want

I'm Muhammad Umer Zeeshan, a software engineer and motorcycle traveller from Pakistan. I ride a 2015 Suzuki GS 150. My website is called **The Wild Nomad**. Its tagline is **“In search of roads worth remembering.”** Wild Nomad is also my travel app. Keep the website personal and let the app help readers plan a similar trip.

Build an interactive documentary that grows every time I ride. A visitor arriving from an Instagram reel should be able to find the road they just saw, experience that part of my trip, understand what it took to get there and open the relevant trip in Wild Nomad. Someone who only wants the route or costs should reach them immediately.

The defining interaction is **one ride, two ways to explore it**. Scroll through my story and watch the route unfold across the mountains. Pick a stop on that route and return to the exact photograph, clip or paragraph from that moment. Keep this connection intact on mobile, when sharing a link and when returning from another page.

This release is for one author. Keep public reading open. Include a private publishing area for me. Leave public accounts, subscriptions, travel bookings, community feeds and a portfolio builder for other travellers out of this release.

## 2. Art direction

Think of a printed motorcycle expedition journal brought to life on a topographic map. Give Pakistan's mountains, roads, weather, people and my bike most of the screen. Use restraint with interface elements.

- Use charcoal #121212 for the background, warm ivory #F2EFEA for text, muted stone #A8A29B for secondary information and burnt orange #D9642C for the travelled route, selected states and important actions. Check contrast, especially on photos and orange buttons.
- Use a bold, condensed display typeface such as Barlow Condensed, a readable body face such as Inter and a small monospaced face such as IBM Plex Mono for distances, dates and map labels. Load only the weights needed. Use fluid type, generous margins and comfortable article widths.
- Establish a recognizable visual signature. A thin burnt-orange line appears as an underline on the cover, becomes the route on the map and marks the current chapter as the visitor reads. Use fine contour lines and restrained film grain where they add depth.
- Alternate wide landscape photography with quiet editorial layouts and intimate details of the bike. Let the image dictate the crop. Support custom focal points for portrait screens. Preserve natural color and shadow detail.
- Keep the interface free of generic startup sections, bright gradients, glass cards, glowing borders, oversized pill buttons, repetitive equal-sized tiles and decorative counters. Avoid a spinning globe or a mandatory loading sequence.
- Write short, personal, first-person copy in plain English. Use concrete details when supplied. Avoid generic travel slogans and invented memories.

### Opening sequence

1. Start immediately on a full-viewport mountain road. Place the motorcycle on the right third if the available composition allows it. Leave the lower left for the headline. Keep the road and distant peaks visible on phones. A still poster should look finished before any video or 3D loads.
   If the right assets are available, enhance the cover with a subtle 3D camera move past the stationary GS 150 toward the mountains. Match perspective, light and ground contact. Keep a static fallback for low-power devices.
2. Show a compact wordmark at top left, simple navigation and an optional sound toggle at top right. Use the tagline once as the main headline, with a deliberate line break before “worth remembering.” Add a quiet byline, “Motorcycle journeys through Pakistan by Muhammad Umer Zeeshan.”
3. Give the visitor two clear actions, **Explore the map** and **View expeditions**. If suitable footage exists, use a short muted loop. Offer wind, engine or recorded ambience only after an explicit choice. Hide the audio control when no audio exists.
4. On the first scroll, let the landscape give way to relief contours. Draw the featured route across the terrain. Reveal the expedition title where the line reaches the first chapter. Keep the transition brief, reversible and skippable. Native scrolling and both actions must work throughout.
5. Below the map, feature one expedition with a large photograph, one excerpt from the journal, a glimpse of the GS 150 and a compact strip of verified ride statistics. End with a simple personal footer and configured links. Give each section a different composition.

Use **Map**, **Expeditions**, **My Journey**, **Garage** and **Stories** as the main navigation. Make **Stats** and **Bucket List** easy to discover from My Journey, the menu and the footer. Collapse navigation cleanly on small screens.

## 3. Pages and behavior

### Interactive 3D map · /map

- Start over Pakistan and frame the available rides. Use MapLibre GL JS with a real elevation source for terrain, hillshade, restrained labels, attribution, and pitch and bearing controls. A tilted flat image does not satisfy the 3D requirement.
- Render each published ride from its public GeoJSON geometry. Let visitors pan, zoom, rotate, tilt, reset, switch to 2D and filter by year or region. Use a solid orange line for the selected ride, subdued lines for other rides and a distinct dashed or outlined treatment for future destinations. Include a small legend.
- Selecting a route opens a preview with cover, name, dates, distance when known and **Open expedition**. Selecting a stop reveals its relevant media and a link to the exact chapter. Provide the same destinations in a keyboard-accessible list.
- Add route replay with play, pause, restart, speed, seek and optional camera follow. Move a small direction-aware motorcycle marker by distance along the recorded line. Align the elevation profile and chapter markers with that same distance. Pause camera follow when the visitor moves the map. Never join breaks in a GPX track with imaginary roads.
- Use a collapsible side panel on desktop and a bottom sheet on mobile. Keep map attribution visible. An embedded map should never trap page scrolling. Preserve selection and filters in shareable URLs.

### Expeditions · /expeditions and /expeditions/[slug]

Create a photographic index with year and region filters. Give each expedition its own cinematic cover, short introduction, dates, motorcycle, known totals and an accessible jump menu for **Story**, **Route**, **Costs** and **Gallery**.

Use the 15-day northern ride through Hunza, Skardu and Khunjerab as the first featured example. “The Northern Expedition” is an editable working title. Do not infer the order of stops or assign events to specific days without records.

- Build ordered day chapters containing an optional route segment, location, text, stills, short videos, voiceover, captions, elevation, distance and personal notes. Support a small companion credit with permission. Omit empty fields.
- On wide screens, alternate full-width scenes with a reading column beside a sticky map. As chapters enter view, reveal the covered portion of the route and highlight the matching stop. On phones, use a compact route strip and an expandable map that returns to the same reading position.
- Support links like `/expeditions/northern-expedition#khunjerab`. Let **Share this moment** copy a stable link. Opening it must restore the chapter and map selection. Prevent scroll and map updates from triggering one another repeatedly.
- Include an optional photo and video lightbox, previous and next chapter controls, and a clear exit to the archive. Show expenses in PKR by fuel, stays, food and other costs. Separate my share from group totals. Label historical observations with the ride date.
- End with my closing note, related stories and the appropriate Wild Nomad action.

#### A signature scene to design around

Use my bridge footage as a reference for the rhythm of a short story. The ride is in motion. I notice a bridge, park the bike, film the bike and the drop below, then get back on and cross. Try the chapter title **“I was supposed to just cross it.”** Start with the moving POV, pause on the parked motorcycle, then bring the route line back into motion as the bike crosses. Let the visitor replay or skip it. Keep this scene independent until I supply its expedition and location. Use it as a demo storyboard if the clips are missing.

### My Journey · /journey

Build a personal introduction and a chronological timeline with year navigation. Show how my riding, motorcycle and approach to travel evolved. Use photographs, short reflections, milestone rides and links into the relevant expedition or garage entry. Undated memories belong in a separate section until dated. Link to lifetime stats and the bucket list.

### The Garage · /garage

Make my **2015 Suzuki GS 150** the subject of a studio-style feature. Use Three.js and React Three Fiber for an orbitable, zoomable GLB model with soft lighting, contact shadow, reset view and selectable hotspots. Each hotspot should open the matching photograph, modification, reason and related ride when available. Provide an equivalent parts list that works without the canvas.

Include touring gear, modifications, tyres, luggage, maintenance history, breakdown stories, mileage and ownership costs where documented. Connect garage events to the expeditions they affected. Distinguish odometer readings from distance recorded on published rides.

If the correct 3D model is missing, build a polished photographic viewer with accessible hotspots and implement the model loader. Document the Blender-to-GLB export and hotspot setup. Never present a generic motorcycle as my actual bike.

### Stories · /stories and /stories/[slug]

Create a magazine-style journal for personal essays, route guides, travel costs and motorcycle notes. Include category filters, readable article pages, captions, optional narration with transcript, related rides and a link back to the relevant map location. Support short standalone entries as well as long articles. Example draft topics include “My first ride to Khunjerab” and “What it cost to ride north for 15 days.” Keep unwritten stories as drafts.

### Statistics · /stats

Create an editorial record of my travels with a year selector, a cumulative distance chart, a map of visited places and links to the rides behind the figures. Include recorded kilometres, distinct days on the road, highest measured elevation, unique places, passes, camping nights, fuel, PKR expenses and companions where data permits.

Compute values from published records. Prefer a verified total over a computed estimate for the same trip. Define each calculation in the project documentation. Deduplicate places by stable ID and days by local date. Treat missing values as unknown. Show coverage when a metric is partial, such as “Fuel recorded for 2 of 5 rides.” Skip arbitrary percentages of Pakistan explored. Make charts readable without animation and provide text equivalents.

### Bucket List · /bucket-list

Give future destinations both map and list views. Include a short reason for wanting to visit and an optional target season. Let me mark a destination as visited by linking a completed expedition. Move it into the journey archive with its original note preserved. Keep planned routes out of completed statistics. Make exact future dates and private planning notes owner-only.

### Wild Nomad app connection

Store an optional verified trip link on each expedition. When present, show **Plan this trip in Wild Nomad**. If only a general app or store URL is configured, use **Explore Wild Nomad** instead. If no URL is supplied, hide the action. Support a web fallback for visitors without the app. Do not invent a URL scheme, store ID or live app integration. Keep app links configurable in one place.

## 4. Technical implementation

- Use Next.js App Router, strict TypeScript and Tailwind CSS. Use server-rendered HTML for public text, metadata and navigation. Isolate interactive maps, 3D viewers and animation in client components. Select compatible stable dependencies and commit a lockfile.
- Use GSAP with ScrollTrigger for chapter transitions and route reveals. Use Lenis only where it improves desktop scrolling. Keep one animation clock, clean up on navigation and preserve anchor links, focus, browser history and native touch behavior. Never smooth-scroll the map controls.
- Use MapLibre for geography and React Three Fiber for the motorcycle. Lazy-load heavy scenes near the viewport. Release inactive WebGL resources, cap pixel ratio, pause offscreen rendering and avoid running multiple heavy scenes on mobile.
- Use Supabase Postgres and Auth for structured content and owner access. Use Cloudflare R2 for media with server-authorized uploads. Keep credentials on the server where required. Use a private, single-owner CMS with Markdown editing, previews and structured media blocks. Support trusted local MDX for curated content if useful. Never execute arbitrary uploaded code.
- Model expeditions, chapters, tracks, stops, places, media, expenses, stories, motorcycles, garage entries and bucket-list items with stable IDs and explicit relationships. Use shared data for every page. Store dates in a way that respects Asia/Karachi, distances in metres, elevation in metres and money in PKR. Use human-readable public slugs.
- Implement a protected /admin area with create, edit, reorder, preview, draft, publish and unpublish flows. I should be able to add a ride, import GPX, assign stops to chapters, upload photos, set cover crops, record costs and publish without changing code. Invalidate affected public views and statistics after publishing.
- Enforce owner-only writes and draft access on the server and with database row-level security. Validate uploads, sanitize content and generate safe public media derivatives. Keep original GPX and private media inaccessible publicly. Allow trimming or hiding sensitive locations, including home and overnight stops. Strip GPS metadata from published images. Only send sanitized route data to the browser.
- Provide migrations, seed data, an environment variable example and a local demo mode that runs without paid services or secrets. Keep demo data separate from production. Allow a local preview of authoring without weakening production authorization.

## 5. Real content and graceful fallbacks

Use any supplied photos, videos, GPX tracks, logos and bike assets first. Inventory them and document gaps. My other travel references include Kashmir, Ganga Choti, Pir Chinasi, Toli Peer, Taobat, Arang Kel and Shimshal. Treat these as editorial leads. Never fabricate my personal quotes, dates, road conditions, companions, route geometry or travel statistics.

Make the local demo visually complete with one featured expedition, at least three linked sample chapters, a second sample ride to test filters, a story, a garage entry and a future destination. Clearly mark illustrative content as demo material. Use original or appropriately licensed stand-ins, record credits and make replacement easy. Do not publish fixtures as my records. Show only verified content in production.

If terrain tiles are unavailable, preserve the route, chapter links and replay using a local projected vector view or an accessible 2D map. If WebGL fails, provide the route list and motorcycle gallery. If media is unavailable, use intentional typography and contour artwork. Never leave a blank canvas, broken image, dead control or endless loader. State clearly which live features still require assets or credentials.

## 6. Implementation order and acceptance

Build the project in working stages. Keep going after each stage unless there is a genuine blocker.

1. Establish the visual system, typed content model, demo fixtures, responsive navigation and homepage.
2. Finish the map and one expedition end to end. Verify the visitor can select a route, open a chapter, scrub the replay, share that moment and return to the same map selection.
3. Build My Journey, Garage, Stories, Stats, Bucket List and app links from the same records.
4. Complete the private editor, GPX processing, Supabase setup, R2 integration and privacy controls.
5. Inspect the rendered site and refine the typography, crops, transitions, content density and mobile behavior. Add public metadata, share previews, sitemap, canonical URLs and indexing exclusions for drafts, admin and demo content.

Test at 360, 390, 768, 1440 and 1920 pixels wide. Check touch, keyboard navigation, visible focus, reduced motion, high zoom, slow connections and WebGL failure. Keep audio off by default. Respect reduced motion with still images and instant map updates. Prioritize the hero poster, reserve media dimensions and avoid loading an entire expedition's videos upfront. Aim for LCP within 2.5 seconds, CLS below 0.1 and INP within 200 ms. Report measured results separately from targets.

Run lint, type checks, a production build and relevant automated tests. Cover GPX gaps, incomplete expenses, duplicate places, unpublished records, missing app links and unauthorized writes. Verify that publishing a sample ride updates every linked page and that unpublishing removes it. Capture desktop and mobile screenshots when browser tools are available. Fix failures you can reproduce. Report any checks that could not run.

Hand over working source code, setup commands, a README, an asset replacement checklist and a short guide for publishing my next trip. Tell me what works locally, what was tested and what needs my real media or service configuration. Leave external deployment and changes to live services for my explicit approval.
