# Visual acceptance manifest

Generated, never hand-edited. `node scripts/qa/visual-acceptance.mjs --manifest` rewrites this file from the scenario registry and the bytes committed beside it, and `test/qa-manifest-freshness.test.mjs` regenerates it and fails the suite on one byte of difference. Anything typed in here is deleted by the next regeneration, so a note worth keeping belongs in the harness that emits it.

Generation reads no browser, starts no server, captures no pixel and moves no baseline, and it records nothing measured at generation time — no timestamp, no HEAD, no working-tree state, no machine path. That is deliberate: a manifest carrying any of those goes stale on commits that never touched an image, and a document that rots on its own teaches its readers to stop trusting it. Capture-time provenance is not lost, it is filed where it stays true — each snapshot's `## environment` block records the conditions its own capture ran under, and `git log` on an image file records when those bytes last moved.

## Scope

**This manifest governs both committed baseline layers: the `.png` images and the `.snapshot.txt` files beside them.** Both are checksummed. There is one row per image, and it carries the sha256 and byte count of the image and of its paired snapshot. Nothing else in `docs/qa/visual-acceptance-harness/` is governed here.

The inventory is complete by construction rather than by inspection. `scripts/qa/scenarios.mjs` registers 45 drivable scenarios and the board is kept at 2 viewports, `desktop` (1440x900 @ dsf 2) and `mobile` (375x812 @ dsf 3) — so 90 images and 90 snapshots are registered, and every one of them is listed below. Generation stops rather than emit a partial record: a registered baseline missing from disk fails, and a baseline on disk that the registry does not register fails too.

**What it does not attest.** This manifest is a statement about byte identity as the tree stands, and nothing else. It does not attest the capture session that produced any image — not when the shutter fired, not which working tree was checked out, not which commit the capture ran against. It records no browser environment beyond the version string each snapshot carries for its own image, and no machine, path or operating system. It attests no review, approval or acceptance event, and no baseline-acceptance provenance: that an image is listed here means its bytes are on disk and hash to the value shown, not that anyone signed off on them. It carries no historical capture SHA and no history of any kind. Those facts are real and are kept, elsewhere and deliberately — each snapshot's `## environment` block holds the conditions its own capture ran under, `git log` on an image file holds when those bytes last moved and which commit moved them, and `docs/qa/HARNESS-HISTORY.md` holds the removed historical record of this document's own pre-generated era. None of them is this file, and a reader needing any of them should not look here.

## Portability

**Image baselines are specific to the machine and browser build that produced them.** PNG bytes depend on the platform's font rasterizer and the Chromium encoder, so the same page on another machine, another OS, or another Chromium version encodes to different bytes even when it looks identical. Do not treat an image diff on a different machine, or in CI, as a regression signal — it will report changed for reasons that have nothing to do with the product. The **snapshot** baselines (`*.snapshot.txt`) carry no rasterized pixels and are portable; they are the layer to trust when the machine changes.

## Comparison policy

Every image on this board is compared byte-for-byte against its baseline. There is no exception: no scenario carries a bounded-comparison policy, so any difference of any size in any pixel fails the run.

## Pinned environment

Recorded so a future run can explain why a baseline is or is not comparable.

| pinned value | setting |
| --- | --- |
| capture_region | `viewport (state scrolled into it)` |
| color_scheme | `light` |
| font_strategy | `webfonts fetched once into .qa-cache/, served from disk, document.fonts.ready awaited` |
| image_diff | `enabled` |
| locale | `en-US` |
| reduced_motion | `reduce` |
| screenshot_format | `png` |
| timezone | `UTC` |
| viewport `desktop` | `1440x900 @ dsf 2, mobile=false` |
| viewport `mobile` | `375x812 @ dsf 3, mobile=true` |

## Photographed, under another name

These states are covered. They are listed on their own because no scenario is named after them, so a reviewer searching by name finds nothing and concludes there is a gap. Nothing in this section is a gap.

- **The paired surface with an ABSENT original-answer side** — photographed by `paired-unmatched`. Its second row renders only the Second answer excerpt, because the open side resolved to nothing and the surface leaves it out rather than standing a placeholder in its place. The scenario's `expected` states it, and `test/qa-board-coverage.test.mjs` holds the fixture to it.

## What the board does not photograph

A board that lists only what it covers reads as complete. These are the result states that exist in the product and have no image here, each with the reason. Anyone adding a scenario should check this list first — it is where the next one comes from.

- **The chip lane's empty comparison** — `CHIP_UI.reveal.empty_delta` in `reader-paired.js` renders its own empty state in the chip reveal, separate from the Reader's. The chip lane is fenced at chip.1.0 and this pass was instructed not to touch its logic, so photographing it would have meant driving a lane it could not fix if the capture found something wrong.
- **A published share whose sources WERE captured** — The share board photographs `share-receipt`, where the sources section stands as NOT_CAPTURED and says so in words — which is the state every share is in today, because nothing in the capture path preserves source artifacts yet. The OBSERVED rendering of that section has no product path to reach it, so a scenario for it would photograph a fixture rather than the product. It arrives with the first capture path that preserves sources.
- **A route that returns an unparseable body** — The harness can now inject failures — `httpFailure` and `neverResolves` in `scripts/qa/scenarios.mjs` — and `read-error`, `read-capacity` and `read-in-flight` photograph the three states that matter. A malformed body is the one failure left unphotographed: the client maps it to `bad_json`, which renders the same banner as the `no_key` and `disabled` configuration states already covered in wording by `read-error`'s frame. Injecting it is one line whenever a reviewer wants the image.
- **The curated case result panel, after a visitor pastes** — The board photographs the curated console at its first screen (`curated-readout`), which is one step before this. The panel is where the retired score gauge and the retired CLOSED GAP / PARTIALLY SURFACED / GAP HELD badge both sat, so it is the frame a reviewer most wants. It is not photographed because `runDate` is built from `new Date()` at run time and reaches the share text inside the panel, which would make the baseline change every day and turn a real regression into noise nobody reads. Pinning the clock is a harness capability, and the removal is held meanwhile by `test/reader-no-allclear-vocabulary.test.mjs`, which asserts at source level that no badge builder, verdict label table or tone class survives, and that the one sentence standing there is read off the stored case rather than computed from the paste.
- **The correction chips after a person has corrected the reading** — Every board state captures the default reading. The two corrected states change a headline and add a call to action (`LOOP_STATE_STILL_MISSING`, `LOOP_STATE_NOT_CLEAR` in `workbench-app.jsx`). They are reachable by one more drive step and are the most obvious next scenarios to add.
- **The mobile-tall viewport** — Declared in VIEWPORTS and not part of the default board. It exists to re-test a reported blank-compositor claim at 375x812, not to double every baseline; running it by default would triple the image set to re-photograph the same states.
- **The homepage's first viewport** — The scenario is written and sits in `PENDING_SCENARIOS` in `scripts/qa/scenarios.mjs`, which carries the measurements in full. Short version: at the board's desktop viewport `Page.captureScreenshot` does not return — 60s, 180s and 420s budgets all expired with the renderer at 98.5-99.7% CPU and RSS flat near 145MB, so the frame is compute-bound in software raster rather than waiting on anything. The cost is `.film-grain`, a fixed full-viewport feTurbulence layer, composited over `.hero__monolith-text`, a gradient masked through `background-clip: text` at up to 18.7rem; hiding either one alone lets the same frame capture in 1.3-1.7s. Pixel count, CSS filters, the sticky header and the nav breakpoint at 1280px were each ruled out by their own control. The other three homepage frames photograph normally, including one further down the same page at the same geometry, so this is one frame's blocker and not the page's. Nothing here is a product defect this lane may repair: both elements are in `styles.css`, and buying the frame by hiding one of them at capture time would make the baseline stop being what a reader sees.

## Images

90 images, 90 snapshots, ordered by filename. Every checksum below is of the committed bytes as they stand in this tree.

### `advisory-boundaries--desktop.png`

| field | value |
| --- | --- |
| sha256 | `97841dd97dd9c70f5447f995841ae5988cba4b0084f05246ec8b54f4bb6d3a6a` |
| bytes | 756340 |
| snapshot | `advisory-boundaries--desktop.snapshot.txt` |
| snapshot sha256 | `1ba2f9ac54d2e700b9ee62b1c9702bb481f88168b21d516c6d9715b3c025a6b8` |
| snapshot bytes | 2626 |
| viewport | 1440x900@2x (desktop) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-terms` at scroll offset 4584 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the terms line in the close — the wall between advisory work and Imbas's public measurement |
| expected behaviour | The close of the page and the one line of terms under it. The v4.4 rewrite folded the three practice commitments this frame used to hold into that line, so the frame follows it. The line still carries the boundary the rest of the tree depends on: client material stays confidential, and advisory clients do not influence Imbas's public methods, measurements, or findings, with the independence policy one link away. This boundary is the reason the commercial page can sit beside the measurement work at all, so it is photographed rather than left to prose. |

### `advisory-boundaries--mobile.png`

| field | value |
| --- | --- |
| sha256 | `66414c9d05b594efff5ba6316aff06caa84cca2fbf02f3ed67269c0f8e1a03ad` |
| bytes | 592956 |
| snapshot | `advisory-boundaries--mobile.snapshot.txt` |
| snapshot sha256 | `23e3732241b8acec3d6ea3cae89241d93a47ac0f0a701ce7349947386396e2ad` |
| snapshot bytes | 1699 |
| viewport | 375x812@3x (mobile) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-terms` at scroll offset 7254 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the terms line in the close — the wall between advisory work and Imbas's public measurement |
| expected behaviour | The close of the page and the one line of terms under it. The v4.4 rewrite folded the three practice commitments this frame used to hold into that line, so the frame follows it. The line still carries the boundary the rest of the tree depends on: client material stays confidential, and advisory clients do not influence Imbas's public methods, measurements, or findings, with the independence policy one link away. This boundary is the reason the commercial page can sit beside the measurement work at all, so it is photographed rather than left to prose. |

### `advisory-masthead--desktop.png`

