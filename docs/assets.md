# Asset inventory and replacement

The project folder originally contained only the master specification. No personal media, logo files, GPX logs, verified cost records, app URLs, bridge clips or motorcycle model were supplied.

- [ ] Replace the generated examples in the authoring area with cleared originals. Production starts empty. Its first published expedition supplies the homepage poster. For local visual development replace the matching pair in public/demo or update lib/demo.ts. Use wide photographs near 16:9 with the important detail in the upper middle or right. Check the 390 px portrait crop and the 1440 px cover.
- [ ] Replace the temporary mountain wordmark in components/Nav.tsx and the matching app/icon.svg if a personal mark is supplied.
- [ ] Review every sample caption, cost, date, region and stop. Never promote fixtures to the production seed. Kashmir, Ganga Choti, Pir Chinasi, Toli Peer, Taobat, Arang Kel and Shimshal remain editorial leads unless documented.
- [ ] Supply the bridge footage as three independent beats in a standalone story. The demo uses an approach frame, the parked bike and a crossing frame. Replace these in order. Record and caption narration separately.
- [ ] Replace the studio illustration in Garage with an exact side view. Publish the shared photo along with a garage record. Set photo hotspots as percentages from the top left of that image. Provide detail photographs, reason, cost, odometer in metres and optional affected ride. Verify each part with keyboard and touch.
- [ ] Set only confirmed HTTPS links and a canonical site origin. Keep raw tracks and originals out of public. Review R2 object permissions, logged-out draft access and coordinate cuts.

## Demonstration art

Nine original AI-generated photographic stand-ins were made with the built-in ImageGen tool. The full prompts are in [cover and principal images](image-prompts.md) and [scene images](scene-prompts.md). Each optimized file in public/demo has a companion with the suffix small.webp. Local full-quality PNG sources are in the ignored .local folder. These images illustrate the site design and make no claims about real journeys, gear, scenery or road conditions.

| WebP base name | Purpose |
| --- | --- |
| hero | Cover and touring luggage |
| north | Featured expedition and Hunza composition |
| river | Skardu landscape |
| pass | Khunjerab road study |
| green | Secondary ride and planned destination |
| garage | Side view for photo hotspots |
| bridge, park, crossing | Three-frame storyboard |

The mountain logo and abstract contour pattern are project SVGs. The bundled fonts come from Fontsource under the SIL Open Font License. Lucide provides interface icons. Map data is credited on the map and in the README.

## Garage photographs and records

The viewer opens with the shared bike photograph. Use a 16:9 image with the full motorcycle in frame. In the Garage editor, set each record’s X and Y as percentages measured from the upper left of that image. Publish the record, then check its numbered marker and the link at `/garage#your-record-slug`. Add a close-up photo, the reason for the change, costs in PKR, the odometer in metres and the affected ride when available.

The five labels in `lib/garage.ts` describe the visible parts in the `gs150-touring` photograph. They are separate from the service history. Published entries take priority at the same location or slug. Replacing that photo with a new media ID removes the original annotations. Review the positions of any published records after replacing the photo.

“On the road” uses the first published ride that credits this motorcycle, falling back to a published ride linked from a garage entry. The three photographs for North use published chapter media IDs in `garageRide`. Change those IDs to curate other frames. The chapter links follow the current slugs and the ride cover appears if none of the selected photos are available.

## The included Suzuki

`public/models/gs150-touring.glb` is a visual reconstruction based on the touring photographs. Geometry, materials and the placement of parts are approximate. The model contains no photographs or personal metadata. It is enabled for the GS 150 with the `gs150-touring` photograph and the built-in sample GS 150. The actual photo always opens first.

Edit `scripts/build-gs150.mjs` and run `npm.cmd run model:build` to regenerate the binary with the installed Three.js version. The file contains its materials and uses no external textures. Check the points in `lib/garage.ts` after changing the bounds. Part coordinates entered in the editor take priority. An alternative `BIKE_GLB_PATH` overrides the bundled model and uses the editor coordinates for that model.

## Blender to GLB

1. Use a rights-cleared scan or a model matching the owner's specific 2015 Suzuki GS 150. In Blender use metric units and apply scale and rotation. Place both tyres on the floor. Keep the long axis horizontal on X and the front wheel to the right in the initial view.
2. Remove cameras, lights, location metadata, hidden references and unused geometry. Bake materials to standard glTF PBR textures. Aim for 1K or 2K textures. Export selected objects as a self-contained glTF Binary with +Y up. Avoid extensions requiring an external decoder. Check seams, spokes, tyres and contact at several orbit angles.
3. Put the trusted file at public/models/gs150.glb and set `BIKE_GLB_PATH=/models/gs150.glb`. Restart. The code normalizes the longest world-space extent to 2.5 scene units, centers X and Z and places the lowest point at Y zero. The camera starts on the positive Z side.
4. Enter Model X, Y and Z for each garage part in that normalized space. For a source point subtract the bounding center in X and Z and the minimum Y, then multiply each result by 2.5 divided by the longest extent. Move each point slightly out from the surface so it remains visible. Check orbit, zoom, contact shadow, reset and the photo view before enabling it publicly. Leave the path unset until tested with the correct model.
