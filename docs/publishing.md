# Publish a ride

## Update the Vercel release

This deployment uses a read-only copy of the journal. Save the ride in the local editor and mark it published. Review every public location, caption, photograph and clip before committing. Git history retains published material even after you remove it from the current release.

1. Run `npm.cmd run journal:export` on the authoring computer. This requires FFprobe on PATH or FFPROBE_PATH set to its executable. The exporter checks the processed media, filters unpublished records, removes editor folder names, companion lists and private planning fields, then refreshes the public copies. Keep unrelated files out of `public/journal-media/`.
2. Inspect `published/journal.json` and the changes in `public/journal-media/`. Run `npm.cmd run build`, then `npm.cmd run start -- --hostname 127.0.0.1 --port 3220` with NOMAD_MODE and SUPABASE_URL unset. Check [the release](http://127.0.0.1:3220/journey) before pushing.
3. Commit the manifest and matching media changes together, including any removed files. Push to the connected production branch and check [My Journey](https://thewildnomad.vercel.app/journey). A local save alone does not change Vercel. Repeat these steps to unpublish a ride.

On macOS or Linux use `npm` for `npm.cmd`. The optional Supabase and R2 setup reads live changes directly and does not use this export.

## Edit a ride

1. Open /admin and choose **Expeditions → Create new**. Enter a title, stable lowercase hyphenated slug, region and short Markdown introduction. Supply local dates, duration, verified distance in metres and other totals only where documented. Select **Save draft**.
2. Upload a cover. Write alternative text and adjust the horizontal desktop and portrait focal points from 0 to 100. Use **Import GPX** to set start and end cuts in metres before selecting the file. Both default to 500 m. Add exclusion circles around private locations. Reimport after changing cuts. Only the sanitized geometry enters the editor. Removing the track leaves separately assigned stops in place.
3. Add chapters in reading order. Each needs a unique anchor slug, such as khunjerab. Use the arrows to reorder. Add optional day, date, elevation, distance, notes and public credit with permission. Assign a stop using reviewed public coordinates and a consistent place ID. Supply the distance in metres along the trimmed track when the nearest point is ambiguous. Choose **Hide stop** to remove a sensitive pin. Check the chapter text, captions and images for location clues.
4. Add photographs, MP4 clips and M4A voiceovers to chapters. Reorder the blocks and provide captions and transcripts. Keep the bridge scene independent until its ride and location are known.
5. Enter costs by category and distinguish the two shares. Add an optional closing note and a tested trip HTTPS link. Use **Preview** to review the text, images and public route. Position the featured ride first. Publish when verified. Published changes replace the current record. **Unpublish** takes it back to draft. The editor keeps one version at a time. Back up the database before large revisions.
6. Verify the ride in a signed-out browser. Check the route, chapter link, replay, costs, stats and gallery. A share URL looks like `/expeditions/northern-expedition#khunjerab`. Keep slugs stable after sharing. Save before switching records or leaving the page.
7. In Stories, select a related expedition and chapter. Garage entries can link to the same ride. To complete a bucket-list entry, select the published ride under **Visited on** and publish the change. Its original motivation moves to My Journey and the private fields stay in the editor.

Only the current tab's changes are saved. If another tab has already saved, copy any unsaved text out before reloading. Deleting a reference does not delete the R2 object. Review orphans privately before removing anything from storage.