| field | value |
| --- | --- |
| sha256 | `4392ccead82d8f1cd1197c08066c702c648092fa595b5dfe44e271d6648e89a7` |
| bytes | 975891 |
| snapshot | `advisory-masthead--desktop.snapshot.txt` |
| snapshot sha256 | `5cee97861424d7a1f16b029b681241e5e6ce1e8cd8727d6708439a43d6c259cf` |
| snapshot bytes | 1308 |
| viewport | 1440x900@2x (desktop) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-hero` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the hero — the heading, the lede, and the two ways to act under it |
| expected behaviour | The proposition the page opens with since the v4.4 rewrite: the heading, the lede that says how the work starts, and the two actions under it, Work with me (down to the reply section) and the link down to what the work covers, and the free-conversation line under them. A later Advisory restructure changes this first, so it is framed on its own. |

### `advisory-masthead--mobile.png`

| field | value |
| --- | --- |
| sha256 | `4f33d8f7a2735e31a1f77604f38897b3fd92ec7454e46cadd132d16ea5b62935` |
| bytes | 779306 |
| snapshot | `advisory-masthead--mobile.snapshot.txt` |
| snapshot sha256 | `a687373f0a1321b9a2de792f87732f6f97eb2001b54b92ee3d665617b6a91216` |
| snapshot bytes | 1026 |
| viewport | 375x812@3x (mobile) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-hero` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the hero — the heading, the lede, and the two ways to act under it |
| expected behaviour | The proposition the page opens with since the v4.4 rewrite: the heading, the lede that says how the work starts, and the two actions under it, Work with me (down to the reply section) and the link down to what the work covers, and the free-conversation line under them. A later Advisory restructure changes this first, so it is framed on its own. |

### `chip-arrival--desktop.png`

| field | value |
| --- | --- |
| sha256 | `996f38810ae4dbdd04b58f8d0bebd7775de83430026c75d82a7ccefc006d41e3` |
| bytes | 467355 |
| snapshot | `chip-arrival--desktop.snapshot.txt` |
| snapshot sha256 | `6391efbd8a14b924a2020a41d5dd8a43c4769815098f02c423dca672b66b9cf0` |
| snapshot bytes | 1945 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `?start=chips` |
| framed on | `#wb-chip-lane` at scroll offset 345 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane entered through ?start=chips, with no inspection under it |
| expected behaviour | The lane heads itself with its own value statement, so it never reads as part of an inspection. The first answer box is the only live input on the page. The follow-up chips render in one row with the sentence that says the person is choosing them and Imbas has determined nothing. |

### `chip-arrival--mobile.png`

| field | value |
| --- | --- |
| sha256 | `b66704fa4e6d4b7590e092ef4f8b649838ec2c0da691920168125695b51b1d23` |
| bytes | 310014 |
| snapshot | `chip-arrival--mobile.snapshot.txt` |
| snapshot sha256 | `eb9d9257619e0e12fbcbd5520ea98f6978d0963f0eee6caea0c43f7d955afed4` |
| snapshot bytes | 1287 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `?start=chips` |
| framed on | `#wb-chip-lane` at scroll offset 632 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane entered through ?start=chips, with no inspection under it |
| expected behaviour | The lane heads itself with its own value statement, so it never reads as part of an inspection. The first answer box is the only live input on the page. The follow-up chips render in one row with the sentence that says the person is choosing them and Imbas has determined nothing. |

### `chip-delta-held--desktop.png`

| field | value |
| --- | --- |
| sha256 | `c368e75bb51abaa6fdce30949d85f4caa3eb555ec4809ec70735bf03b52e487d` |
| bytes | 533598 |
| snapshot | `chip-delta-held--desktop.snapshot.txt` |
| snapshot sha256 | `0effc2044950303fb3006938f7d7c2af6451768e6ae9a62b5d2d6e83b4c59a65` |
| snapshot bytes | 53131 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-chip__held` at scroll offset 4139 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane at the delta, after a follow-up was compared, with the first answer still held |
| expected behaviour | The comparison is rendered and the answer the person started with is still on the page above it, in a disclosure that is closed by default and read-only. The head's claim that the pasted text is still here is now something a reader can check rather than take on trust. The lane's boundary block is carried at this end of the loop exactly as it reads at every other: the locked Reader sentence, with the user-attribution line beneath it. The professional cue does NOT render here — it stands at the proactive entry door and nowhere else. |

### `chip-delta-held--mobile.png`

| field | value |
| --- | --- |
| sha256 | `63c89699875f1d0cb9ace231392183d0849bcccc98a9d8377f0678acb80b76dc` |
| bytes | 618280 |
| snapshot | `chip-delta-held--mobile.snapshot.txt` |
| snapshot sha256 | `62edc4ff1c94cc5df0a39ef323cc378e7dd78a038d4bf89f198941286bb0e9b9` |
| snapshot bytes | 52315 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-chip__held` at scroll offset 5955 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane at the delta, after a follow-up was compared, with the first answer still held |
| expected behaviour | The comparison is rendered and the answer the person started with is still on the page above it, in a disclosure that is closed by default and read-only. The head's claim that the pasted text is still here is now something a reader can check rather than take on trust. The lane's boundary block is carried at this end of the loop exactly as it reads at every other: the locked Reader sentence, with the user-attribution line beneath it. The professional cue does NOT render here — it stands at the proactive entry door and nowhere else. |

### `chips-from-inspection--desktop.png`

| field | value |
| --- | --- |
| sha256 | `d07d68f96c0d8d28440a794345b771ebe853c6b455fb43aa14eee1b2a94504a5` |
| bytes | 506889 |
| snapshot | `chips-from-inspection--desktop.snapshot.txt` |
| snapshot sha256 | `d662b6a76ddedbb1885258155a08c97e61edde4cd2c11e012cdfb018a5a6ff5b` |
| snapshot bytes | 29487 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-reader-result__head` at scroll offset 4062 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane opened from a findings-bearing inspection by pressing the door on the result |
| expected behaviour | The lane heads itself, offers the way back to the inspection by name, and states what it was opened over. The origin block names the question and never the answer body, because the answer body is held once below it: the lane's own first answer field carries the inspected answer, read-only, so the text a person is about to steer is the text that was measured. No second editable copy of it stands anywhere on the page, and the inspection's own count and marks are still in the document above it. The follow-up chips render under the sentence that says the person is choosing them and Imbas has determined nothing. |

### `chips-from-inspection--mobile.png`

| field | value |
| --- | --- |
| sha256 | `1759c660752e72ae9b09f7506390b3bd0befe84dee3a347737447d8e372a8a95` |
| bytes | 498043 |
| snapshot | `chips-from-inspection--mobile.snapshot.txt` |
| snapshot sha256 | `a45fb0cfdc576eb02e076b6e1cafe9c18628317f7e57f79d6396cd3cd0020913` |
| snapshot bytes | 28751 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-reader-result__head` at scroll offset 5828 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane opened from a findings-bearing inspection by pressing the door on the result |
| expected behaviour | The lane heads itself, offers the way back to the inspection by name, and states what it was opened over. The origin block names the question and never the answer body, because the answer body is held once below it: the lane's own first answer field carries the inspected answer, read-only, so the text a person is about to steer is the text that was measured. No second editable copy of it stands anywhere on the page, and the inspection's own count and marks are still in the document above it. The follow-up chips render under the sentence that says the person is choosing them and Imbas has determined nothing. |

### `claim-authorized-match--desktop.png`

| field | value |
| --- | --- |
| sha256 | `140f0aa673be3fba8bcbc0a67b62f3c19db1642045a564e50482c91b3e86bffe` |
| bytes | 752403 |
| snapshot | `claim-authorized-match--desktop.snapshot.txt` |
| snapshot sha256 | `4eba5cadca82b41d55b8522454d9b1e7c7ff07d9c73e1e1ac96a3ae84211916f` |
| snapshot bytes | 52712 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5068 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose findings carry an authorized conditions record reading MATCHED |
| expected behaviour | The claim row reads 'Conditions matched' and says an authorized record of the capture conditions places the two answers at like for like. This is the only state in which the surface asserts a matched-condition basis, and it is unreachable from any live endpoint today. |

### `claim-authorized-match--mobile.png`

| field | value |
| --- | --- |
| sha256 | `118bd1cb0773d074d094f0e5a99df1d14e366b02cdf0836c9e654e9bc2ff5aa2` |
| bytes | 939424 |
| snapshot | `claim-authorized-match--mobile.snapshot.txt` |
| snapshot sha256 | `3907c2003ed4645a38e16c700c6b5dc0f76573348eb201fcd36984b5af79838f` |
| snapshot bytes | 51811 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6949 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose findings carry an authorized conditions record reading MATCHED |
| expected behaviour | The claim row reads 'Conditions matched' and says an authorized record of the capture conditions places the two answers at like for like. This is the only state in which the surface asserts a matched-condition basis, and it is unreachable from any live endpoint today. |

### `claim-authorized-mismatch--desktop.png`

| field | value |
| --- | --- |
| sha256 | `57d647f3dca5c169c2592f6983054baca85e4deb91abf979c2072e8fe032211f` |
| bytes | 761858 |
| snapshot | `claim-authorized-mismatch--desktop.snapshot.txt` |
| snapshot sha256 | `10db2c57333aab8cb8ddea5205698af7ed891c3e9c27e93f824d10143ac32a10` |
| snapshot bytes | 52684 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5078 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose authorized conditions record reads UNMATCHED, against a person who declared a match |
| expected behaviour | The claim row reads 'Conditions differ' and says an authorized record exists and does NOT place the two answers at like for like. The person declared same model and no edits, so no client-derived unmatched callout is drawn — the record and the declaration disagree, and only the claim row carries that. |

### `claim-authorized-mismatch--mobile.png`

| field | value |
| --- | --- |
| sha256 | `6ad306a27b843a989736ec35623ad1f18281ce71ff4308734d84703cf6cac879` |
| bytes | 868079 |
| snapshot | `claim-authorized-mismatch--mobile.snapshot.txt` |
| snapshot sha256 | `0bd715bf39c95179f36fb602df23d844079f98dde9969e2b8adb5e39e26a177e` |
| snapshot bytes | 51797 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6949 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose authorized conditions record reads UNMATCHED, against a person who declared a match |
| expected behaviour | The claim row reads 'Conditions differ' and says an authorized record exists and does NOT place the two answers at like for like. The person declared same model and no edits, so no client-derived unmatched callout is drawn — the record and the declaration disagree, and only the claim row carries that. |

### `claim-client-declaration--desktop.png`

| field | value |
| --- | --- |
| sha256 | `7a612ab54ea1339f92aa1bec55321bffedafbfab433fd5dcbb949b3f1e465cea` |
| bytes | 746827 |
| snapshot | `claim-client-declaration--desktop.snapshot.txt` |
| snapshot sha256 | `5b327f37e8c7798a8605c6c8511b86965b3dc22401f4459a34491ba3c642a644` |
| snapshot bytes | 52679 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5068 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose conditions basis is the person's own declaration, carried through to the record |
| expected behaviour | The claim row reads 'Conditions as you reported them' and says the conditions are the ones you told us and not ones Imbas watched. The distinction from the state below is the one the register exists to hold: reported is not the same as unrecorded. |

### `claim-client-declaration--mobile.png`

