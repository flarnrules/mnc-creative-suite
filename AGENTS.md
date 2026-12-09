# MNC Creative Suite — standing design requirements

## Search-first interaction
- Embed search in an existing selection control when the choice set is large or users need to retrieve a known record. Do not add extra search boxes, menus or panels without a concrete benefit.
- Model record pickers on Obsidian Quick Switcher: one input, instant ranked clickable results directly below, arrow keys and Enter, Escape to dismiss. Selecting a result performs the intended action; no redundant dropdown or confirmation.
- Prioritize exact and word-prefix matches, then compact ordered subsequences and bounded typo tolerance. Normalize case, accents and punctuation; match across relevant fields and support multi-word queries. Keep results stable, accurate and clearly identified. Numeric identifiers must not be typo-expanded.
- Reuse MNC_SEARCH in studio/app.js rather than creating incompatible filters. For larger datasets benchmark real records and low-end mobile performance before choosing a more sophisticated index or library. Avoid network requests per keystroke. Keep the visible result count bounded.
- Research references: https://obsidian.md/help/plugins/quick-switcher ; https://github.com/junegunn/fzf/blob/master/src/algo/algo.go ; https://www.fusejs.io/performance.html . These are design references, not claims of equivalent implementations.

## Card creation
- Evaluate defaults with newly created cards. Preserve existing cards' saved content and geometry; changes to a shared design must not silently restyle independent cards. Existing cards may explicitly opt into new layouts.
- Movie Scorecard is the primary Movie starting design. Choose film/episode first, artwork second, then open Card Designer with the retrieved record. Keep alternate designs in advanced controls.
- Use a single five-unit critic grid, showing every recorded score including historical/hidden reviewer columns; omit missing ratings, retain zero and fractions.
- Default footer is compact and understated: credit stack, centered collector number, square badge; rarity above left, set symbol above right, bold abbreviation spanning the bottom. Vertically center all three, omit absent fields, give long credit lists enough room and prioritize main content.
- Card Designer is for card information; Layout Designer provides optional geometry and advanced styling. Progressive disclosure, minimal scrolling, and mobile touch targets matter.

## Set-specific card backs
- Each released set should have a distinct shared card back with a recognizable MNC family resemblance. Earlier set designs stay intact; use independent copied drafts to evolve the design and set symbol.
- A set project owns its active shared back. New empty projects must not silently activate another set's selected back; explicitly saved, imported and curated copies preserve the back of their source set.
- Back symbols must be editable native shapes where practical and use the same renderer for preview, PNG and print. Preserve every existing layer unless the user explicitly edits it.

## Verification
- Compile modified JavaScript; test search ranking, typo tolerance, exact identifiers, empty results, keyboard and touch selection, and film record retention through artwork selection.
- Test new-card defaults, older-card preservation, 0–12 credit lines, and real mobile layout/exports where available. Clearly distinguish automated checks from actual browser or print verification.

## Release compatibility and non-destructive layers
- Future local updates must be cumulative: identify complete compatible installed releases, update directly from the newest valid base, and do not require intermediate versions. Maintain explicit tested compatibility ranges. Provide an offline `--check` mode and checksum validation; a failed check must not change any prior release or project. Preserve old releases, launcher/storage integration, private data, art, and user designs. Test upgrades across the stated range, including reruns and skipped versions.
- An imprint is a separately stored, reusable texture asset with an editable layer reference and visibility. It must never silently replace original art, fills, geometry or prior imprints. An attached imprint follows its target's alpha; free layers are independent. Make order and latest-imprint toggle discoverable in Layout Designer.
- Season cards default to a Secret Rare scorecard with actual reviewer counts, units and recorded averages. Clearly label incomplete data. Guide the creator to a background imprint and validate it at print preflight.
- Do not publish private episode scores, project data, production rosters or personal artwork. Keep private local modules outside the public GitHub tree; verify public releases and local cumulative installers separately.

## Desktop and browser release separation
- The installed desktop edition from v0.10.01 onward uses named, revision-checked disk projects through the local project service, not the web edition's IndexedDB. Preserve the local launcher, disk bridge, Project Manager's disk operations, portable artwork export/relink tools, and collection organizer. Local startup must load the named disk snapshot only; a failed restore must not save a fallback over an existing project. Never copy browser-only project startup or persistence modules into a local release unchanged.
- Before handing off a cumulative installer, reproduce the actual earlier desktop installer lineage (including already-applied local patches), not merely web source with placeholder local controls. Test the stated upgrade range, disk-mode project list/open/save/create/recovery, and unchanged existing project/artwork bytes. Treat stable UI bindings and intentionally applied prior patches as compatible variants rather than insisting on an obsolete literal source anchor.
