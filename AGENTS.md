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

## Verification
- Compile modified JavaScript; test search ranking, typo tolerance, exact identifiers, empty results, keyboard and touch selection, and film record retention through artwork selection.
- Test new-card defaults, older-card preservation, 0–12 credit lines, and real mobile layout/exports where available. Clearly distinguish automated checks from actual browser or print verification.