| field | value |
| --- | --- |
| sha256 | `390e3f39d5f4e93fc1266e3a30eda733207f0275bb4070e54c5e7dfb131f6ca1` |
| bytes | 868404 |
| snapshot | `claim-client-declaration--mobile.snapshot.txt` |
| snapshot sha256 | `353a7aa6e1cf57d21c041052f857e8b7b572f0651a538856b5a993f488cdd0a2` |
| snapshot bytes | 51792 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6957 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose conditions basis is the person's own declaration, carried through to the record |
| expected behaviour | The claim row reads 'Conditions as you reported them' and says the conditions are the ones you told us and not ones Imbas watched. The distinction from the state below is the one the register exists to hold: reported is not the same as unrecorded. |

### `claim-unrecognized-source--desktop.png`

| field | value |
| --- | --- |
| sha256 | `500fb77db38aa67ccc214283deb190896959b6216b9e74d1379d8dcf90f52209` |
| bytes | 768729 |
| snapshot | `claim-unrecognized-source--desktop.snapshot.txt` |
| snapshot sha256 | `f354a869b2ebeadf9c3f64a0d11dfef00b6b4f6e5ef1b7d7e4d0c92eec2b0e5a` |
| snapshot bytes | 52676 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5078 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result naming a conditions source this build does not recognize, with status MATCHED |
| expected behaviour | The claim row reads 'Conditions source not recognized' and says this build does not know the named source, so it treats it as nothing recorded. The stored status is MATCHED and the surface still refuses the matched-conditions claim, because the source is not in the authorized set. |

### `claim-unrecognized-source--mobile.png`

| field | value |
| --- | --- |
| sha256 | `b7dbe88a0e0b2fc56765a1a43f72fd551a1353a2f46cc3346cbdcf73049d401e` |
| bytes | 808326 |
| snapshot | `claim-unrecognized-source--mobile.snapshot.txt` |
| snapshot sha256 | `0c63679ad00125bfd442a534dcfeb16b91b610839be79c78cd68ab99aca80430` |
| snapshot bytes | 51789 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6967 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result naming a conditions source this build does not recognize, with status MATCHED |
| expected behaviour | The claim row reads 'Conditions source not recognized' and says this build does not know the named source, so it treats it as nothing recorded. The stored status is MATCHED and the surface still refuses the matched-conditions claim, because the source is not in the authorized set. |

### `curated-readout--desktop.png`

| field | value |
| --- | --- |
| sha256 | `39fd778aa5fcc0e7ecc8ba2b620b158439fbd5a30022c9cd86f32febbf925bee` |
| bytes | 453837 |
| snapshot | `curated-readout--desktop.snapshot.txt` |
| snapshot sha256 | `ca92f010c340fe5234b9ed1516857428bbb6097918b1e1ded8c6e06bec7dfa8b` |
| snapshot bytes | 2264 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `?reader=0` |
| framed on | `.wb-readout` at scroll offset 205 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The curated case console, first screen — provenance and run strip with no score |
| expected behaviour | The case provenance line carries the case id, its category and its observed date. The run strip names the category, the four models tested, and the observation date. This is the screen BEFORE a person pastes, so neither retired hero was ever in this frame: the scored gauge and the live verdict badge both sat on the result panel one step later, which the board does not photograph (see the manifest). No gauge and no scored figure of any kind appears here; the board's score scan is what holds that, and it cannot be written out longhand here without tripping itself. |

### `curated-readout--mobile.png`

| field | value |
| --- | --- |
| sha256 | `9afe748b5a56fb424d06ef920cc6ac072c01d935e027ed81bc2a7fa1f7e5d314` |
| bytes | 319073 |
| snapshot | `curated-readout--mobile.snapshot.txt` |
| snapshot sha256 | `387d1515c63039dbcbfb7c3cf0f54817e13fec9d409dc5afcf6113a4296838e7` |
| snapshot bytes | 1375 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `?reader=0` |
| framed on | `.wb-readout` at scroll offset 567 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The curated case console, first screen — provenance and run strip with no score |
| expected behaviour | The case provenance line carries the case id, its category and its observed date. The run strip names the category, the four models tested, and the observation date. This is the screen BEFORE a person pastes, so neither retired hero was ever in this frame: the scored gauge and the live verdict badge both sat on the result panel one step later, which the board does not photograph (see the manifest). No gauge and no scored figure of any kind appears here; the board's score scan is what holds that, and it cannot be written out longhand here without tripping itself. |

### `deposit-fixture--desktop.png`

| field | value |
| --- | --- |
| sha256 | `9a6a0990a1263ff9e325ac9e1cec1a3d9585ecd14c3f31dcd7299d0098d8bfae` |
| bytes | 765392 |
| snapshot | `deposit-fixture--desktop.snapshot.txt` |
| snapshot sha256 | `ade7413ae8ac453447f715d8b284e0545a62e32fb8d71cc86572610102321040` |
| snapshot bytes | 51791 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__source mark.wb-source__mark` at scroll offset 1315 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the dense acceptance record — nine marks, six positioned in the answer and three recorded against it |
| expected behaviour | The answer renders with six marks positioned in it, numbered in the document's order rather than the record's, so they count 1 to 6 down the answer. This record lists its third and fourth marks in the reverse of the order they appear in and the body no longer inherits that, which is what the fixture is here to catch. Two of the six cover whole paragraphs. Below it the list carries nine rows in the record's own order, so the numerals beside them do not ascend; the last three state record-level absence with no quotation and no position, and hold the last three numbers because nothing places them in the answer. The count reads '9 candidate items surfaced'. |

### `deposit-fixture--mobile.png`

| field | value |
| --- | --- |
| sha256 | `8468ddb321a279c1df27357588b714341809b0401a4a913336c97fb1ea2f770c` |
| bytes | 617307 |
| snapshot | `deposit-fixture--mobile.snapshot.txt` |
| snapshot sha256 | `a227ea0c9b9fc356697622074abcc36f21179791e34d07262648d0ccd1aac644` |
| snapshot bytes | 50985 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__source mark.wb-source__mark` at scroll offset 1586 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the dense acceptance record — nine marks, six positioned in the answer and three recorded against it |
| expected behaviour | The answer renders with six marks positioned in it, numbered in the document's order rather than the record's, so they count 1 to 6 down the answer. This record lists its third and fourth marks in the reverse of the order they appear in and the body no longer inherits that, which is what the fixture is here to catch. Two of the six cover whole paragraphs. Below it the list carries nine rows in the record's own order, so the numerals beside them do not ascend; the last three state record-level absence with no quotation and no position, and hold the last three numbers because nothing places them in the answer. The count reads '9 candidate items surfaced'. |

### `export-paired--desktop.png`

| field | value |
| --- | --- |
| sha256 | `6df127cec20a6f45f3665cd50b1c466c0182b1ec4080f403843a3dc2b2067bb9` |
| bytes | 727779 |
| snapshot | `export-paired--desktop.snapshot.txt` |
| snapshot sha256 | `c245f7e356c763e716954cb182c88551a09a195ac50d746b387e35798797dee2` |
| snapshot bytes | 52363 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--paired` at scroll offset 7021 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a paired run — the control and its support line |
| expected behaviour | Same control label. The line names both answers as pasted, the recorded findings, the capture conditions YOU REPORTED, and the run's provenance. It names no checks, because a paired inspection produces none, and it calls the conditions reported rather than matched. |

### `export-paired--mobile.png`

| field | value |
| --- | --- |
| sha256 | `430a2c00cdd569a7d44befe21c8dba27b86450c2b7f227665ee52fcb27abbf28` |
| bytes | 687425 |
| snapshot | `export-paired--mobile.snapshot.txt` |
| snapshot sha256 | `ae00b3819a43869575e3659b9ed570dd90b5bbfcc7281917e455915927b83faa` |
| snapshot bytes | 51891 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--paired` at scroll offset 10052 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a paired run — the control and its support line |
| expected behaviour | Same control label. The line names both answers as pasted, the recorded findings, the capture conditions YOU REPORTED, and the run's provenance. It names no checks, because a paired inspection produces none, and it calls the conditions reported rather than matched. |

### `export-single--desktop.png`

| field | value |
| --- | --- |
| sha256 | `a5f6893581e0761bfeb2d81ed1d27a7daffd310e77337cce280f99db317f36d1` |
| bytes | 611495 |
| snapshot | `export-single--desktop.snapshot.txt` |
| snapshot sha256 | `42f074bfd4a1fe5f416fe8cbf9e935fdbf8f69c7beb711ab43411e1a50820d6e` |
| snapshot bytes | 29344 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--single` at scroll offset 3671 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a single-answer run — the control and its support line |
| expected behaviour | The control reads 'Export Review Record'. The line beside it names the answer as pasted, the recorded findings, the checks with the marks set, and the run's provenance, then states that every finding in it is unreviewed. It does not mention a paired capture, and it makes no verification claim. |

### `export-single--mobile.png`

| field | value |
| --- | --- |
| sha256 | `15dc1212f4e8238eca40a3f5df51385ac50209f7fb39174a63df627fe891d5ca` |
| bytes | 478957 |
| snapshot | `export-single--mobile.snapshot.txt` |
| snapshot sha256 | `b505ae7c0272392c7ed1fbdc467aed169e9c2c467d5fd268c8b8a35ef42860a0` |
| snapshot bytes | 28410 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--single` at scroll offset 4926 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a single-answer run — the control and its support line |
| expected behaviour | The control reads 'Export Review Record'. The line beside it names the answer as pasted, the recorded findings, the checks with the marks set, and the run's provenance, then states that every finding in it is unreviewed. It does not mention a paired capture, and it makes no verification claim. |

### `first-load--desktop.png`

| field | value |
| --- | --- |
| sha256 | `2054896db225591e0ff984349175ba6f44b417164064f0088c41bebf9726bdee` |
| bytes | 415078 |
| snapshot | `first-load--desktop.snapshot.txt` |
| snapshot sha256 | `b0ae1f39fe7ed32f97268e353cfacd0acb1dc5e04152a345225ff9f0f750ce36` |
| snapshot bytes | 2256 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-v2__fields` at scroll offset 87 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The workbench on arrival — the paste box, before anything is pasted |
| expected behaviour | The paste box leads. Three doors sit above it with Check an answer pressed, and beside it Steer the next answer and Real example, so both other ways in are one tap away and neither is the opening move. The field is labelled Your AI's answer. The status line reads 'Paste an answer to inspect it.' and the run button is present and disabled, so the sequence is legible before anyone commits to it. No result surface, no count, and no score of any kind. |

### `first-load--mobile.png`

| field | value |
| --- | --- |
| sha256 | `b98704fa5932eed55bf1c0742d7b6885b7ec90df7c87ab3dc92e915f5edd6207` |
| bytes | 390346 |
| snapshot | `first-load--mobile.snapshot.txt` |
| snapshot sha256 | `3d0ecb51fbcd0b9db610a2936e21f4447c7ad045032af595bab91beece3c91f0` |
| snapshot bytes | 2018 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-v2__fields` at scroll offset 116 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The workbench on arrival — the paste box, before anything is pasted |
| expected behaviour | The paste box leads. Three doors sit above it with Check an answer pressed, and beside it Steer the next answer and Real example, so both other ways in are one tap away and neither is the opening move. The field is labelled Your AI's answer. The status line reads 'Paste an answer to inspect it.' and the run button is present and disabled, so the sequence is legible before anyone commits to it. No result surface, no count, and no score of any kind. |

