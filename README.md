# The Wild Nomad

Umer Zeeshan’s motorcycle journal through Pakistan. Open a stop from the map, read the corresponding chapter, then copy a link back to that moment.

[Desktop cover](docs/screenshots/cover-1440.jpg) · [Mobile cover](docs/screenshots/cover-390.jpg) · [Publishing guide](docs/publishing.md) · [Asset checklist](docs/assets.md) · [Verification](docs/checks.md)

## Start locally

Use Node 22.13 or later and npm. The lockfile is included. In Windows PowerShell the following commands also work when script execution is restricted.

```powershell
npm.cmd ci
npm.cmd run dev -- --port 3210
```

On macOS or Linux use `npm` in place of `npm.cmd`. Open [the journal](http://127.0.0.1:3210/), [the map](http://127.0.0.1:3210/map), [a shared moment](http://127.0.0.1:3210/expeditions/northern-expedition#khunjerab) or [the editor](http://127.0.0.1:3210/admin).

No credentials are needed for development. Choose **Open local preview** at /admin. This is a disposable authoring environment for the local machine. The development server binds to loopback. Never tunnel or expose it. The local preview checks development mode, loopback host, matching request origin and a private session cookie. Treat anyone with access to that local process as an editor.

The demo reads `lib/demo.ts` until its first save. Subsequent edits go to `.local/journal.json`. To return to fresh fixtures, stop the server and rename that file to keep a backup. Never commit .local or import its contents into a live database. Demo media and generated GPS traces are illustrative. The archive, chart and dates are examples. The owner, motorcycle model, 15-day duration and named northern destinations come from the brief. The sample chapter order carries no historical meaning.

## Running checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

With a fresh demo server at port 3210 and Google Chrome installed, run `npm.cmd run test:browser`. Set BROWSER_CHANNEL to msedge to use Edge. The browser suite writes synthetic files, creates a temporary test ride and leaves it unpublished. Use a clean demo. It checks responsive layouts and writes images in docs/screenshots. The suite expects the original fixture set. Set BASE_URL to change the test origin. Do not run browser tests against live services.

Production with no NOMAD_MODE or SUPABASE_URL uses the read-only release from Git. To inspect it, run `npm.cmd run start -- --hostname 127.0.0.1 --port 3220` after building. To inspect the optimized local demo instead, use a separate PowerShell window.

```powershell
$env:NOMAD_MODE='demo'
npm.cmd run start -- --hostname 127.0.0.1 --port 3220
```

The optimized preview is read-only. The diagnostic script `node tests/performance.mjs` expects that process on port 3220. Close the window or clear the environment override before starting a live build.

## My Journey and the ride index

Start at [My Journey](http://127.0.0.1:3210/journey) for the album and timeline. [Browse rides](http://127.0.0.1:3210/journey?view=rides) opens the searchable index. The old `/expeditions` listing redirects there and keeps its year and region filters. Individual `/expeditions/[slug]#chapter` links still work. The index searches published destinations, origins, regions, ride names and chapter stops. Its search, sort order and filters can be shared in the URL.

The timeline adds up published rides as you scroll. Distances marked “est.” include road estimates. Missing distances and garage odometer readings never count toward kilometres. Dated returns link to the previous visit to the same destination and region. Publishing a garage entry adds it to the timeline. Rides with a dedicated chapter timeline or a trip film receive a full-width photograph when one is available.

The opening album uses the Attabad photograph for the northern trip while it remains published. A milestone list at the end links to dated rides, including the first overnight trip and the longest trip by days. These milestones describe the published journal. The homepage uses the same distance calculation and counts days per trip.

## Films and the motorcycle

Open [Stories](http://127.0.0.1:3210/stories) to browse films from published rides. Chapter clips and cover films appear once per source. A film without its own poster uses a still from the chapter or ride when available. A click starts the video. Published essays appear beneath the film strip. The menu hides Stories when there are no films or essays.

Open [Garage](http://127.0.0.1:3210/garage) and choose **View in 3D** to load the Suzuki. Drag to rotate, scroll or pinch to zoom, and select a part to move closer. The rotate, zoom and reset buttons also work with the keyboard. The 3D study uses approximate proportions from photographs. The source and a ready-to-use GLB are included. Run `npm.cmd run model:build` only when rebuilding the mesh. See [asset setup](docs/assets.md) for replacement instructions.

## Hunza and Skardu timeline

With the private journal loaded, open `/expeditions/hunza-skardu-2026-09`. Only this ride uses the dedicated expedition chapter timeline. Chapter URLs such as `#passu` link to individual stops. The local journal and personal media stay outside Git.

The media importer reads the innermost place folder under `.local/inbox/trips/<trip folder>/photos/`. Keep the opening film at `photos/cover.mp4`. The folder aliases in `lib/trip-timeline.ts` match places to existing chapters, including the Chunda Valley clip under Skardu.

To reconcile an earlier import with the nested Hunza and Skardu place folders, run `npx tsx scripts/organize-hunza.ts`. It checks the matches and generates preview files with FFmpeg. Add `--apply` to back up and update the local journal. This helper expects existing derivatives in `.local/derived` and leaves the originals alone. The current journal is already organized.

## Vercel and the public journal

The Git deployment uses `published/journal.json` and the copies in `public/journal-media/`. Leave NOMAD_MODE and SUPABASE_URL unset for this deployment. Vercel supplies the production hostname for shared links. Set SITE_URL to `https://thewildnomad.vercel.app` in Production once you want indexing enabled. The read-only release has no editor login.

After saving local edits, follow [the release steps](docs/publishing.md#update-the-vercel-release). An ordinary build checks the committed release and does not import any local changes. Never upload the project’s private `.local` directory.

## Live configuration for editing through Supabase and R2

A configured database is authoritative, even if empty. Migrate the content before switching. Any copies in `public/journal-media/` remain publicly accessible by URL while present in a deployment. To retire that release, replace the manifest with an empty site using the same schema and remove the matching static files in the same commit. Git history and previous deployments may retain copies.

No hosting resources are provisioned. Use a Node server with private temporary storage. Copy .env.example to .env.local and use a separate database and bucket for each environment.

1. Set NOMAD_MODE to live and SITE_URL to the exact HTTPS origin including any non-default port. Configure the reverse proxy to preserve Host. Keep external URL settings empty until verified. The site suppresses indexing when running the demo or missing the canonical origin.
2. Create a single confirmed owner in Supabase Auth and disable public signup. Run [the migration](supabase/migrations/001_journal.sql) on a fresh database. Substitute the owner's Auth UUID in [the empty seed](supabase/seed.sql) before executing it. Put that same UUID in OWNER_ID. Supply SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY on the server. The service role reads the snapshot for server rendering. Owner saves use the signed-in user's access token and Postgres row policies. See [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) and [verified user lookup](https://supabase.com/docs/reference/javascript/auth-getuser).
3. Create a private Cloudflare R2 bucket with public access off. Use bucket-scoped credentials. Supply R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY. The endpoint is the account S3 endpoint without the bucket name. See [R2 S3 compatibility](https://developers.cloudflare.com/r2/api/s3/api/).
4. For recordings install FFmpeg with H.264 and AAC support on the Node host. Leave FFMPEG_PATH empty when ffmpeg is on PATH. Set a full executable path otherwise. Configure host upload and execution limits. Uploads are limited to 64 MB each. GPX text is limited to eight million characters and 100,000 points. Source still images are limited to 48 megapixels. Keep short clips small. The media route buffers a derivative per request, supports single byte ranges and checks public references before returning it. Use a separate transcoding worker and streaming object reads before scaling to longer films.
5. Set WILD_NOMAD_URL for an optional general HTTPS app or store link. A verified trip HTTPS link on a ride takes priority and doubles as the browser fallback. The menu and footer share the four profiles in `components/SocialLinks.tsx`, sourced from [Wild Nomad Links](https://wildnomad.vercel.app/links). NEXT_PUBLIC_SOCIAL_URL optionally overrides the Instagram URL in both places. BIKE_GLB_PATH points to a trusted site-hosted GLB. NEXT_PUBLIC_DEM optionally overrides the Terrarium tile template. Rebuild when changing public settings.
6. Run build and start, sign in at /admin over HTTPS and follow [the publishing guide](docs/publishing.md). Sessions expire after 55 minutes or earlier if the access token expires. Save often. Recheck a logged-out browser, an unrelated authenticated account, the media boundary, production origins and backups before opening the site.

## Structure

- Next.js App Router renders public text, navigation, metadata, sitemap and share cards. React client components handle interactions. Tailwind utilities and app/stylesheets use an ivory, charcoal, stone and burnt-orange palette with locally bundled Barlow Condensed, Inter and IBM Plex Mono.
- `lib/model.ts` defines the validated document. A single versioned Postgres JSONB row stores the ordered collections for this one-author site. A compare-and-swap revision prevents two tabs from silently overwriting each other. IDs remain stable when slugs or display order change. Rides own their track, chapter stops and expenses. Stories point to ride and chapter IDs. Entries reference the bike and optional ride. Completed plans retain their original note and point to the ride. The place ID identifies repeated visits. The schema supports embedded media with stable IDs and distance in metres.
- `lib/data.ts` exposes a request-scoped published projection. Drafts and future private fields are removed server-side. Saving revalidates the root layout. Public views read the latest snapshot on each request. At much larger archive sizes split the snapshot into separate ride records and move raw coordinate arrays to their own indexed storage.
- `lib/gpx.ts` imports only trk/trkseg/trkpt geometry and optional elevation. It rejects declarations, invalid coordinates and malformed XML. It trims by cumulative recorded distance and cuts around circular exclusion zones. Each retained span is independent. Raw originals stay private. Check every exported public line and every separately entered stop.
- `lib/track.ts` measures segment edges by great-circle distance. No distance accrues between track segments. MapLibre renders public GeoJSON and real tiled elevation with hillshade. See [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) and [Mapzen source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Terrain needs internet access. The local projected SVG keeps stops, replay and chapter links available without tiles or WebGL. Vector background contours are decorative.
- GSAP ScrollTrigger uses native page scrolling. Reduced motion disables the cover and heading motion and makes chapter position changes immediate. There is no automatic audio. Maps release WebGL resources out of view. Garage loads React Three Fiber and the model when a visitor requests 3D.

## Statistics

Only published expeditions count. Year filters use the Karachi start year and assign the whole ride to that year. Undated rides have their own group. Coverage indicates the number of contributing rides. Missing amounts stay unknown.

| Figure | Calculation |
| --- | --- |
| Distance | One verified total in metres per ride, otherwise the sum of visible within-segment edges. Privacy cuts can reduce the estimate. The chart accumulates these values in start-date order. Replay always uses the public geometry. |
| Road days | Distinct local ISO calendar dates from inclusive start and end intervals, available start dates and dated chapters. A stated duration without dates is displayed separately. |
| Highest elevation | Maximum non-null track or chapter elevation in metres. Map tile heights do not enter the statistics. |
| Places and passes | Distinct stop place IDs. Only flagged passes count as passes. |
| Camping and fuel | Sum of documented nights and litres respectively. |
| Expenses | Per category sums in PKR. Each of my share and the group total requires all four categories with no missing values. Enter zero only for a confirmed zero. Lifetime expenses sum complete personal totals. |
| Companions | Distinct public companion names recorded with permission. Use consistent spelling. |

Garage costs and odometer readings are separate from expedition expenses and measured rides. Planned destinations never contribute distance or visits. The project has no public accounts, booking flow or live app SDK.
