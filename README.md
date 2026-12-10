# MNC Creative Suite for GitHub Pages

The v0.10.18 browser edition opens to **Current Designs**. Pick a type and design, click **New card**, and pick an image in **Artwork**. Season cards can be created without artwork. Write the card in **Card Designer** and open **Foil Lab** from its preview. The landing page links to [MNCDB](https://flarnrules.github.io/mnc-db/).

**v0.10.18 – numbered rules cards:** Set Organizer → **Create/Edit rules card** opens one editable reference face and a preview of the set's normal back. Rewrite, add, remove or reorder the sections; use the text-fit warning and paper-opacity control for legibility. **Save & open Foil Lab** prepares one independent serial per pack (for example R001-R050 through R050-R050). Then **Generate missing rules holos** uses the existing Random finish algorithm to capture a separate editable background imprint for every unfinished copy. Stop/resume without replacing finished captures. Editing the master wording updates all numbered fronts without changing their individual backgrounds. Build print sheets maps each copy to its pack; the manifest contains its serial. The rules series stays outside the collectible roster and uses the existing standard-stock print batch. See [release notes](RELEASE-v0.10.18.md).


**v0.10.16 – flexible footer editing:** select a footer element in Layout Designer, choose **Unlock footer for this card only**, then use the Text/Size −/+ controls or drag its handles. Unlocking preserves the current appearance and copies it to the current card instead of resetting the layout. Corner handles resize lettering as well as its box; side handles adjust space. An existing independent footer in automatic placement becomes freely editable on the first deliberate resize. The shared Character and project footer editors use the same controls; saving a shared default updates linked cards only.


## v0.10.15 — Set-specific card backs

- **Back Designer → Shape → Martini glass** adds a scalable native shape. Size, position, color, fill/outline, opacity, shadow, blend and rotation still work. Existing layers remain unchanged until explicitly edited.
- **Separate 180° pair** converts a repeated shape into two independent layers at the original positions, preserving the rotation and effects. The lower shape is selected for editing; set Rotation to 0° if an upright glass is preferred.
- **Use as set back** selects one shared back for the current set project. Starting a new empty project leaves the selected back unset; reused drafts can be edited independently. Save As, imported projects and curated set copies retain their own selected backs.
- The offline desktop updater cumulatively supports v0.10.04–v0.10.14 and preserves named disk projects and prior releases. Existing private data remains local.

## v0.10.14 — Production copies, scoped defaults and movie layout

- Set Organizer links an independent production copy with the source artwork by ID. Assignment immediately supplies the slot collector fraction, rarity and any known episode details. A 100-card base set retains /100 for Secret Rare numbers. Existing linked print cells follow the production copy. Source cards and their original joined assemblies remain available.
- Open **Slot data** to search episode records or correct film, year, episode, picker and date on the assigned card. Import your own production-plan JSON; private plan and reviewer datasets are not shipped publicly.
- **Apply design…** appears in Current Designs, Card Designer, Layout Designer and Set Organizer. Choose full layout or an appearance section, the card type, and Assigned set cards / Source pile / All existing / Future only; optional defaults layer from broad groups to specific types. Content, crop and holo imprints remain card-specific. Undo the last batch where cards have not been edited since.
- Movie Data has image fit/zoom/free-pan, episode-strip sizing, score-grid width and cell spacing/height. The five-cell critic grid uses “Unit of Measure” and omits the redundant range. Existing layers remain editable; new default sizing reflows automatic blocks.
- Secret Rare has its own editable symbol in Current Designs. The card's rarity still follows the production slot.
- Cumulative offline installer accepts v0.10.04–0.10.13 desktop releases and preserves local project saving and the quiet v0.10.13 launcher.

## v0.10.13 — Back Designer star shapes and desktop startup

- Select a shape layer in Back Designer and choose **Shape → Star** for an upright five-point star. All existing layer properties, including size, placement, outline, shadow, opacity, rotation and grouping, remain editable. Existing diamond layers are not changed automatically; Undo restores the previous choice.
- Star layers are retained across project JSON exports and reloads and rendered by the same back renderer used for print proofs.
- The separate v0.10.13 desktop launcher opens its already installed, valid release directly instead of scanning unrelated archived ZIPs. No older archives are deleted, and missing or invalid requested releases still report errors. Local projects remain disk-backed.

## v0.10.12 — Season Scorecard and holo layers

- Choose **Current Designs → Seasons → New card**, or create a Season from a Set Organizer slot. Import your private episode database to populate the film table, actual rating units, review counts, date range and source averages out of five. Public-only data is explicitly marked partial.
- **Season Data → Create holo background** leads into Foil Lab with Background selected. The production check requires a complete season summary and an enabled background imprint.
- In **Foil Lab → Imprint to**, choose **Lab coverage**, **New free layer**, or a named element. **Add holo imprint** captures a separate reusable texture; no existing artwork or text is replaced. An attached imprint follows the target's mask, and a free layer has independent geometry.
- **View layers** opens Layout Designer. Toggle any imprint, change its target, opacity and blend, reuse saved holo textures, or move it forward/backward with the layer-list arrows. **Latest holo** toggles the most recently captured imprint. Older single imprints stay intact.
- Project Manager can list and export saved snapshots even when restoring the active project fails; independent JSON copies remain available if the database cannot be written. The separate private local updater accepts compatible releases from 0.10.04 onward and builds a new versioned release. It does not require installing intervening releases. The online edition contains no private scores, production plan or personal artwork.

## v0.10.11 — compact Movie Scorecard and private reviews

- In the film chooser or **Movie Data**, click **Import full private scores (JSON / workbook)**. Import the private MNC episode JSON or the original workbook locally. Complete reviewer records (including hidden columns) take priority over the official-only public data. The derived episode records are retained on this device and in project backups; the original workbook and private ratings are never sent to or bundled with the public site.
- New Movie cards include compact five-cell reviewer rows, a color-coded average, the episode-specific rating unit and the date/picker directly below the title. IMDb uses /10, Rotten Tomatoes uses %, and Metacritic uses /100. Missing values are not fabricated. Numeric zeros and starred annotations remain visible; the workbook's recorded average is retained.
- Existing cards retain their layout and manual overrides. To adopt the new geometry, use **Movie Data → Use revised Scorecard** (with undo). **Use complete database scores** clears manual score/average overrides on that card only.
- **Movie Data → Resize critic grid** selects the full grid in Layout Designer with eight independent side and corner handles. **Adjust artwork** opens fit, crop, horizontal/vertical flip, and the optional Filmstrip frame. These changes are editable and do not modify the source image.

## v0.10.10 — Set Organizer and revised Movie Scorecard

- **Set Organizer** opens the planned set as live, full-card previews. Click a filled slot to edit its saved card; click an empty slot to launch the normal card creation flow. Link existing variants using the same searchable picker architecture as film selection. Unlinking never deletes a card.
- Import an LX26 production-plan JSON supplied privately by the set owner. Exact title/type matches can fill unambiguous slots; duplicates are left for visual review. The final roster, not the older quota-based Set Designer numbering, controls the release print plan. Use **Sync number & rarity** only after reviewing links. Save a separate curated project without losing the original or its artwork.
- **Build print sheets** validates all links, collector metadata, the complete Mega assembly, rules insert and card artwork. It then prepares the precomputed plain/holographic slit-cut queue with digital foil preview off. Keep the collation maps with the physical sheets. **Build 3-sheet test** makes a proof from linked designs.
- New cards use a vertically centered header stack and a larger type icon. Existing cards keep their saved geometry; use **Front layout & typography → Center header & enlarge icon** to apply the new alignment to a saved card.
- New Movie Scorecards use the five-unit reviewer grid, episode date/picker metadata, and a secondary external-ratings strip. The workbook importer retains numeric zero, fractional and star-annotated scores (missing/non-score cells are omitted). A private episode workbook or episode JSON is authoritative when available. Use **Movie Data → Use revised Scorecard** on an older scorecard; undo is available.
- Movie Night Club's private roster, workbook, artwork, and card projects are not committed to this public repository. Import those files into your own local/browser workspace.

### Mega cards and Jupie Awards

In **Current Designs → Mega → New card**, choose one wide source image. A three-card horizontal assembly uses a 2250 × 1050 px trim master and creates separate Left, Center, and Right cards. In Card Designer, toggle **Single card / Assembly** and click a piece to edit it. The shared crop, perimeter, source film and episode update the Mega group; titles, powers, designs and numbers remain individual. Use **Mega assembly → Queue all pieces** to place the cards in trim order. Ordinary cards can also use **Appearance → Joined artwork** for a strip or grid.

A complete Mega plays as one character, discards all three pieces after the round (even on a win or draw), and loses only to named counters; a lost Mega counts as one defeat. Assign up to two counter combinations in its assembly controls. **Game & Set → Test an assembled Mega** lets you check a saved group.

Choose **Current Designs → Jupie Award** to design a commemorative, single-use Item. Enter the winning film, award category, season and the card's own power. A Jupie is eligible when a Character from its winning movie is displayed in the round, or the corresponding Movie is out alongside your Critic, provided you have not already used your Item. The Movie is optional and recommended. Use **Game & Set → Test Jupie eligibility** to try both routes. The public browser edition uses manual film and award entry and suggestions from saved cards; the local release's workbook-derived presets are kept private.

The new set groups start at zero planned slots, so existing 100-card LX26 plans and saved ordinary card types are preserved.

In **Layout Designer**, choose **New design** or open a saved card. **Save design** can add a design to **Other designs** or assign it as a card type default or variant. **Current Designs → Shared footer → Character cards → Edit Character footer** lets you place and size Card number, Set Abbrev, Set Symbol, and Footer divider. **Save Character default** applies to new and linked Characters. **Use on saved Character cards** links existing Characters. **All card types** opens the project-wide layout.

**Customize footer here** in Layout Designer copies the visible shared footer for one card. **Auto contrast** adapts to the area behind footer text and monochrome marks. In **Card View → Select cards**, choose cards and **Apply type defaults** to update their layouts, colors, and symbols. Card content, artwork, and foil stay with each card. The last batch has an undo action while the project is open.

On a phone, the **Tool** menu opens any workspace. Card Designer opens new cards with the keyboard closed. The preview keeps more room while you type on a short screen. In Layout Designer, **Footer** opens the collection layers alongside the live card. Zoom keeps the selected layer in view for close editing.

The standard MNC back stacks Movie, Night, and Club above Trading, Card, and Game. Open **Back Designer → Edit a copy of the MNC back** to make a variant.

From **Current Designs → Shapes & components**, choose **Draw a shape** or open a nameplate such as **Wavy banner**. In Shape Designer, **Draw freehand** turns one stroke into editable points. **Add points** still lets you place them individually.

In Fractal Lab, set **Kaleidoscope folds → Iterations** to **1** to see the loaded source image. With no source, this shows a single fold. **Fractal family → Feedback tree** grows a curved stem into two smaller rotated branches at every fork. Try **Generations** from 1 to 7, then adjust **Branch spread**, **Branch scale**, or **Stem curl**. **Send pattern to Foil Lab** transfers the tree as a captured pattern.

In Foil Lab, choose **Foil pattern → Fractals → Kaleidoscope folds** and adjust its geometry in **Pattern settings**. Use **Load finish** for built-in and saved finishes and **Save finish** to name your own.

In **Print Sheets**, choose **Slit cut** or **With gaps** on each sheet. New sheets default to a centered 10 × 7 inch slit-cut block of eight true-size cards with cut marks in the front margins. Old saved sheets keep their gaps. **Show cut grid (preview only)** never prints grid lines on cards. Always print at Actual size (100%) and test duplex registration.

In **Layout Designer → Outer border → Properties → Joined-card border**, choose a strip or grid and the position of the current card. Border styling continues across the assembly, with no border at joined edges and square internal corners. For older positional-only borders, companion cards must use matching border settings and artwork is edited individually. Use the new Card Designer joined-artwork group for linked editing. The position is saved per card, not as a type default.

### Fractal Lab: modes, studies and repeating artwork

**Exploration mode** controls how the pattern is displayed. **Pattern / study** is the one combined family and starting-study selector. Changing a study keeps your current mode, source image, living color strength, blend, camera and motion tracks. Recursive ink explicitly changes the recursive artwork coupling; the other starting studies adjust the math. Choose **Living artwork** to retain the image and vary its colors using any fractal family, including Feedback tree. **Gentle fold field** retains the earlier living-color study's gentle field geometry. The Living breath motion control still creates the 12-second loop when desired.

**Repeating artwork** tiles the source at its original aspect ratio. Mirrored tiles meet continuously at shared edges; straight tiles preserve orientation and can show seams if the source itself is not tileable. Use Tile density, offsets, hue, zoom, planar rotation, and perspective. Drag to pan through the infinite repeating domain. Animate or use the existing motion tracks and loop exports. Reset to baseline keeps the selected mode: Living artwork restores the source colors, and Repeating artwork centers simple mirror tiles. Send a repeat to Foil Lab as a captured 512 × 512 monochrome intensity map; Foil Lab's lighting remains live.

## Publish from your GitHub account

1. Extract this archive. Use the `mnc-creative-suite/` folder as the root of a new repository named `mnc-creative-suite`. Keep the included `.nojekyll` file in that root.
2. Push the files to `main`. GitHub Pro supports Pages from a private personal repository. GitHub Free supports Pages from a public repository. The published website on a personal account is public in either case. [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Publishing and visibility](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. In that repository, open **Settings → Pages**. Choose **Deploy from a branch**, then **main** and **/(root)**. Save and wait for the deployment. Use the page link shown in that setting.
4. Open the link in a private browser window. Try **Open Creative Suite**, then send the link to your friend.

### Push from WSL with GitHub CLI

For a **new private repo** on a Pages-eligible account, run this from the extracted folder after authenticating `gh` in WSL.

```bash
git init -b main
git add .
git commit -m "Publish MNC Creative Suite browser edition"
gh repo create flarnrules/mnc-creative-suite --private --source=. --remote=origin --push
```

For a GitHub Free public demo, choose `--public` in the last command. It makes the demo repository and its included files visible. Keep personal workbooks, artwork, and project backups in your separate private workspace.

If you use the suggested repository name, the Pages address is [flarnrules.github.io/mnc-creative-suite/](https://flarnrules.github.io/mnc-creative-suite/) after publishing.

## Release local and web together

Use the same direct local release ZIP for both editions. Put the ZIP in the local project’s `updates/` folder and run the launcher from the project folder. The ZIP has `mnc-release.json` at its root.

From this web checkout, pass the tested ZIP to the release script.

```bash
mnc_release="$HOME/repos/frogs/collections/47-mnc-tcg/updates/MNC_Creative_Suite_v0_9_28_Release.zip"
python3 tools/stage_web_release.py "$mnc_release"
python3 tools/stage_web_release.py "$mnc_release" --check
git diff --stat
```

The script stages the shared studio code in the working tree. The web edition uses its own browser storage, demo assets and a private-data-free film/award index. Commit the resulting changes and merge them into the branch that GitHub Pages publishes. Review the shared file list in the script when adding a new studio module.

## Link an existing Item

In **Card Designer**, set **Role / family** to **Item**. Choose **Meme items** (or the appropriate group) under **Item set group**, then click **Open set slots**. Choose the card in **Linked design** on the row you want.

## Make and share a card

1. In **Artwork**, import or choose an image and click **New card with this art**.
2. In **Current Designs**, choose a card type for its colors, glyph, border, and layout. Finish the title and details in **Card Designer**.
3. Card edits save in this browser. **Current Designs → Starting design** opens a separate editor for the design new cards use. Use **Saved cards** to reopen a design, **New card** to start fresh, or **Duplicate card** to copy the current design. Named layouts live under **Reusable layouts**. **Current Designs → Shared footer** controls the collection code, mark, and number for participating cards.
4. Use **Export PNG** for an image. To share editable cards and their artwork, send the file from **Project & Backup → Export project JSON**. Import the JSON into a separate review project so it can be opened alongside your main collection.

## Run a local preview

From this folder, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/).