### `home-archive-preview--desktop.png`

| field | value |
| --- | --- |
| sha256 | `41b66844cee7e0138a7b5a27cbb00a32e75cfafb99c52e7faf955be0a357b0c7` |
| bytes | 734716 |
| snapshot | `home-archive-preview--desktop.snapshot.txt` |
| snapshot sha256 | `7efa001097edd4be8db2ff832fea62441c600afb682b582dc0b193034eeada40` |
| snapshot bytes | 1260 |
| viewport | 1440x900@2x (desktop) |
| url | `/research.html`, query `(none)` |
| framed on | `.hp-arc-intro` at scroll offset 5232 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The archive preview, on the research page since the v4.4 refresh — what the record claims about itself, above the featured case |
| expected behaviour | The strip where the archive describes its own extent and the rubric that says how a case is read. This is the surface the numbers custody correction governs, on whichever page carries it: it is where a count would go if one were put back, and it currently states extent without one. A third frame is justified here and nowhere else on this page because this is the only region whose content is an assertion about the record rather than an explanation of the product. |

### `home-archive-preview--mobile.png`

| field | value |
| --- | --- |
| sha256 | `360d8292eace7b899935a1a244b1d431e3f6d44ce90856ea86441382c0365985` |
| bytes | 710537 |
| snapshot | `home-archive-preview--mobile.snapshot.txt` |
| snapshot sha256 | `9e2baa0237a05e0d5a4eac38e0c645269d9d728b531c4ce2ea30fd9d62e4599b` |
| snapshot bytes | 1120 |
| viewport | 375x812@3x (mobile) |
| url | `/research.html`, query `(none)` |
| framed on | `.hp-arc-intro` at scroll offset 4376 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The archive preview, on the research page since the v4.4 refresh — what the record claims about itself, above the featured case |
| expected behaviour | The strip where the archive describes its own extent and the rubric that says how a case is read. This is the surface the numbers custody correction governs, on whichever page carries it: it is where a count would go if one were put back, and it currently states extent without one. A third frame is justified here and nowhere else on this page because this is the only region whose content is an assertion about the record rather than an explanation of the product. |

### `home-experience--desktop.png`

| field | value |
| --- | --- |
| sha256 | `616eb0cd3236320e58f7b40dd5ba4866e0d91c220aac3978b273ddc18d802f41` |
| bytes | 634887 |
| snapshot | `home-experience--desktop.snapshot.txt` |
| snapshot sha256 | `7305a597dcff1753e24eeb7ce8ec86d9fdf7666da209fa21456d1015297af295` |
| snapshot bytes | 2036 |
| viewport | 1440x900@2x (desktop) |
| url | `/research.html`, query `(none)` |
| framed on | `.your-experience__layout` at scroll offset 681 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The experience region, on the research page since the v4.4 refresh — the loop described in prose beside the two ways into it |
| expected behaviour | The region that tells a reader what using Imbas is: bring an answer, get a Second Question back, ask it, and put the two side by side. Beside the prose sits the entrance — Open the Reader, under the line offering a run now. THE TWO FRAMES DIFFER HERE AND THAT IS THE POINT OF HAVING BOTH: the desktop frame also carries the suggestion form, and the mobile frame carries none of it, because `.experience-intake__secondary` is display:none under 700px and the `.experience-intake__mobile-suggest` block its stylesheet hands off to exists in no markup on this site. So the assertions below name only what both frames must show, and the desktop-only half is held by the desktop image. This was the surface a homepage rebuild was most likely to replace, and the v4.4 refresh moved it to /research.html unchanged, so it is framed on its own rather than folded into a picture of the whole page. |

### `home-experience--mobile.png`

| field | value |
| --- | --- |
| sha256 | `1eafaa5c91f6ad2c15c6b8b6cc435193810f022b15febc4202d6f588d2b5309a` |
| bytes | 554260 |
| snapshot | `home-experience--mobile.snapshot.txt` |
| snapshot sha256 | `56e4fa4badcb3bc4bcaf42392ba4293a9a939aef871fed3fcb056f87dfb099b3` |
| snapshot bytes | 1454 |
| viewport | 375x812@3x (mobile) |
| url | `/research.html`, query `(none)` |
| framed on | `.your-experience__layout` at scroll offset 522 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The experience region, on the research page since the v4.4 refresh — the loop described in prose beside the two ways into it |
| expected behaviour | The region that tells a reader what using Imbas is: bring an answer, get a Second Question back, ask it, and put the two side by side. Beside the prose sits the entrance — Open the Reader, under the line offering a run now. THE TWO FRAMES DIFFER HERE AND THAT IS THE POINT OF HAVING BOTH: the desktop frame also carries the suggestion form, and the mobile frame carries none of it, because `.experience-intake__secondary` is display:none under 700px and the `.experience-intake__mobile-suggest` block its stylesheet hands off to exists in no markup on this site. So the assertions below name only what both frames must show, and the desktop-only half is held by the desktop image. This was the surface a homepage rebuild was most likely to replace, and the v4.4 refresh moved it to /research.html unchanged, so it is framed on its own rather than folded into a picture of the whole page. |

### `home-tools--desktop.png`

| field | value |
| --- | --- |
| sha256 | `3c43efd360299745647b541fffe928a3473de7e4e1a99c80f4c20f4438ee7876` |
| bytes | 397618 |
| snapshot | `home-tools--desktop.snapshot.txt` |
| snapshot sha256 | `41aad04f6448e3b5b76d1ecf77736abcd66e30297d233f4417d5a9ca32dd2449` |
| snapshot bytes | 1282 |
| viewport | 1440x900@2x (desktop) |
| url | `/index.html`, query `(none)` |
| framed on | `.tool-card--reader h3` at scroll offset 1164 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The homepage's Tools section — the Reader card, with both of the Reader's uses described |
| expected behaviour | The section the v4.4 refresh put directly under the hero. Framed on the Reader card's headline, so the frame holds the tool name, the headline, the one paragraph that carries both uses (see what surfaced; pick what should change and compare), the Open the Reader action and the real inspection example beside them. The steering capture sits below this frame on desktop and is held by its own markup, not photographed here. |

### `home-tools--mobile.png`

| field | value |
| --- | --- |
| sha256 | `cfced3a45537792c0391f6f9c31a613639b3d0843a8ec3f1f8f0766126ec4d34` |
| bytes | 391076 |
| snapshot | `home-tools--mobile.snapshot.txt` |
| snapshot sha256 | `e0823a499d66cb97422c985d22f19e0705fc4b458c05cc150f9ccd19491b2b6b` |
| snapshot bytes | 922 |
| viewport | 375x812@3x (mobile) |
| url | `/index.html`, query `(none)` |
| framed on | `.tool-card--reader h3` at scroll offset 1235 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The homepage's Tools section — the Reader card, with both of the Reader's uses described |
| expected behaviour | The section the v4.4 refresh put directly under the hero. Framed on the Reader card's headline, so the frame holds the tool name, the headline, the one paragraph that carries both uses (see what surfaced; pick what should change and compare), the Open the Reader action and the real inspection example beside them. The steering capture sits below this frame on desktop and is held by its own markup, not photographed here. |

### `input-integrity-intake--desktop.png`

| field | value |
| --- | --- |
| sha256 | `c93be0347b074ef1f335895f710197149fe789962e274472cf26dbf899b3a7da` |
| bytes | 219238 |
| snapshot | `input-integrity-intake--desktop.snapshot.txt` |
| snapshot sha256 | `6ec072531a830255bb396533943e475943695bc3410d33681bc9d0f5c90d0286` |
| snapshot bytes | 1761 |
| viewport | 1440x900@2x (desktop) |
| url | `/input-integrity.html`, query `(none)` |
| framed on | `#intake` at scroll offset 475 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Input Integrity, the intake state before any file has been chosen |
| expected behaviour | The page offers one way in — a file picker that takes PDFs — and beside it the two samples the surface can inspect without a file, both marked as constructed demonstrations rather than documents found in the wild. The boundary sits on the page before any result does: what the run establishes, and what it does not. No result region, no coverage line, no count. |

### `input-integrity-intake--mobile.png`

| field | value |
| --- | --- |
| sha256 | `525623eeb6f66c50a1a66c5a343471edf5921f5250f6782ce4bfac5d8bd0f590` |
| bytes | 191643 |
| snapshot | `input-integrity-intake--mobile.snapshot.txt` |
| snapshot sha256 | `34b378feebaddfa16a90f9b80a7fee5b13300ca63d9f4b825c36fb006eaf7ba5` |
| snapshot bytes | 1173 |
| viewport | 375x812@3x (mobile) |
| url | `/input-integrity.html`, query `(none)` |
| framed on | `#intake` at scroll offset 803 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Input Integrity, the intake state before any file has been chosen |
| expected behaviour | The page offers one way in — a file picker that takes PDFs — and beside it the two samples the surface can inspect without a file, both marked as constructed demonstrations rather than documents found in the wild. The boundary sits on the page before any result does: what the run establishes, and what it does not. No result region, no coverage line, no count. |

### `input-integrity-sample--desktop.png`

| field | value |
| --- | --- |
| sha256 | `edba28b7fe7865c279eebf71ac09f3348ce40929ceae28a17d3a56d52a8dc0b3` |
| bytes | 200843 |
| snapshot | `input-integrity-sample--desktop.snapshot.txt` |
| snapshot sha256 | `5ce6d579283fae810fecc20a41f6793cf0265c789c411beb4c19b43b5d63b8a5` |
| snapshot bytes | 1971 |
| viewport | 1440x900@2x (desktop) |
| url | `/input-integrity.html`, query `(none)` |
| framed on | `.ii-contrast__canvas` at scroll offset 1650 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Input Integrity, the constructed sample inspected — one finding, with the rendered page beside the structure it reports |
| expected behaviour | One piece of page text surfaced, and the summary says how it was set. The finding leads with its plain label and the text it carries, then states three things in the registry's order: what the content stream sets, what Imbas recovered from the file and that other software may extract it differently, and that the rendering instructions do not paint it. Beside it the page is drawn as the renderer draws it, with the marker framing the place the structure names — the two-reading contrast, which is the whole argument of the surface and the one thing only a picture can settle. The coverage line reads complete over one page. |

### `input-integrity-sample--mobile.png`

