# MNC Creative Suite v0.10.12

## Season cards

- **Current Designs → Seasons → New card** chooses an episode season and opens the Season Scorecard. Artwork is optional; the centered eight-film-style table is the main element.
- Each episode shows its film title, rating unit, number of recorded ratings and source average out of five. Date range and review count are derived from the episode data. Partial public coverage is identified; import the complete private episode data to verify the season.
- Secret Rare Season cards start with a dark prismatic palette. **Season Data → Create holo background** opens Foil Lab with Background selected. A Season production slot requires full reviewer data and a visible background holo imprint.

## Non-destructive holo layers

- Choose Lab coverage, New free layer, or an actual front layer in **Foil Lab → Imprint to**. Use **Add holo imprint** repeatedly to save independent textures. Text, fills and artwork stay edited separately.
- From Layout Designer, select any supported layer and choose **Imprint on [layer]**. Attached textures follow the target's alpha, including text and shaped art; free layers can be moved and resized.
- **View layers** opens the new layer inspector. Name, opacity, blend, clip target, visibility and stack order are editable; use the small arrows in the layer list. **Latest holo: On/Off** toggles only the most recent imprint. Deleting an imprint detaches it without deleting its reusable texture artwork.
- Existing single saved imprints are kept, with their prior placement and visibility. New release defaults do not restyle independent older cards.

## Project storage recovery

- Project Manager displays the underlying storage error rather than only rejecting every action. If one saved project cannot be restored, its raw saved JSON and the other project slots remain accessible when the database is readable.
- Saving/importing a separate project never overwrites the unreadable active slot. If browser storage cannot be written, download an independent JSON backup instead. Opening another project during recovery first saves a separate recovery copy of the visible workspace.
- Do not clear browser storage to troubleshoot. Export or recover the existing snapshots first.

## Local release

Use the private cumulative updater with the most recent compatible installed release. v0.10.04 through v0.10.11 are directly supported by the v0.10.12 updater; no intervening installers are required. Keep prior release directories and project data intact. Do not publish the local installer, private scores, production roster or card artworks.
