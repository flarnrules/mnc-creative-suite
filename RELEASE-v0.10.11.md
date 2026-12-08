# v0.10.11 — Movie Scorecard: LX26 production refinement

Full private reviewer imports now take priority over the public official-scorer subset. The film picker exposes import and coverage information immediately. Imported derived episode records are cached in the browser and travel with project backups; no private data is included in this repository.

New scorecards use a compact five-unit grid, a red-to-green average badge with its scale, the episode-specific rating unit, episode metadata, and a separate external-rating strip with native units. Numeric zero and annotated scores are retained. Older layouts can explicitly adopt the revision and undo it.

Layout Designer adds side handles and independent aspect-ratio control for the reviewer grid. Movie artwork can use Cover or Contain, horizontal and vertical flips, and a perforated Filmstrip frame. The source artwork and any trace coordinates remain intact.

Native render and data tests exercise full imported scores, blank and annotated cells, all eight first-season records in a private test dataset, exact episode matching, saved layouts, compact geometry, image reflection, perforated clipping and the existing print queue. Verify actual print and browser interactions on your device.