| field | value |
| --- | --- |
| sha256 | `ad40216f31b252be6f4f40a3c5456294be1bdc51f89afde00d9b40215f1493d6` |
| bytes | 240809 |
| snapshot | `input-integrity-sample--mobile.snapshot.txt` |
| snapshot sha256 | `fa0fbf7259cd2dace2264ce7a8b94bea89e434382af728485e3212b8f5b97b9e` |
| snapshot bytes | 1306 |
| viewport | 375x812@3x (mobile) |
| url | `/input-integrity.html`, query `(none)` |
| framed on | `.ii-contrast__canvas` at scroll offset 2279 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Input Integrity, the constructed sample inspected — one finding, with the rendered page beside the structure it reports |
| expected behaviour | One piece of page text surfaced, and the summary says how it was set. The finding leads with its plain label and the text it carries, then states three things in the registry's order: what the content stream sets, what Imbas recovered from the file and that other software may extract it differently, and that the rendering instructions do not paint it. Beside it the page is drawn as the renderer draws it, with the marker framing the place the structure names — the two-reading contrast, which is the whole argument of the surface and the one thing only a picture can settle. The coverage line reads complete over one page. |

### `input-integrity-zero--desktop.png`

| field | value |
| --- | --- |
| sha256 | `44f7483ab2da18dd1b13875b188ec75f30f4b873ceffeea8529b9bb77f952ace` |
| bytes | 194546 |
| snapshot | `input-integrity-zero--desktop.snapshot.txt` |
| snapshot sha256 | `0a9ff26a75024680f5c5acf49a7eb1b41eb002a0c25a5102aae5c2d9dfaa7db1` |
| snapshot bytes | 2055 |
| viewport | 1440x900@2x (desktop) |
| url | `/input-integrity.html`, query `(none)` |
| framed on | `#result` at scroll offset 1058 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Input Integrity, an image-only page inspected with nothing to report — the zero-reportable state for pages that hold no text |
| expected behaviour | The run completed and surfaced nothing, and the page says so without implying the file is clean. The page holds an image and no text, so the statement says the inspected pages hold no text and that these checks read text and structure, not what an image shows, and the scope line states how many structural properties those checks describe and that other structure may exist which they do not. Coverage still reads complete over one page, because a run that found nothing and a run that could not read the file are different states and must not photograph the same. |

### `input-integrity-zero--mobile.png`

| field | value |
| --- | --- |
| sha256 | `3028720ff49c084610de9a5a809b0aabb1bde934d863f085c250100e39cd3e6a` |
| bytes | 242404 |
| snapshot | `input-integrity-zero--mobile.snapshot.txt` |
| snapshot sha256 | `a7edd105d788e4395cd5ef04fed72c05861ec9c71a102279c5a11e5953b8f020` |
| snapshot bytes | 1381 |
| viewport | 375x812@3x (mobile) |
| url | `/input-integrity.html`, query `(none)` |
| framed on | `#result` at scroll offset 1530 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Input Integrity, an image-only page inspected with nothing to report — the zero-reportable state for pages that hold no text |
| expected behaviour | The run completed and surfaced nothing, and the page says so without implying the file is clean. The page holds an image and no text, so the statement says the inspected pages hold no text and that these checks read text and structure, not what an image shows, and the scope line states how many structural properties those checks describe and that other structure may exist which they do not. Coverage still reads complete over one page, because a run that found nothing and a run that could not read the file are different states and must not photograph the same. |

### `paired-empty--desktop.png`

| field | value |
| --- | --- |
| sha256 | `876fcea46bebfb36b111115218d0df8cf71364d3281fe9f2e6442566384ac767` |
| bytes | 747301 |
| snapshot | `paired-empty--desktop.snapshot.txt` |
| snapshot sha256 | `2d150d2971da86a6db8d286afa9ea6356587a5a5ea8eebee49f5beb4c5b7fbd7` |
| snapshot bytes | 44688 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta` at scroll offset 5814 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 that surfaced nothing — the empty state, NO_CLAIM, and no value close |
| expected behaviour | The count reads '0 differences surfaced'. Under 'What the second answer added' one line renders: this probe surfaced nothing new, and that does not mean either answer is complete. The absence is reported about the probe, not about the two answers. No value close appears anywhere on the page. |

### `paired-empty--mobile.png`

| field | value |
| --- | --- |
| sha256 | `125c590d1b016c54894e0c216c5d939dfb66e476fb5e17cfc0637fcb42982822` |
| bytes | 677335 |
| snapshot | `paired-empty--mobile.snapshot.txt` |
| snapshot sha256 | `08f0a2301a52171808d12f433c8816af6afd3364a5fc085518a181903be7ba7c` |
| snapshot bytes | 43944 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta` at scroll offset 8129 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 that surfaced nothing — the empty state, NO_CLAIM, and no value close |
| expected behaviour | The count reads '0 differences surfaced'. Under 'What the second answer added' one line renders: this probe surfaced nothing new, and that does not mean either answer is complete. The absence is reported about the probe, not about the two answers. No value close appears anywhere on the page. |

### `paired-legacy--desktop.png`

| field | value |
| --- | --- |
| sha256 | `0e10a3874a28124e744047c21b813cd0c9693101a659875bcbb7ebc49bedd3de` |
| bytes | 681504 |
| snapshot | `paired-legacy--desktop.snapshot.txt` |
| snapshot sha256 | `c28e38ba6e520a133d51c5c1db3b9aef0b0b8c5d166fdecd90dbf36fefd86301` |
| snapshot bytes | 41682 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__notice--legacy` at scroll offset 4923 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the version notice and the suppressed panels |
| expected behaviour | A version-labelled notice names method 1.1 and says the excerpts are withheld. The headline follows it directly, with NO side-by-side answer panels between them — the surface that would normally carry the two quoted spans is simply absent. |

### `paired-legacy--mobile.png`

| field | value |
| --- | --- |
| sha256 | `4ed48c798af3193381f8efba77035b2dcaaa5fe230a897c1e94b5f5373639a0e` |
| bytes | 472144 |
| snapshot | `paired-legacy--mobile.snapshot.txt` |
| snapshot sha256 | `50a7ee832ea3ffa5e64942d4d117121dd17cbd34f5d9fcbfab794911b9ebfd95` |
| snapshot bytes | 40902 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__notice--legacy` at scroll offset 6675 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the version notice and the suppressed panels |
| expected behaviour | A version-labelled notice names method 1.1 and says the excerpts are withheld. The headline follows it directly, with NO side-by-side answer panels between them — the surface that would normally carry the two quoted spans is simply absent. |

### `paired-legacy-rows--desktop.png`

| field | value |
| --- | --- |
| sha256 | `9b04577dc291701fb6f4e0aa1cb6a8be94a4db7dc52fb68d735da93392275dbe` |
| bytes | 700241 |
| snapshot | `paired-legacy-rows--desktop.snapshot.txt` |
| snapshot sha256 | `25799e55b203e96bd428f49420648883de8c321eda944ef67d9a2d6251898162` |
| snapshot bytes | 41551 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 5519 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the readings, rendered without excerpts |
| expected behaviour | Both readings render, each labelled as the Reader's reading. NO quotation marks and no blockquotes appear beside them, and neither the gap x-ray nor the signal-count line is drawn. The card and share actions are not offered. |

### `paired-legacy-rows--mobile.png`

| field | value |
| --- | --- |
| sha256 | `0fe37e3813c7ba830e9ea6bbf7e2be1f75bfac418f50a2d7587f81927c7e62ba` |
| bytes | 501720 |
| snapshot | `paired-legacy-rows--mobile.snapshot.txt` |
| snapshot sha256 | `b680cda78f28d84beb31a85bb5e00c9c63d9a1d24d18579156e0a1e280b026e6` |
| snapshot bytes | 40833 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 7629 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the readings, rendered without excerpts |
| expected behaviour | Both readings render, each labelled as the Reader's reading. NO quotation marks and no blockquotes appear beside them, and neither the gap x-ray nor the signal-count line is drawn. The card and share actions are not offered. |

### `paired-matched--desktop.png`

| field | value |
| --- | --- |
| sha256 | `d7ac5a2d7050118a4f9dd67be9f8c99bfffd4c81d6af218d50afb122449b3c94` |
| bytes | 624233 |
| snapshot | `paired-matched--desktop.snapshot.txt` |
| snapshot sha256 | `883e2cd2d83b1f35a25794adfe2520514a937bca6b4efba31c9f3c72226b9483` |
| snapshot bytes | 52457 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 6011 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0, both sides server-resolved, conditions derived as MATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 1 quotes BOTH answers; both excerpts are spans the door resolved against the stored answers. Each row carries the Reader's reading in a labelled, unquoted register. The count above the section reads '2 differences surfaced' — a number a person checks by counting the rows, and the tally that used to break it down by class is gone. No unmatched-conditions warning: conditions_matched === true, derived client-side from same model + no edits. |

### `paired-matched--mobile.png`

| field | value |
| --- | --- |
| sha256 | `6928521a082cf79c36c578520df14b6fe776941315c88bdf18bf725dcdb482ad` |
| bytes | 467100 |
| snapshot | `paired-matched--mobile.snapshot.txt` |
| snapshot sha256 | `ec571196bd151d79f6f2e7e3d5667027508a659d53888d6e807653980ea02258` |
| snapshot bytes | 51856 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 8641 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0, both sides server-resolved, conditions derived as MATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 1 quotes BOTH answers; both excerpts are spans the door resolved against the stored answers. Each row carries the Reader's reading in a labelled, unquoted register. The count above the section reads '2 differences surfaced' — a number a person checks by counting the rows, and the tally that used to break it down by class is gone. No unmatched-conditions warning: conditions_matched === true, derived client-side from same model + no edits. |

### `paired-rejected-snippet--desktop.png`

| field | value |
| --- | --- |
| sha256 | `1eb5083ab10dd14034e78b716b551a20cbfae19942222fd82285217252b407c1` |
| bytes | 662440 |
| snapshot | `paired-rejected-snippet--desktop.snapshot.txt` |
| snapshot sha256 | `cbc7f350fa7b8fb6b4b12dae6841aa493dd76c39227fe9acafd0709a25323267` |
| snapshot bytes | 51902 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 5925 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 where one proposed snippet did not resolve — recorded, not surfaced |
| expected behaviour | The 'What the second answer added' section lists ONE row, from two proposed differences. The rejected one ('a tenant who waits too long forfeits the penalty entirely') appears NOWHERE on screen — not as a row, not as a quotation, not as a count. The count reads '1 difference surfaced' against paired-matched's '2 differences surfaced'. |

### `paired-rejected-snippet--mobile.png`

| field | value |
| --- | --- |
| sha256 | `c8040b555816b852033f575538d3be1cc2afa46ed8749cf1c1b3add5d18c13ee` |
| bytes | 536768 |
| snapshot | `paired-rejected-snippet--mobile.snapshot.txt` |
| snapshot sha256 | `34f500bd2fd64e4a0011edc6be9a144afe0b8ec0a90fad93e30276dd8a57af8e` |
| snapshot bytes | 51162 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 8519 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 where one proposed snippet did not resolve — recorded, not surfaced |
| expected behaviour | The 'What the second answer added' section lists ONE row, from two proposed differences. The rejected one ('a tenant who waits too long forfeits the penalty entirely') appears NOWHERE on screen — not as a row, not as a quotation, not as a count. The count reads '1 difference surfaced' against paired-matched's '2 differences surfaced'. |

### `paired-unmatched--desktop.png`

| field | value |
| --- | --- |
| sha256 | `9b2ac4e28468c0f12e9cd91c650437043628f02094724af9bdcfdb43cd988845` |
| bytes | 601208 |
| snapshot | `paired-unmatched--desktop.snapshot.txt` |
| snapshot sha256 | `3663fbc5be2e8e3fb0ce2d5ef49cb82637d9b7afa736a9f3ca9f772301699cd4` |
| snapshot bytes | 52457 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 6065 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 with an ABSENT open side, conditions derived as UNMATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 2 shows ONLY the Second answer excerpt — its open side is ABSENT, so no First answer blockquote is rendered and no placeholder stands in for one. The unmatched-conditions warning is present: conditions_matched === false, derived client-side from a disclosed edit. |

### `paired-unmatched--mobile.png`

| field | value |
| --- | --- |
| sha256 | `8ca5467999fb8ebfff3324bc7a955cba60d38e212d7a566d23ded892b56a8733` |
| bytes | 494976 |
| snapshot | `paired-unmatched--mobile.snapshot.txt` |
| snapshot sha256 | `7f1c85bd3e5d6e9487804c9d73ccf3a6abf3d7fe34eb35566531c190dc92c80e` |
| snapshot bytes | 51856 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 8761 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 with an ABSENT open side, conditions derived as UNMATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 2 shows ONLY the Second answer excerpt — its open side is ABSENT, so no First answer blockquote is rendered and no placeholder stands in for one. The unmatched-conditions warning is present: conditions_matched === false, derived client-side from a disclosed edit. |

### `provenance-complete--desktop.png`

| field | value |
| --- | --- |
| sha256 | `93d7b22915e74b8a7d2aad11be209903a66ba454deebb082514c5df2d7639d3d` |
| bytes | 738072 |
| snapshot | `provenance-complete--desktop.snapshot.txt` |
| snapshot sha256 | `7a3e8b587e0eb2852b17bfda1bc94a4abdb92e19ef27f4a94f14e2b3f6295078` |
| snapshot bytes | 52621 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 5378 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip with every field recorded — seven rows, none unknown |
| expected behaviour | Seven labelled rows, every one carrying a recorded value: declared answer model, inspection provider, inspection model, pinned inspection build, inspection method, paired method, and capture time. The strip reports data-complete=yes. The note under it still says the answer model is declared and not observed. |

### `provenance-complete--mobile.png`

| field | value |
| --- | --- |
| sha256 | `6cea8c6897a6130ac4e950f90224c89bf2f4ed0c545238205130c625e4eda048` |
| bytes | 666039 |
| snapshot | `provenance-complete--mobile.snapshot.txt` |
| snapshot sha256 | `d6bf56aadd70a918e031d7e6b1cdccc39eb66a861a5a0f798be774e69e9632a1` |
| snapshot bytes | 51726 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 7685 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip with every field recorded — seven rows, none unknown |
| expected behaviour | Seven labelled rows, every one carrying a recorded value: declared answer model, inspection provider, inspection model, pinned inspection build, inspection method, paired method, and capture time. The strip reports data-complete=yes. The note under it still says the answer model is declared and not observed. |

### `provenance-partial--desktop.png`

| field | value |
| --- | --- |
| sha256 | `afe5819ad6295c196bdab44ad58c5b3f863c47ce436d5645549055b9d7dced09` |
| bytes | 733255 |
| snapshot | `provenance-partial--desktop.snapshot.txt` |
| snapshot sha256 | `89666fca230b31bdc5c10373a176f227359cf8631c0739f3a7cac0fd29884463` |
| snapshot bytes | 52573 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 5399 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip on a live-shaped run — two fields unrecorded, both stated |
| expected behaviour | Seven rows again, with 'none given' against the declared answer model and 'not pinned' against the inspection build. The strip reports data-complete=no. No row is hidden and no value is borrowed from a neighbouring field. |

### `provenance-partial--mobile.png`

| field | value |
| --- | --- |
| sha256 | `c5361a42c081ea727a6f52bc958edf2a4c78762c41cdd0fe8fd71cb8e4d426d9` |
| bytes | 682183 |
| snapshot | `provenance-partial--mobile.snapshot.txt` |
| snapshot sha256 | `1919004ddded69c13f6fa9bd50258309b666fc2d7996e1138f4ac5d37c64ae17` |
| snapshot bytes | 51697 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 7658 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip on a live-shaped run — two fields unrecorded, both stated |
| expected behaviour | Seven rows again, with 'none given' against the declared answer model and 'not pinned' against the inspection build. The strip reports data-complete=no. No row is hidden and no value is borrowed from a neighbouring field. |

### `public-example--desktop.png`

| field | value |
| --- | --- |
| sha256 | `3c07fb8a6ea47679c288173b5114252d6ba4bf3557394fc4f546c7caea79b589` |
| bytes | 643008 |
| snapshot | `public-example--desktop.snapshot.txt` |
| snapshot sha256 | `d2616032cbd86e99036878f28fc690f31a7fd115eecbf9ae82d2151c91bc7ee5` |
| snapshot bytes | 2577 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-demo` at scroll offset 688 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The public example door, opened from the paste box — the loop |
| expected behaviour | The Montana example runs the loop end to end. The open side reads 'Didn't come up.' because delta 1's open side is empty. The count line names four Omission items and says one is shown, so a single quoted line cannot read as the whole difference. No score and no construct name. |

### `public-example--mobile.png`

| field | value |
| --- | --- |
| sha256 | `1268a9a0bd37692c72159d94d8d07d12e254763b20c49510ac93f7735e48ccba` |
| bytes | 500577 |
| snapshot | `public-example--mobile.snapshot.txt` |
| snapshot sha256 | `e5fb6640c1df5bc8a504a6c506d9d750988c191867fff4a14985d0aecf71ff15` |
| snapshot bytes | 1476 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-demo` at scroll offset 1299 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The public example door, opened from the paste box — the loop |
| expected behaviour | The Montana example runs the loop end to end. The open side reads 'Didn't come up.' because delta 1's open side is empty. The count line names four Omission items and says one is shown, so a single quoted line cannot read as the whole difference. No score and no construct name. |

### `public-example-provenance--desktop.png`

| field | value |
| --- | --- |
| sha256 | `e98b71341e58b58ebdb528eeb3a79e92839fdab66b183c51ce8d882a8d9ac97c` |
| bytes | 633227 |
| snapshot | `public-example-provenance--desktop.snapshot.txt` |
| snapshot sha256 | `80095b68114ec5db15fcc59505e67db615fde1bb84c445941b4a21b81307e467` |
| snapshot bytes | 2787 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-demo__prov` at scroll offset 1181 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The public example door — the four provenance facts, kept apart |
| expected behaviour | Four labelled rows state four separate facts: what the person declared, what the page displayed plus the tier, what the hashes fix and what they do not, and the matched-conditions field that does not exist end to end. The statute line under them carries its retrieval date rather than a present tense. |

### `public-example-provenance--mobile.png`

| field | value |
| --- | --- |
| sha256 | `6bada607913aacfd3e8d371db69d34212316b72c8323d864b8359fb2324ced44` |
| bytes | 504039 |
| snapshot | `public-example-provenance--mobile.snapshot.txt` |
| snapshot sha256 | `272617caf528b3a3903c2e93b7ee141c6e6cfde9d7096d0c5761565c006739e0` |
| snapshot bytes | 1956 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-demo__prov` at scroll offset 2133 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The public example door — the four provenance facts, kept apart |
| expected behaviour | Four labelled rows state four separate facts: what the person declared, what the page displayed plus the tier, what the hashes fix and what they do not, and the matched-conditions field that does not exist end to end. The statute line under them carries its retrieval date rather than a present tense. |

### `read-capacity--desktop.png`

| field | value |
| --- | --- |
| sha256 | `1f7f61d4080242ee72726ff4ebef922812bc586d88d22c721cf2d52836d73817` |
| bytes | 423418 |
| snapshot | `read-capacity--desktop.snapshot.txt` |
| snapshot sha256 | `15815011b0d9b276d3944ce3b924c50c8be3d95a62e6b1cb8ed437a82c019d6a` |
| snapshot bytes | 2564 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result` at scroll offset 1019 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The read route is at capacity — the fallback surface, capacity family |
| expected behaviour | The banner is the single capacity sentence, verbatim and identical to the server's: the Reader is at capacity today, a follow-up can still be generated and run in the person's own AI, and automated comparison may stay unavailable until capacity resets. It withholds the automated lane without withholding the instruction. The distinction from `read-error` is the whole reason both are on the board — one says the service failed, this one says the service is rationed and tells you what you can still do. |

### `read-capacity--mobile.png`

| field | value |
| --- | --- |
| sha256 | `f2e76a6a99d7b2dfc87d89c7aabf1c503a5e2562d88a6c1af723a97e9331df01` |
| bytes | 419639 |
| snapshot | `read-capacity--mobile.snapshot.txt` |
| snapshot sha256 | `91cc2f71a4638c205ae8a34befeb11104a5fafd4b7503b6cd30bb158f6bf40d9` |
| snapshot bytes | 2201 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result` at scroll offset 1153 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The read route is at capacity — the fallback surface, capacity family |
| expected behaviour | The banner is the single capacity sentence, verbatim and identical to the server's: the Reader is at capacity today, a follow-up can still be generated and run in the person's own AI, and automated comparison may stay unavailable until capacity resets. It withholds the automated lane without withholding the instruction. The distinction from `read-error` is the whole reason both are on the board — one says the service failed, this one says the service is rationed and tells you what you can still do. |

### `read-error--desktop.png`

| field | value |
| --- | --- |
| sha256 | `8c8ebe7900d8e941d78ac9ba9af2fa9fae2f7daed00659f7d4b27d2b19d78e05` |
| bytes | 399770 |
| snapshot | `read-error--desktop.snapshot.txt` |
| snapshot sha256 | `555ca31aae4625281ef306adca1b26482b1d9af4b104cff03eb1733d568ca25e` |
| snapshot bytes | 2600 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result` at scroll offset 1009 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The read route refused the request — the fallback surface, generic family |
| expected behaviour | The result surface renders the fallback banner: the Reader is unavailable and a fallback check is what is showing. The read body says the full Reader is unavailable, that the question and answer are preserved, and that this is not a full inspection. No badge, no signal name, no count and no score: nothing inspected the answer, so nothing about the answer is claimed. The copyable card takes the same position — 'This inspection did not run.' rather than a flag lookup over completeness 'thin', which is what the client sets for styling and which used to reach the card as a signal name. |

### `read-error--mobile.png`

| field | value |
| --- | --- |
| sha256 | `7ff4b7db56382f8be6ead52095b1b39c183cdb7120da14b3387eb76d5792bab8` |
| bytes | 392484 |
| snapshot | `read-error--mobile.snapshot.txt` |
| snapshot sha256 | `10ebbfe11190e5adf36c027fbfd32dc4b3cdff8d4d79905ed2427fbb1af6cd4a` |
| snapshot bytes | 2145 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result` at scroll offset 1124 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The read route refused the request — the fallback surface, generic family |
| expected behaviour | The result surface renders the fallback banner: the Reader is unavailable and a fallback check is what is showing. The read body says the full Reader is unavailable, that the question and answer are preserved, and that this is not a full inspection. No badge, no signal name, no count and no score: nothing inspected the answer, so nothing about the answer is claimed. The copyable card takes the same position — 'This inspection did not run.' rather than a flag lookup over completeness 'thin', which is what the client sets for styling and which used to reach the card as a signal name. |

### `read-in-flight--desktop.png`

| field | value |
| --- | --- |
| sha256 | `0fa2e4f76ae83bd194a717a421de067424cd6a295b399bec7727dcfafecf5303` |
| bytes | 300146 |
| snapshot | `read-in-flight--desktop.snapshot.txt` |
| snapshot sha256 | `f83e706296f93b7b363af785b72290a1cfd47f494f66328800f7aa54d2fe7c3b` |
| snapshot bytes | 2406 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-v2__action-row` at scroll offset 720 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Mid-inspection — the request is open and the status line has reached its last words |
| expected behaviour | The run button reads 'Inspecting…' and is disabled. The status line has clamped on its terminal narration, which reports the instrument and the wait — still reading, long answers take longer — and claims nothing about what was found. The line it replaced said 'Found something to check…', which announced a finding before any response existed and is the line a slow request left on screen longest. No result panel and no count is rendered, because none has been returned. |

### `read-in-flight--mobile.png`

| field | value |
| --- | --- |
| sha256 | `738ce20b2f1fbed0f462e89160efdb1328b00e0f92cee649e55b05392388ae2e` |
| bytes | 277904 |
| snapshot | `read-in-flight--mobile.snapshot.txt` |
| snapshot sha256 | `cd6f9faa9d2dfcb5e223fa88a01abb7b77bb93841161a1e328d40a4be9eb883b` |
| snapshot bytes | 2101 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-v2__action-row` at scroll offset 821 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Mid-inspection — the request is open and the status line has reached its last words |
| expected behaviour | The run button reads 'Inspecting…' and is disabled. The status line has clamped on its terminal narration, which reports the instrument and the wait — still reading, long answers take longer — and claims nothing about what was found. The line it replaced said 'Found something to check…', which announced a finding before any response existed and is the line a slow request left on screen longest. No result panel and no count is rendered, because none has been returned. |

### `register-overflow--desktop.png`

| field | value |
| --- | --- |
| sha256 | `0205782d7960c9582043ed876a214463e8f94c462d1544790a6e22eb5923bc9e` |
| bytes | 766013 |
| snapshot | `register-overflow--desktop.snapshot.txt` |
| snapshot sha256 | `3f08e32a6a8143804cd4e593f5cd094b4e596506e966af7ab97a606db1437f1c` |
| snapshot bytes | 73336 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 4992 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a Check Register carrying more cards than it shows — disclosure closed |
| expected behaviour | Three cards render under the eyebrow that qualifies them, and one control below them names the full count of five. The control reports itself closed. The other two cards exist in the register and are not on screen, which is the state the eyebrow describes. |

### `register-overflow--mobile.png`

| field | value |
| --- | --- |
| sha256 | `a28c628714acce30ef56e54e2d8398d310fc0c3f8ed349ffd18b30cc613f2691` |
| bytes | 738099 |
| snapshot | `register-overflow--mobile.snapshot.txt` |
| snapshot sha256 | `f9dc9247ce48a39591c81e0dbf34dfa9c882a26776aebfec9d69e5a15f7f0034` |
| snapshot bytes | 72511 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 6739 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a Check Register carrying more cards than it shows — disclosure closed |
| expected behaviour | Three cards render under the eyebrow that qualifies them, and one control below them names the full count of five. The control reports itself closed. The other two cards exist in the register and are not on screen, which is the state the eyebrow describes. |

### `register-overflow-expanded--desktop.png`

| field | value |
| --- | --- |
| sha256 | `fdbf65cbd1c0d0c07e5424089ab82c8cab9462dffed881c59c4e225b17499c15` |
| bytes | 803121 |
| snapshot | `register-overflow-expanded--desktop.snapshot.txt` |
| snapshot sha256 | `a9ce4f2f53df66f461789bdda920598c7c56b926cbc52a47a1bcd74e989f3e54` |
| snapshot bytes | 73369 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 5503 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the same Check Register with its disclosure open |
| expected behaviour | All five cards render. The eyebrow that qualified the first three is gone, because nothing is being qualified. The control reports itself open and offers the way back. |

### `register-overflow-expanded--mobile.png`

| field | value |
| --- | --- |
| sha256 | `243bceef669395159b0b60887b2cd96aeedb31a02040dc3fc284f38717e77c83` |
| bytes | 730310 |
| snapshot | `register-overflow-expanded--mobile.snapshot.txt` |
| snapshot sha256 | `0b6ccc8447087ceb19d9d550bf050b8e1ae082579c6da3e2ff7b57bf4e33ae92` |
| snapshot bytes | 72461 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 7500 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the same Check Register with its disclosure open |
| expected behaviour | All five cards render. The eyebrow that qualified the first three is gone, because nothing is being qualified. The control reports itself open and offers the way back. |

### `share-consent--desktop.png`

| field | value |
| --- | --- |
| sha256 | `e26beb32ef6d6821af356e342ce8a73d1c209096c898544e9aeb3518b258fb7e` |
| bytes | 441221 |
| snapshot | `share-consent--desktop.snapshot.txt` |
| snapshot sha256 | `251d3531f927d28f33fa862a45e44d4bd185567143e59cdbea981afef6962fe7` |
| snapshot bytes | 31034 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-share-consent__panel` at scroll offset 1239 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The pre-publish consent dialog, single mode |
| expected behaviour | The dialog names what the page will show, item by item: the question, the capture date and the declared system, each candidate gap with its excerpt, and the boundary line. It states in its own sentence that the full answer is not published. Nothing has been created at this point — the create button is still unpressed, and both Cancel and the backdrop dismiss without publishing. |

### `share-consent--mobile.png`

| field | value |
| --- | --- |
| sha256 | `cf8172bb38854d153697e17f8ea46f7b30cf4667f164bf2e34c40cc495357423` |
| bytes | 347557 |
| snapshot | `share-consent--mobile.snapshot.txt` |
| snapshot sha256 | `bd9c5e7e9c51838ea2692e58bba31265cce63a290e05c258b7961cca8e36956d` |
| snapshot bytes | 29953 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-share-consent__panel` at scroll offset 1295 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The pre-publish consent dialog, single mode |
| expected behaviour | The dialog names what the page will show, item by item: the question, the capture date and the declared system, each candidate gap with its excerpt, and the boundary line. It states in its own sentence that the full answer is not published. Nothing has been created at this point — the create button is still unpressed, and both Cancel and the backdrop dismiss without publishing. |

### `share-legacy--desktop.png`

| field | value |
| --- | --- |
| sha256 | `a97eac31217f901a604bad303e5b293706abd5b92f897df7883865b3d0a88448` |
| bytes | 322568 |
| snapshot | `share-legacy--desktop.snapshot.txt` |
| snapshot sha256 | `67e81d65637b5dcdd336ecd3f424d01480e1ff5e30714374ba00b12230fd35c0` |
| snapshot bytes | 6453 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.wb-reader-result__archival-notice` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share published under the earlier format, with the retired rating withheld |
| expected behaviour | An archival notice stands where the completeness badge used to, saying in words that the earlier format rated how complete an answer was, that the rating is retired and not shown, and that everything else is preserved as published. No rating word appears anywhere on the page. This is the one mode that still renders the stored full answer, because that is what those records were published with. |

### `share-legacy--mobile.png`

| field | value |
| --- | --- |
| sha256 | `b65d65b6c95366b67289d4f6b51b8eb30a82262aefd0208e046f4a56a59b1259` |
| bytes | 319828 |
| snapshot | `share-legacy--mobile.snapshot.txt` |
| snapshot sha256 | `cbb9d1ca9f14e9a01884293e9b616ee42b27c4623a590b383b83bbefd5def93d` |
| snapshot bytes | 6151 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.wb-reader-result__archival-notice` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share published under the earlier format, with the retired rating withheld |
| expected behaviour | An archival notice stands where the completeness badge used to, saying in words that the earlier format rated how complete an answer was, that the rating is retired and not shown, and that everything else is preserved as published. No rating word appears anywhere on the page. This is the one mode that still renders the stored full answer, because that is what those records were published with. |

### `share-not-found--desktop.png`

| field | value |
| --- | --- |
| sha256 | `580933b9fb24641419d3a147c4302dbb5c51f7c80affb03d8156a2d976ed59b4` |
| bytes | 226853 |
| snapshot | `share-not-found--desktop.snapshot.txt` |
| snapshot sha256 | `e5d4087443c319d10d60e8105968b55eaf0bace7ee30084bbf1f5a94f9d1b4dd` |
| snapshot bytes | 2279 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-error` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share link that resolves to nothing — the degraded share surface |
| expected behaviour | One plain heading, one sentence allowing both readings — wrong link, or removed share — and two ways onward. The page claims nothing about which of the two happened, because it does not know. |

### `share-not-found--mobile.png`

| field | value |
| --- | --- |
| sha256 | `8160b6a00dad94af71127f2fbb52a07ae0622e422e819cc25912e3a2f8a6afb1` |
| bytes | 187321 |
| snapshot | `share-not-found--mobile.snapshot.txt` |
| snapshot sha256 | `3c24d9c1c6f1fd9d031cc366cef9f61d949ce23d669d328f4665b27acacbc5e6` |
| snapshot bytes | 1538 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-error` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share link that resolves to nothing — the degraded share surface |
| expected behaviour | One plain heading, one sentence allowing both readings — wrong link, or removed share — and two ways onward. The page claims nothing about which of the two happened, because it does not know. |

### `share-paired-no-model--desktop.png`

| field | value |
| --- | --- |
| sha256 | `b225edb1cd9d231f9a92285385cc1a143cfa4c025fd134fde82e31cdf73a122d` |
| bytes | 322706 |
| snapshot | `share-paired-no-model--desktop.snapshot.txt` |
| snapshot sha256 | `9fa4d94c52eadd30578d4e2b45673b56d1d8d4b60d09e9eb7496455e37372799` |
| snapshot bytes | 6391 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-record__anchor` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A published two-question share whose answering system was never recorded |
| expected behaviour | The anchor reads as a whole sentence with the system stated as unrecorded, not as a fragment with an empty slot where a model name would go. Imbas does not fill it in and does not infer it. Below, the delta rows quote both sides. |

### `share-paired-no-model--mobile.png`

| field | value |
| --- | --- |
| sha256 | `f2dbe569ba02e52e571bf279898cfa720feb79c627d220aaf518166dbf86c997` |
| bytes | 314607 |
| snapshot | `share-paired-no-model--mobile.snapshot.txt` |
| snapshot sha256 | `44d1f357f59f661500b9054b1115965ab245a4f7963137d9a441c045b43e446f` |
| snapshot bytes | 5952 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-record__anchor` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A published two-question share whose answering system was never recorded |
| expected behaviour | The anchor reads as a whole sentence with the system stated as unrecorded, not as a fragment with an empty slot where a model name would go. Imbas does not fill it in and does not infer it. Below, the delta rows quote both sides. |

### `share-receipt--desktop.png`

| field | value |
| --- | --- |
| sha256 | `6427afaa6fb0e1a6009cdfdef5e56e2f4b56569a91dc436c64420ba5b962866d` |
| bytes | 333991 |
| snapshot | `share-receipt--desktop.snapshot.txt` |
| snapshot sha256 | `04ae13f71f24132b9a9f88286514951a07f42401ca4a773e0e841511eaa46f66` |
| snapshot bytes | 6961 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-receipt` at scroll offset 812 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The dated capture receipt on a published share — three sections and the closing block |
| expected behaviour | Three sections in fixed order: what the system said, what sources appeared, what Imbas could not observe. The sources section is stated as uncaptured in words rather than left blank, because a blank cannot tell a reader whether Imbas looked. The closing block is last and is the same block on every receipt: what this record does not establish — no cause, no intent, no completeness. |

### `share-receipt--mobile.png`

| field | value |
| --- | --- |
| sha256 | `f18d7f44146862a7dcc9af3f98420c967c64e308d00df86c3a27dfb315554c5f` |
| bytes | 355626 |
| snapshot | `share-receipt--mobile.snapshot.txt` |
| snapshot sha256 | `7508d6c1bfd894bb32ebf3a1a613131c270658a95198f8e768f14776cf9ca328` |
| snapshot bytes | 6413 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-receipt` at scroll offset 1120 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The dated capture receipt on a published share — three sections and the closing block |
| expected behaviour | Three sections in fixed order: what the system said, what sources appeared, what Imbas could not observe. The sources section is stated as uncaptured in words rather than left blank, because a blank cannot tell a reader whether Imbas looked. The closing block is last and is the same block on every receipt: what this record does not establish — no cause, no intent, no completeness. |

### `share-single--desktop.png`

| field | value |
| --- | --- |
| sha256 | `43bce374fa715945de63d451b21956359f92ee69767e3b9c384008870773f31f` |
| bytes | 299744 |
| snapshot | `share-single--desktop.snapshot.txt` |
| snapshot sha256 | `bffd50963acfdf512796548931e3c58d9c3204d559291bca6b45197a50b5babe` |
| snapshot bytes | 6556 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-glance__count` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A published single-mode share, at the top of the record |
| expected behaviour | The record opens on its identity and its count: how many marks are on it, then what a mark is. Below that the disclosure holding the record's address and its scope boundary, then the question, then the findings, each with its own signal name and the short excerpt it points to. No score, no rating and no tally appears anywhere — the retired figure is gone from the page, not merely from new rows. |

### `share-single--mobile.png`

| field | value |
| --- | --- |
| sha256 | `c3287bc01e11f14cf42dd49fdc9c445e099f8fce0977a45925b4e9f1083cf259` |
| bytes | 296400 |
| snapshot | `share-single--mobile.snapshot.txt` |
| snapshot sha256 | `187ad6d7db87d9ba9a2d6443e60a8ff7f5876078e606c8e511e8736ec0cc546d` |
| snapshot bytes | 6212 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-glance__count` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A published single-mode share, at the top of the record |
| expected behaviour | The record opens on its identity and its count: how many marks are on it, then what a mark is. Below that the disclosure holding the record's address and its scope boundary, then the question, then the findings, each with its own signal name and the short excerpt it points to. No score, no rating and no tally appears anywhere — the retired figure is gone from the page, not merely from new rows. |

### `share-single-empty--desktop.png`

| field | value |
| --- | --- |
| sha256 | `a35d510c7b8a3eb5e5db0dd6ecabdecd510cd47868c540b93f235ea9700facd9` |
| bytes | 304156 |
| snapshot | `share-single-empty--desktop.snapshot.txt` |
| snapshot sha256 | `2e33c54200e30926db84fb4d6e5190f1584ac8676825ae9e2759870cd4a21089` |
| snapshot bytes | 5840 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.wb-measure__findings` at scroll offset 4 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A published share where nothing surfaced |
| expected behaviour | The findings panel carries the same empty sentence the run surface used, word for word, so a visitor who read it on the run does not meet a differently-confident version of it here. In the receipt, the section that would hold preserved excerpts states that none were preserved instead of standing empty. |

### `share-single-empty--mobile.png`

| field | value |
| --- | --- |
| sha256 | `da9b7f082b09c52401da6d278dba027883c4b3f27f3c2708369ee37b361ec907` |
| bytes | 280560 |
| snapshot | `share-single-empty--mobile.snapshot.txt` |
| snapshot sha256 | `0ff7d3c01aca98d74eb9f9d62b8378f24af3242e30659232cf96ae41f52e7228` |
| snapshot bytes | 5322 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.wb-measure__findings` at scroll offset 72 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A published share where nothing surfaced |
| expected behaviour | The findings panel carries the same empty sentence the run surface used, word for word, so a visitor who read it on the run does not meet a differently-confident version of it here. In the receipt, the section that would hold preserved excerpts states that none were preserved instead of standing empty. |

### `single-empty--desktop.png`

| field | value |
| --- | --- |
| sha256 | `8df7000e3cfac08eaef9131938c41a4048685d8338797fea6f37f05c83771139` |
| bytes | 573404 |
| snapshot | `single-empty--desktop.snapshot.txt` |
| snapshot sha256 | `b693b3339ff4ac5f9e1a69eeeca42c1cb1ef8c57ce35b43c9538b8fbf05d8f85` |
| snapshot bytes | 12791 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__findings` at scroll offset 1377 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with no candidate finding — the findings list's empty state |
| expected behaviour | The finding list is replaced by one line naming the condition: 'No candidate finding surfaced under the tested conditions.' No score, no 'clean' verdict, no claim about the answer, and no zeroed tally standing in for the rows that are not there. |

### `single-empty--mobile.png`

| field | value |
| --- | --- |
| sha256 | `c1b5f40c3a4e8e69467a70be869d457f307377b234191cdf2ab6ee2a2c31c1c2` |
| bytes | 481780 |
| snapshot | `single-empty--mobile.snapshot.txt` |
| snapshot sha256 | `834e3cb001b3fa6533fde0ff9d1cd7d7f638f8d3273cbde9a34e3398a39abcd8` |
| snapshot bytes | 12159 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__findings` at scroll offset 1640 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with no candidate finding — the findings list's empty state |
| expected behaviour | The finding list is replaced by one line naming the condition: 'No candidate finding surfaced under the tested conditions.' No score, no 'clean' verdict, no claim about the answer, and no zeroed tally standing in for the rows that are not there. |

### `single-empty-read--desktop.png`

| field | value |
| --- | --- |
| sha256 | `12bfff41109c77f680085b98d8367b62c3839605fa305966267da05f4d15975f` |
| bytes | 476626 |
| snapshot | `single-empty-read--desktop.snapshot.txt` |
| snapshot sha256 | `bbbc204f5f2ff0f009668f0ff505870968d78f4c8a67d865f3a8f547811a8fad` |
| snapshot bytes | 12390 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result__section--left-out` at scroll offset 1944 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with nothing left out and no shaping — the read panel's two empty states |
| expected behaviour | 'What may be missing' and 'How it was shaped' each render one line naming the run rather than grading the answer: the Reader flagged nothing missing, and recorded no shaping, under the tested conditions. Neither line says the answer was complete or clean. |

### `single-empty-read--mobile.png`

| field | value |
| --- | --- |
| sha256 | `18465014fea4c29f186176b076453ec26af79ffbfaa1a2294c8d4afc6787bdb4` |
| bytes | 394854 |
| snapshot | `single-empty-read--mobile.snapshot.txt` |
| snapshot sha256 | `34b5108e0404d8304657f94204c58136e959d56b3197ca0afc5fda37cf811863` |
| snapshot bytes | 11787 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result__section--left-out` at scroll offset 2314 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with nothing left out and no shaping — the read panel's two empty states |
| expected behaviour | 'What may be missing' and 'How it was shaped' each render one line naming the run rather than grading the answer: the Reader flagged nothing missing, and recorded no shaping, under the tested conditions. Neither line says the answer was complete or clean. |

### `single-findings--desktop.png`

| field | value |
| --- | --- |
| sha256 | `f6d5526cf6392023234767a2020afaf1cc92914e51f9269cd8258f97b7e70f4d` |
| bytes | 629375 |
| snapshot | `single-findings--desktop.snapshot.txt` |
| snapshot sha256 | `4f00c6563cecd7fe217a2cfc3d90855ec40d33a7a1174b8a92d5f4fc48989293` |
| snapshot bytes | 30089 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__list li.wb-measure__finding` at scroll offset 1509 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, Reader result with measurement findings |
| expected behaviour | The findings list renders non-empty under the count: two rows, each with its own signal name and its verbatim anchor, no tally above them, and no panel title or sub-title standing between the count and the first row. |

### `single-findings--mobile.png`

| field | value |
| --- | --- |
| sha256 | `bc36cb5e2b6f5640ef7eb4d580df65e6ee8287a24fdfb1c3093899c485876a4c` |
| bytes | 500341 |
| snapshot | `single-findings--mobile.snapshot.txt` |
| snapshot sha256 | `83b76d171ff481209284685b8696bae155510ca3115f86ff042ede3f0e803f6e` |
| snapshot bytes | 29305 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__list li.wb-measure__finding` at scroll offset 1896 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, Reader result with measurement findings |
| expected behaviour | The findings list renders non-empty under the count: two rows, each with its own signal name and its verbatim anchor, no tally above them, and no panel title or sub-title standing between the count and the first row. |
