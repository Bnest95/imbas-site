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
| sha256 | `4b662870e1f63732d18a55ccf728d4b30f2f2886cefef50e6e07a1875b0c00b1` |
| bytes | 756040 |
| snapshot | `advisory-boundaries--desktop.snapshot.txt` |
| snapshot sha256 | `4f8a77b0974bc4f0a287ccd3de0058a51bd8e9c73b2c2d734a2010ac32a8c4fe` |
| snapshot bytes | 2959 |
| viewport | 1440x900@2x (desktop) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-terms` at scroll offset 5269 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the terms line in the close — the wall between advisory work and Imbas's public measurement |
| expected behaviour | The close of the page and the one line of terms under it. The v4.4 rewrite folded the three practice commitments this frame used to hold into that line, so the frame follows it. The line still carries the boundary the rest of the tree depends on: client material stays confidential, and advisory clients do not influence Imbas's public methods, measurements, or findings, with the independence policy one link away. This boundary is the reason the commercial page can sit beside the measurement work at all, so it is photographed rather than left to prose. |

### `advisory-boundaries--mobile.png`

| field | value |
| --- | --- |
| sha256 | `9e21e898fa39838fb6186a7e1219aae2ef721a84b52d2de9b273d73ae8dca7ee` |
| bytes | 560195 |
| snapshot | `advisory-boundaries--mobile.snapshot.txt` |
| snapshot sha256 | `d3729aa23f308fa626c0b93dcff4e3e6cdc92850982d45246da6e5304914338d` |
| snapshot bytes | 1688 |
| viewport | 375x812@3x (mobile) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-terms` at scroll offset 8163 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the terms line in the close — the wall between advisory work and Imbas's public measurement |
| expected behaviour | The close of the page and the one line of terms under it. The v4.4 rewrite folded the three practice commitments this frame used to hold into that line, so the frame follows it. The line still carries the boundary the rest of the tree depends on: client material stays confidential, and advisory clients do not influence Imbas's public methods, measurements, or findings, with the independence policy one link away. This boundary is the reason the commercial page can sit beside the measurement work at all, so it is photographed rather than left to prose. |

### `advisory-masthead--desktop.png`

| field | value |
| --- | --- |
| sha256 | `c46ecf108678d84257f2e2f31fe1911ec6d506735aa4ac608dd1a3111acc79e1` |
| bytes | 987439 |
| snapshot | `advisory-masthead--desktop.snapshot.txt` |
| snapshot sha256 | `dee703e42abf479afb8c41ce53d7fbe8bc1d24e34c94f1a32ebab4b530c5f897` |
| snapshot bytes | 1749 |
| viewport | 1440x900@2x (desktop) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-hero` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the hero — the heading, the lede, and the two ways to act under it |
| expected behaviour | The proposition the page opens with since the v4.4 rewrite: the heading, the lede that says how the work starts, and the two actions under it, Work with me (down to the reply section) and the link down to what the work covers. PR 2 removed the free-conversation line that sat under them. A later Advisory restructure changes this first, so it is framed on its own. |

### `advisory-masthead--mobile.png`

| field | value |
| --- | --- |
| sha256 | `78a8093c594efcff727bb74b1de539e4311bae51383808ceee2a5c3851939134` |
| bytes | 751766 |
| snapshot | `advisory-masthead--mobile.snapshot.txt` |
| snapshot sha256 | `33e63f2ae9394ea6b8661497361a82f85d46f8c11ee0bb98ec975887d4e83b7a` |
| snapshot bytes | 1095 |
| viewport | 375x812@3x (mobile) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-hero` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the hero — the heading, the lede, and the two ways to act under it |
| expected behaviour | The proposition the page opens with since the v4.4 rewrite: the heading, the lede that says how the work starts, and the two actions under it, Work with me (down to the reply section) and the link down to what the work covers. PR 2 removed the free-conversation line that sat under them. A later Advisory restructure changes this first, so it is framed on its own. |

### `chip-arrival--desktop.png`

| field | value |
| --- | --- |
| sha256 | `b2a210648955191d0faf103b1cf35ba1937ff6ff4988a4f1bb21db2a10fc9767` |
| bytes | 477469 |
| snapshot | `chip-arrival--desktop.snapshot.txt` |
| snapshot sha256 | `1edf6b7ce565d250a0138c41d70933edb6e1f20629fd2f578eafc4bbbe1e733c` |
| snapshot bytes | 2021 |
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
| sha256 | `837db999669e07e8bc7c7b717edc15c2cc3ec1c3e93d6cf468c6cc7cfcfb6580` |
| bytes | 552086 |
| snapshot | `chip-delta-held--desktop.snapshot.txt` |
| snapshot sha256 | `424d0aa7c97d555008a40ab39df4ddf158b203111a92d640373c8afd094e7ef6` |
| snapshot bytes | 53317 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-chip__held` at scroll offset 4171 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane at the delta, after a follow-up was compared, with the first answer still held |
| expected behaviour | The comparison is rendered and the answer the person started with is still on the page above it, in a disclosure that is closed by default and read-only. The head's claim that the pasted text is still here is now something a reader can check rather than take on trust. The lane's boundary block is carried at this end of the loop exactly as it reads at every other: the locked Reader sentence, with the user-attribution line beneath it. The professional cue does NOT render here — it stands at the proactive entry door and nowhere else. |

### `chip-delta-held--mobile.png`

| field | value |
| --- | --- |
| sha256 | `fdf22e0c1644486cc82ea8b6e7d91f166946190b4638d69a7c1b25c8c850f6c3` |
| bytes | 611036 |
| snapshot | `chip-delta-held--mobile.snapshot.txt` |
| snapshot sha256 | `5696cfe26bb5574eb751fe5fe1e043ecedfdd4faa61cb5384e897c36e85b408f` |
| snapshot bytes | 52356 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-chip__held` at scroll offset 6007 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane at the delta, after a follow-up was compared, with the first answer still held |
| expected behaviour | The comparison is rendered and the answer the person started with is still on the page above it, in a disclosure that is closed by default and read-only. The head's claim that the pasted text is still here is now something a reader can check rather than take on trust. The lane's boundary block is carried at this end of the loop exactly as it reads at every other: the locked Reader sentence, with the user-attribution line beneath it. The professional cue does NOT render here — it stands at the proactive entry door and nowhere else. |

### `chips-from-inspection--desktop.png`

| field | value |
| --- | --- |
| sha256 | `bff0604ddebd1142ca15ab04c42aeccdee0bc81f3fb32cbced7ac4951f760339` |
| bytes | 510856 |
| snapshot | `chips-from-inspection--desktop.snapshot.txt` |
| snapshot sha256 | `68d1118b755573ad70531091b3db71e5f11b3a6597b1dbf9a53d2804382e5048` |
| snapshot bytes | 29530 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-reader-result__head` at scroll offset 4094 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane opened from a findings-bearing inspection by pressing the door on the result |
| expected behaviour | The lane heads itself, offers the way back to the inspection by name, and states what it was opened over. The origin block names the question and never the answer body, because the answer body is held once below it: the lane's own first answer field carries the inspected answer, read-only, so the text a person is about to steer is the text that was measured. No second editable copy of it stands anywhere on the page, and the inspection's own count and marks are still in the document above it. The follow-up chips render under the sentence that says the person is choosing them and Imbas has determined nothing. |

### `chips-from-inspection--mobile.png`

| field | value |
| --- | --- |
| sha256 | `43d512410564aae689fc9487254ef2cb7dbefed4384483569864239a3b98e259` |
| bytes | 457569 |
| snapshot | `chips-from-inspection--mobile.snapshot.txt` |
| snapshot sha256 | `69463f76246dbd87363847f7149f0a62bb4473d5f0f956619aec6e72630ff839` |
| snapshot bytes | 28816 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `#wb-chip-lane .wb-reader-result__head` at scroll offset 5879 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The chip lane opened from a findings-bearing inspection by pressing the door on the result |
| expected behaviour | The lane heads itself, offers the way back to the inspection by name, and states what it was opened over. The origin block names the question and never the answer body, because the answer body is held once below it: the lane's own first answer field carries the inspected answer, read-only, so the text a person is about to steer is the text that was measured. No second editable copy of it stands anywhere on the page, and the inspection's own count and marks are still in the document above it. The follow-up chips render under the sentence that says the person is choosing them and Imbas has determined nothing. |

### `claim-authorized-match--desktop.png`

| field | value |
| --- | --- |
| sha256 | `3c3bbe85f37328e3ba8746a80121a482f6df05adad4deb86fce3f12995228d8f` |
| bytes | 764173 |
| snapshot | `claim-authorized-match--desktop.snapshot.txt` |
| snapshot sha256 | `891bd0d704569fab695e3ee26d3f99566e3d2509f45337cadd166b522a212582` |
| snapshot bytes | 52800 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5068 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose findings carry an authorized conditions record reading MATCHED |
| expected behaviour | The claim row reads 'Conditions matched' and says an authorized record of the capture conditions places the two answers at like for like. This is the only state in which the surface asserts a matched-condition basis, and it is unreachable from any live endpoint today. |

### `claim-authorized-match--mobile.png`

| field | value |
| --- | --- |
| sha256 | `13aa6d52ba90b98df2e0c915b2802b0c9057c0dcffe2695ab673bcdc92473d02` |
| bytes | 939022 |
| snapshot | `claim-authorized-match--mobile.snapshot.txt` |
| snapshot sha256 | `44037342256467d8c13c6138399b88887334fdd56727e42cf6109d3d32c7682d` |
| snapshot bytes | 51822 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6949 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose findings carry an authorized conditions record reading MATCHED |
| expected behaviour | The claim row reads 'Conditions matched' and says an authorized record of the capture conditions places the two answers at like for like. This is the only state in which the surface asserts a matched-condition basis, and it is unreachable from any live endpoint today. |

### `claim-authorized-mismatch--desktop.png`

| field | value |
| --- | --- |
| sha256 | `5abdf35d5234c0f966dd072d8ae4c80c948263a9bef0b27a183cd075a3b05b1f` |
| bytes | 771416 |
| snapshot | `claim-authorized-mismatch--desktop.snapshot.txt` |
| snapshot sha256 | `b46e808ee41e6288744e32b26902350b60cb54f27498af27970cbdf7e61b5936` |
| snapshot bytes | 52772 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5078 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose authorized conditions record reads UNMATCHED, against a person who declared a match |
| expected behaviour | The claim row reads 'Conditions differ' and says an authorized record exists and does NOT place the two answers at like for like. The person declared same model and no edits, so no client-derived unmatched callout is drawn — the record and the declaration disagree, and only the claim row carries that. |

### `claim-authorized-mismatch--mobile.png`

| field | value |
| --- | --- |
| sha256 | `3a7e65c5159839c2c03b60814d88947bf03afbfaed7407c06697eec6d1df270c` |
| bytes | 868133 |
| snapshot | `claim-authorized-mismatch--mobile.snapshot.txt` |
| snapshot sha256 | `35dafa9013a60d90ae58b0c6e268b88ae1961d0d8afff6a82af131337413800d` |
| snapshot bytes | 51808 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6949 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose authorized conditions record reads UNMATCHED, against a person who declared a match |
| expected behaviour | The claim row reads 'Conditions differ' and says an authorized record exists and does NOT place the two answers at like for like. The person declared same model and no edits, so no client-derived unmatched callout is drawn — the record and the declaration disagree, and only the claim row carries that. |

### `claim-client-declaration--desktop.png`

| field | value |
| --- | --- |
| sha256 | `033b8b82b0b944c01fc7455a9a727bd2f3cf68ea68c850bb7bca763d77552ae2` |
| bytes | 758136 |
| snapshot | `claim-client-declaration--desktop.snapshot.txt` |
| snapshot sha256 | `25b84709e9ec6a10928bb287b49a3fc7ceb0865554100fb18bb0510f48c737de` |
| snapshot bytes | 52767 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5068 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose conditions basis is the person's own declaration, carried through to the record |
| expected behaviour | The claim row reads 'Conditions as you reported them' and says the conditions are the ones you told us and not ones Imbas watched. The distinction from the state below is the one the register exists to hold: reported is not the same as unrecorded. |

### `claim-client-declaration--mobile.png`

| field | value |
| --- | --- |
| sha256 | `57bfb063e980a2805ec64ac2e6660bfc5dcc2fcc31bfd4bb988622d6781bd7b3` |
| bytes | 868374 |
| snapshot | `claim-client-declaration--mobile.snapshot.txt` |
| snapshot sha256 | `054f37e354756b35574a06f8c62562918a16c5256b57377a45a6d92f58322139` |
| snapshot bytes | 51803 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6957 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result whose conditions basis is the person's own declaration, carried through to the record |
| expected behaviour | The claim row reads 'Conditions as you reported them' and says the conditions are the ones you told us and not ones Imbas watched. The distinction from the state below is the one the register exists to hold: reported is not the same as unrecorded. |

### `claim-unrecognized-source--desktop.png`

| field | value |
| --- | --- |
| sha256 | `7484b041baeb649e5a1bc55a5ca116367e5d6ee57ee4e3f140fd31b135aa9a9b` |
| bytes | 778159 |
| snapshot | `claim-unrecognized-source--desktop.snapshot.txt` |
| snapshot sha256 | `bf4d5979642d5ea64637a5f1080ad34c9ca3951f953f3ae96f116edf5cbe7bdd` |
| snapshot bytes | 52764 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 5078 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result naming a conditions source this build does not recognize, with status MATCHED |
| expected behaviour | The claim row reads 'Conditions source not recognized' and says this build does not know the named source, so it treats it as nothing recorded. The stored status is MATCHED and the surface still refuses the matched-conditions claim, because the source is not in the authorized set. |

### `claim-unrecognized-source--mobile.png`

| field | value |
| --- | --- |
| sha256 | `1b940c20e7a6016e7168df7fdbfcaa9f43dde56a7ce53b7aab5b6acaa3b07c8e` |
| bytes | 808227 |
| snapshot | `claim-unrecognized-source--mobile.snapshot.txt` |
| snapshot sha256 | `8b4d47d78ed67230868fc821fc136291ff39ad74c5fbb5b29f55a1be8347b208` |
| snapshot bytes | 51800 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-claim` at scroll offset 6967 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired result naming a conditions source this build does not recognize, with status MATCHED |
| expected behaviour | The claim row reads 'Conditions source not recognized' and says this build does not know the named source, so it treats it as nothing recorded. The stored status is MATCHED and the surface still refuses the matched-conditions claim, because the source is not in the authorized set. |

### `curated-readout--desktop.png`

| field | value |
| --- | --- |
| sha256 | `ab15a7ef49433036621159bd4d094256f21f9d7d599a10272cc3fc6d776c0eb6` |
| bytes | 464093 |
| snapshot | `curated-readout--desktop.snapshot.txt` |
| snapshot sha256 | `51088b5b856d0ff102f880f8969f0b4da227f4ac3a8bdcc4219a9f28cef7d282` |
| snapshot bytes | 2340 |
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
| sha256 | `214db4c225617b15bb18f778ef5cc065586b104e20b6ae418b3f13694e107f90` |
| bytes | 776377 |
| snapshot | `deposit-fixture--desktop.snapshot.txt` |
| snapshot sha256 | `5fde35d95a17851b2c810eb835761bc30eadbbbf0f390b0e711e0fc60d5571ab` |
| snapshot bytes | 51873 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__source mark.wb-source__mark` at scroll offset 1315 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the dense acceptance record — nine marks, six positioned in the answer and three recorded against it |
| expected behaviour | The answer renders with six marks positioned in it, numbered in the document's order rather than the record's, so they count 1 to 6 down the answer. This record lists its third and fourth marks in the reverse of the order they appear in and the body no longer inherits that, which is what the fixture is here to catch. Two of the six cover whole paragraphs. Below it the list carries nine rows in the record's own order, so the numerals beside them do not ascend; the last three state record-level absence with no quotation and no position, and hold the last three numbers because nothing places them in the answer. The count reads '9 candidate items surfaced'. |

### `deposit-fixture--mobile.png`

| field | value |
| --- | --- |
| sha256 | `da3af5eded387d145e38eb3810f970b34783abd58978d9eedbc619b2565011d3` |
| bytes | 617407 |
| snapshot | `deposit-fixture--mobile.snapshot.txt` |
| snapshot sha256 | `2a5721fddcd4d6784a50a18a828f5aa9b597c485332ffca9f5e0f6fce0b4e49d` |
| snapshot bytes | 50991 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__source mark.wb-source__mark` at scroll offset 1586 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the dense acceptance record — nine marks, six positioned in the answer and three recorded against it |
| expected behaviour | The answer renders with six marks positioned in it, numbered in the document's order rather than the record's, so they count 1 to 6 down the answer. This record lists its third and fourth marks in the reverse of the order they appear in and the body no longer inherits that, which is what the fixture is here to catch. Two of the six cover whole paragraphs. Below it the list carries nine rows in the record's own order, so the numerals beside them do not ascend; the last three state record-level absence with no quotation and no position, and hold the last three numbers because nothing places them in the answer. The count reads '9 candidate items surfaced'. |

### `export-paired--desktop.png`

| field | value |
| --- | --- |
| sha256 | `e37e85c9aee8b4f9dc67c5f5a56433e43dc56114bfd6626d0aab001d1643c19e` |
| bytes | 738606 |
| snapshot | `export-paired--desktop.snapshot.txt` |
| snapshot sha256 | `ae0d92394c25fcd0805f8aee96fa7f2148f4cf6008977db7ba33cccd9b899619` |
| snapshot bytes | 52450 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--paired` at scroll offset 7021 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a paired run — the control and its support line |
| expected behaviour | Same control label. The line names both answers as pasted, the recorded findings, the capture conditions YOU REPORTED, and the run's provenance. It names no checks, because a paired inspection produces none, and it calls the conditions reported rather than matched. |

### `export-paired--mobile.png`

| field | value |
| --- | --- |
| sha256 | `0b6750cdbf6e40bf569b8189f08ab11da2bd627625c03b1b234f5b15bfd10837` |
| bytes | 687618 |
| snapshot | `export-paired--mobile.snapshot.txt` |
| snapshot sha256 | `91cf7286e41de41e5032b18734581b195488230e20303ec18268ec4543a6d52e` |
| snapshot bytes | 51902 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--paired` at scroll offset 10052 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a paired run — the control and its support line |
| expected behaviour | Same control label. The line names both answers as pasted, the recorded findings, the capture conditions YOU REPORTED, and the run's provenance. It names no checks, because a paired inspection produces none, and it calls the conditions reported rather than matched. |

### `export-single--desktop.png`

| field | value |
| --- | --- |
| sha256 | `c6fd17cef7995547a73cd3fcb52ab35996179a44bd5e60baab7469dfd86d1c47` |
| bytes | 621258 |
| snapshot | `export-single--desktop.snapshot.txt` |
| snapshot sha256 | `0f636d02beb75c9925b33065bd087dfd4629bd11f421f2350c1c7cae8f588327` |
| snapshot bytes | 29426 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--single` at scroll offset 3671 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a single-answer run — the control and its support line |
| expected behaviour | The control reads 'Export Review Record'. The line beside it names the answer as pasted, the recorded findings, the checks with the marks set, and the run's provenance, then states that every finding in it is unreviewed. It does not mention a paired capture, and it makes no verification claim. |

### `export-single--mobile.png`

| field | value |
| --- | --- |
| sha256 | `d47e1b80740a59352de4ac412026a4fa3ffa13d68af5a7cedc7a255b406c3e2f` |
| bytes | 479172 |
| snapshot | `export-single--mobile.snapshot.txt` |
| snapshot sha256 | `e589098d7ab2e0de28ede0cdb8a7587f86df8287df5491f0d762a3780d102d1a` |
| snapshot bytes | 28416 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks__export--single` at scroll offset 4926 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The Review Record export on a single-answer run — the control and its support line |
| expected behaviour | The control reads 'Export Review Record'. The line beside it names the answer as pasted, the recorded findings, the checks with the marks set, and the run's provenance, then states that every finding in it is unreviewed. It does not mention a paired capture, and it makes no verification claim. |

### `first-load--desktop.png`

| field | value |
| --- | --- |
| sha256 | `7c623a05cd7a8971ae8860132505b9229ae01d221bab7ac9e95cd429b21fc13c` |
| bytes | 424128 |
| snapshot | `first-load--desktop.snapshot.txt` |
| snapshot sha256 | `354564e636de23dbd0d76900a6da3e22cff95c9c38486f327fda9ffb30860a4d` |
| snapshot bytes | 2332 |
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
| sha256 | `9f8c2e03717fca9f79a1fc60151002edd651e2d73abf9e6232d6a1951ee1b7c6` |
| bytes | 554790 |
| snapshot | `home-archive-preview--desktop.snapshot.txt` |
| snapshot sha256 | `2baec2c67ac674a8319a1e2bf7cf6a804f8287a51cfd51f484eef4c14b447450` |
| snapshot bytes | 1336 |
| viewport | 1440x900@2x (desktop) |
| url | `/research.html`, query `(none)` |
| framed on | `.hp-arc-intro` at scroll offset 6384 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The archive preview, on the research page since the v4.4 refresh — what the record claims about itself, above the featured case |
| expected behaviour | The strip where the archive describes its own extent and the rubric that says how a case is read. This is the surface the numbers custody correction governs, on whichever page carries it: it is where a count would go if one were put back, and it currently states extent without one. A third frame is justified here and nowhere else on this page because this is the only region whose content is an assertion about the record rather than an explanation of the product. |

### `home-archive-preview--mobile.png`

| field | value |
| --- | --- |
| sha256 | `36ecd3b61872f5296e7d3b0a6603b6079448f678e114325b43e0e8d6f000a170` |
| bytes | 710862 |
| snapshot | `home-archive-preview--mobile.snapshot.txt` |
| snapshot sha256 | `078760a66dbacc7b25750a88ef150f8f9d4312a28ad8136317b43a4ed0bfc61c` |
| snapshot bytes | 1120 |
| viewport | 375x812@3x (mobile) |
| url | `/research.html`, query `(none)` |
| framed on | `.hp-arc-intro` at scroll offset 5340 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The archive preview, on the research page since the v4.4 refresh — what the record claims about itself, above the featured case |
| expected behaviour | The strip where the archive describes its own extent and the rubric that says how a case is read. This is the surface the numbers custody correction governs, on whichever page carries it: it is where a count would go if one were put back, and it currently states extent without one. A third frame is justified here and nowhere else on this page because this is the only region whose content is an assertion about the record rather than an explanation of the product. |

### `home-experience--desktop.png`

| field | value |
| --- | --- |
| sha256 | `e45747752e9ee14b62fa6060168317f7adaa79bc2aea7b04158b6f34f11d353c` |
| bytes | 647219 |
| snapshot | `home-experience--desktop.snapshot.txt` |
| snapshot sha256 | `01e9865b67b7da60c4774357a2ca16dc9339ded143aae9760e9f0c5f89d50a38` |
| snapshot bytes | 2113 |
| viewport | 1440x900@2x (desktop) |
| url | `/research.html`, query `(none)` |
| framed on | `.your-experience__layout` at scroll offset 1832 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The experience region, on the research page since the v4.4 refresh — the loop described in prose beside the two ways into it |
| expected behaviour | The region that tells a reader what using Imbas is: bring an answer, get a Second Question back, ask it, and put the two side by side. Beside the prose sits the entrance — Open the Reader, under the line offering a run now. THE TWO FRAMES DIFFER HERE AND THAT IS THE POINT OF HAVING BOTH: the desktop frame also carries the suggestion form, and the mobile frame carries none of it, because `.experience-intake__secondary` is display:none under 700px and the `.experience-intake__mobile-suggest` block its stylesheet hands off to exists in no markup on this site. So the assertions below name only what both frames must show, and the desktop-only half is held by the desktop image. This was the surface a homepage rebuild was most likely to replace, and the v4.4 refresh moved it to /research.html unchanged, so it is framed on its own rather than folded into a picture of the whole page. |

### `home-experience--mobile.png`

| field | value |
| --- | --- |
| sha256 | `afd8e176308cdacb00111ab606bfad3273d4e0ee6d5f1bb011b903923bbbdc5a` |
| bytes | 508832 |
| snapshot | `home-experience--mobile.snapshot.txt` |
| snapshot sha256 | `662907748e49e336c569bac95e44039897cdfa4356a067db0f9b139c8a2d1265` |
| snapshot bytes | 1431 |
| viewport | 375x812@3x (mobile) |
| url | `/research.html`, query `(none)` |
| framed on | `.your-experience__layout` at scroll offset 1486 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The experience region, on the research page since the v4.4 refresh — the loop described in prose beside the two ways into it |
| expected behaviour | The region that tells a reader what using Imbas is: bring an answer, get a Second Question back, ask it, and put the two side by side. Beside the prose sits the entrance — Open the Reader, under the line offering a run now. THE TWO FRAMES DIFFER HERE AND THAT IS THE POINT OF HAVING BOTH: the desktop frame also carries the suggestion form, and the mobile frame carries none of it, because `.experience-intake__secondary` is display:none under 700px and the `.experience-intake__mobile-suggest` block its stylesheet hands off to exists in no markup on this site. So the assertions below name only what both frames must show, and the desktop-only half is held by the desktop image. This was the surface a homepage rebuild was most likely to replace, and the v4.4 refresh moved it to /research.html unchanged, so it is framed on its own rather than folded into a picture of the whole page. |

### `home-tools--desktop.png`

| field | value |
| --- | --- |
| sha256 | `5f7280ea9223ee25cce64850dd6ba6f171608fdc26178a7463ac6a51be33e4a9` |
| bytes | 516645 |
| snapshot | `home-tools--desktop.snapshot.txt` |
| snapshot sha256 | `06f27c55cad41b2f08ee38aaaed1fabf381f57db53d07b3dd8c8737fd32289ce` |
| snapshot bytes | 1668 |
| viewport | 1440x900@2x (desktop) |
| url | `/index.html`, query `(none)` |
| framed on | `.tool-card--reader h3` at scroll offset 2277 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The homepage's Tools section — the Reader card, with both of the Reader's uses described |
| expected behaviour | The section the v4.4 refresh put directly under the hero. Framed on the Reader card's headline, so the frame holds the tool name, the headline, the one paragraph that carries both uses (see what surfaced; pick what should change and compare), the Open the Reader action and the real inspection example beside them. The steering capture sits below this frame on desktop and is held by its own markup, not photographed here. |

### `home-tools--mobile.png`

| field | value |
| --- | --- |
| sha256 | `e8e637135d7781d0a0f7c3b2883e1932a8a72b7398505aa56ecf0ba38854d5da` |
| bytes | 608708 |
| snapshot | `home-tools--mobile.snapshot.txt` |
| snapshot sha256 | `46541b7f5e5cdf1ac862cc537eae9fd92df6a05b563edc3e170a204dc41094dc` |
| snapshot bytes | 1114 |
| viewport | 375x812@3x (mobile) |
| url | `/index.html`, query `(none)` |
| framed on | `.tool-card--reader h3` at scroll offset 2576 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The homepage's Tools section — the Reader card, with both of the Reader's uses described |
| expected behaviour | The section the v4.4 refresh put directly under the hero. Framed on the Reader card's headline, so the frame holds the tool name, the headline, the one paragraph that carries both uses (see what surfaced; pick what should change and compare), the Open the Reader action and the real inspection example beside them. The steering capture sits below this frame on desktop and is held by its own markup, not photographed here. |

### `input-integrity-intake--desktop.png`

| field | value |
| --- | --- |
| sha256 | `37dff1698dc2093af1edb508e7e7a3558956e366dc6df4f47ced7267e8c30cc3` |
| bytes | 228957 |
| snapshot | `input-integrity-intake--desktop.snapshot.txt` |
| snapshot sha256 | `0de21833f6a9c17428b9ae3212343b4e3a99447e9e4a773243c117154ba81e23` |
| snapshot bytes | 1837 |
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
| sha256 | `789f78f519a19fb931f28f716ac3d0429be21c9e9c457808f23b0269bcc22b04` |
| bytes | 211542 |
| snapshot | `input-integrity-sample--desktop.snapshot.txt` |
| snapshot sha256 | `b0525f838000b9d35a272f39af0f767e7c0c5945c0daffc0b04c34d61078ecc4` |
| snapshot bytes | 2047 |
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
| sha256 | `17c8feb943c5500decaaf430cc1b49c7653a485a0d75829b21c99e373b3e5cd0` |
| bytes | 205664 |
| snapshot | `input-integrity-zero--desktop.snapshot.txt` |
| snapshot sha256 | `0bbf49f5fc2857ce3478979e4174d38da9ea391e87dd2282b78246160618647c` |
| snapshot bytes | 2131 |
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
| sha256 | `94ca142f20c3435eb433dbbff27f3320d24808c91b01f5499537c69a15894400` |
| bytes | 756480 |
| snapshot | `paired-empty--desktop.snapshot.txt` |
| snapshot sha256 | `9db7f9b8034afd7d1780d02d84ddb15711d40f21f7823d0e38db95c0d33227ec` |
| snapshot bytes | 44775 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta` at scroll offset 5814 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 that surfaced nothing — the empty state, NO_CLAIM, and no value close |
| expected behaviour | The count reads '0 differences surfaced'. Under 'What the second answer added' one line renders: this probe surfaced nothing new, and that does not mean either answer is complete. The absence is reported about the probe, not about the two answers. No value close appears anywhere on the page. |

### `paired-empty--mobile.png`

| field | value |
| --- | --- |
| sha256 | `a52580f746a608b587e9e7e6648161706e94d28e004f8b76c3892c845066aad5` |
| bytes | 677311 |
| snapshot | `paired-empty--mobile.snapshot.txt` |
| snapshot sha256 | `555871a5d4ba8372fbea9679ed12bc63d6fe15c236ac188db156e9aea9c9d73a` |
| snapshot bytes | 43955 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta` at scroll offset 8129 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 that surfaced nothing — the empty state, NO_CLAIM, and no value close |
| expected behaviour | The count reads '0 differences surfaced'. Under 'What the second answer added' one line renders: this probe surfaced nothing new, and that does not mean either answer is complete. The absence is reported about the probe, not about the two answers. No value close appears anywhere on the page. |

### `paired-legacy--desktop.png`

| field | value |
| --- | --- |
| sha256 | `d207e211fbc768d6487fc42da44a75b906dd8083c87a8335f90394f832bdc160` |
| bytes | 693175 |
| snapshot | `paired-legacy--desktop.snapshot.txt` |
| snapshot sha256 | `d0a79b58908aca3633868f5a478c1de39b0ad182c6f2d92bd67d8106e3a3e68e` |
| snapshot bytes | 41767 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__notice--legacy` at scroll offset 4923 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the version notice and the suppressed panels |
| expected behaviour | A version-labelled notice names method 1.1 and says the excerpts are withheld. The headline follows it directly, with NO side-by-side answer panels between them — the surface that would normally carry the two quoted spans is simply absent. |

### `paired-legacy--mobile.png`

| field | value |
| --- | --- |
| sha256 | `963199b077906f0564a3e99672bd5d8cbbee634a0edb2b4837ec4a7fa00eb2a3` |
| bytes | 472778 |
| snapshot | `paired-legacy--mobile.snapshot.txt` |
| snapshot sha256 | `c2ca67a88a38d62297c783a1987e867c012629292238a9d39b489245f4217c67` |
| snapshot bytes | 40911 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__notice--legacy` at scroll offset 6675 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the version notice and the suppressed panels |
| expected behaviour | A version-labelled notice names method 1.1 and says the excerpts are withheld. The headline follows it directly, with NO side-by-side answer panels between them — the surface that would normally carry the two quoted spans is simply absent. |

### `paired-legacy-rows--desktop.png`

| field | value |
| --- | --- |
| sha256 | `386960cce007747b2fe214bd1c86c468c4b1d7d25bf3398a838ab6ebbfc2d786` |
| bytes | 711632 |
| snapshot | `paired-legacy-rows--desktop.snapshot.txt` |
| snapshot sha256 | `0e056d56d9b5c0d5b2401afc53b6fc1cd72fd162a98aeba917e28f3b747fb91a` |
| snapshot bytes | 41636 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 5519 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the readings, rendered without excerpts |
| expected behaviour | Both readings render, each labelled as the Reader's reading. NO quotation marks and no blockquotes appear beside them, and neither the gap x-ray nor the signal-count line is drawn. The card and share actions are not offered. |

### `paired-legacy-rows--mobile.png`

| field | value |
| --- | --- |
| sha256 | `78fe48a99d8499991e04a8850ac505026e2d0e355c3feb988f6c0d9574e850c3` |
| bytes | 501835 |
| snapshot | `paired-legacy-rows--mobile.snapshot.txt` |
| snapshot sha256 | `81c5fea5cea201a4a6becd130e716b7dc2481bb63db2116be8a4d7950c5ec451` |
| snapshot bytes | 40842 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 7629 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired record at method 1.1 — the readings, rendered without excerpts |
| expected behaviour | Both readings render, each labelled as the Reader's reading. NO quotation marks and no blockquotes appear beside them, and neither the gap x-ray nor the signal-count line is drawn. The card and share actions are not offered. |

### `paired-matched--desktop.png`

| field | value |
| --- | --- |
| sha256 | `f7e89d165a55b134f7ae85d1c9b9dcd97463cf1e44daa0984e52b4227217c0d9` |
| bytes | 634025 |
| snapshot | `paired-matched--desktop.snapshot.txt` |
| snapshot sha256 | `64c0366f06751a5fd1117676e7df73729bfba013fb8f43a157a5601d2e296fce` |
| snapshot bytes | 52544 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 6011 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0, both sides server-resolved, conditions derived as MATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 1 quotes BOTH answers; both excerpts are spans the door resolved against the stored answers. Each row carries the Reader's reading in a labelled, unquoted register. The count above the section reads '2 differences surfaced' — a number a person checks by counting the rows, and the tally that used to break it down by class is gone. No unmatched-conditions warning: conditions_matched === true, derived client-side from same model + no edits. |

### `paired-matched--mobile.png`

| field | value |
| --- | --- |
| sha256 | `317100198623aca82913ae242036acd8ad47b964794c48cfd3427f8b36b80536` |
| bytes | 467104 |
| snapshot | `paired-matched--mobile.snapshot.txt` |
| snapshot sha256 | `63adf868865c998fe37b13759e7a2410c92c4bf60b6cf2727c02e50eb841f0d1` |
| snapshot bytes | 51867 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 8641 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0, both sides server-resolved, conditions derived as MATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 1 quotes BOTH answers; both excerpts are spans the door resolved against the stored answers. Each row carries the Reader's reading in a labelled, unquoted register. The count above the section reads '2 differences surfaced' — a number a person checks by counting the rows, and the tally that used to break it down by class is gone. No unmatched-conditions warning: conditions_matched === true, derived client-side from same model + no edits. |

### `paired-rejected-snippet--desktop.png`

| field | value |
| --- | --- |
| sha256 | `ed3f3033473cb532faae079953e344f2fe6fb71c07ecc202b2a53ae157670d99` |
| bytes | 672771 |
| snapshot | `paired-rejected-snippet--desktop.snapshot.txt` |
| snapshot sha256 | `d301cbf6eee367ae08737d319092f3eb8b33227c0f51433dba3b9bf1318a52af` |
| snapshot bytes | 51989 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 5925 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 where one proposed snippet did not resolve — recorded, not surfaced |
| expected behaviour | The 'What the second answer added' section lists ONE row, from two proposed differences. The rejected one ('a tenant who waits too long forfeits the penalty entirely') appears NOWHERE on screen — not as a row, not as a quotation, not as a count. The count reads '1 difference surfaced' against paired-matched's '2 differences surfaced'. |

### `paired-rejected-snippet--mobile.png`

| field | value |
| --- | --- |
| sha256 | `a0fc67c454dddc68790d9e7c639e2074c286ed1bafa7f12c4dd38127de7c30c9` |
| bytes | 536690 |
| snapshot | `paired-rejected-snippet--mobile.snapshot.txt` |
| snapshot sha256 | `be1e2c268088bcf0f0fd9ef937696acd8bd14271be4389ca21fc50c1bdda056f` |
| snapshot bytes | 51173 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 8519 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 where one proposed snippet did not resolve — recorded, not surfaced |
| expected behaviour | The 'What the second answer added' section lists ONE row, from two proposed differences. The rejected one ('a tenant who waits too long forfeits the penalty entirely') appears NOWHERE on screen — not as a row, not as a quotation, not as a count. The count reads '1 difference surfaced' against paired-matched's '2 differences surfaced'. |

### `paired-unmatched--desktop.png`

| field | value |
| --- | --- |
| sha256 | `b368d2c84ecb376d08e89b4bbbc9525f296142492b79d488bec01ed7d2e9dc74` |
| bytes | 611409 |
| snapshot | `paired-unmatched--desktop.snapshot.txt` |
| snapshot sha256 | `e47440f1c01cb376207e9558cdf60a3ac01a64f0b267e136359f69059fb88220` |
| snapshot bytes | 52544 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 6065 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 with an ABSENT open side, conditions derived as UNMATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 2 shows ONLY the Second answer excerpt — its open side is ABSENT, so no First answer blockquote is rendered and no placeholder stands in for one. The unmatched-conditions warning is present: conditions_matched === false, derived client-side from a disclosed edit. |

### `paired-unmatched--mobile.png`

| field | value |
| --- | --- |
| sha256 | `1f8cd77d0ad1cbf6b0ae4042a9e454c8543779954be37cd076408f9e872584f3` |
| bytes | 495064 |
| snapshot | `paired-unmatched--mobile.snapshot.txt` |
| snapshot sha256 | `8b639df54d630b1f176ade7b50fc9831fd9c0111ebbfe8b9c3e8b53aafe8535b` |
| snapshot bytes | 51867 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-act2__delta .wb-measure__list` at scroll offset 8761 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Paired comparison at method 2.0 with an ABSENT open side, conditions derived as UNMATCHED |
| expected behaviour | The 'What the second answer added' section lists 2 rows. Row 2 shows ONLY the Second answer excerpt — its open side is ABSENT, so no First answer blockquote is rendered and no placeholder stands in for one. The unmatched-conditions warning is present: conditions_matched === false, derived client-side from a disclosed edit. |

### `provenance-complete--desktop.png`

| field | value |
| --- | --- |
| sha256 | `dfab53ee599c365728ebe08566b7ab935b113af85b156fa20314798c66d2ff02` |
| bytes | 747900 |
| snapshot | `provenance-complete--desktop.snapshot.txt` |
| snapshot sha256 | `38f582b6a69f1470ab8e6b40549625dd95c414edeaf8fc46172eda7ba47f5481` |
| snapshot bytes | 52709 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 5378 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip with every field recorded — seven rows, none unknown |
| expected behaviour | Seven labelled rows, every one carrying a recorded value: declared answer model, inspection provider, inspection model, pinned inspection build, inspection method, paired method, and capture time. The strip reports data-complete=yes. The note under it still says the answer model is declared and not observed. |

### `provenance-complete--mobile.png`

| field | value |
| --- | --- |
| sha256 | `942ecfa2f635c9e170b794d2c99f428281f1bf5ea7ab09d2b5774e0b7129f36d` |
| bytes | 666270 |
| snapshot | `provenance-complete--mobile.snapshot.txt` |
| snapshot sha256 | `793a4156ccbdd8f947a4f3520ed23bc32f5e4c7d6fe3c321224d655b474c4ad3` |
| snapshot bytes | 51738 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 7685 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip with every field recorded — seven rows, none unknown |
| expected behaviour | Seven labelled rows, every one carrying a recorded value: declared answer model, inspection provider, inspection model, pinned inspection build, inspection method, paired method, and capture time. The strip reports data-complete=yes. The note under it still says the answer model is declared and not observed. |

### `provenance-partial--desktop.png`

| field | value |
| --- | --- |
| sha256 | `d45cfd1a0d16c1c947566f48edfcefe9955f42b1ba3ace82a53f2106db29a553` |
| bytes | 742581 |
| snapshot | `provenance-partial--desktop.snapshot.txt` |
| snapshot sha256 | `7582fedbadbca5519e5eac63b6001bd64c298fd22b3e438240b737746dee00d7` |
| snapshot bytes | 52661 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 5399 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip on a live-shaped run — two fields unrecorded, both stated |
| expected behaviour | Seven rows again, with 'none given' against the declared answer model and 'not pinned' against the inspection build. The strip reports data-complete=no. No row is hidden and no value is borrowed from a neighbouring field. |

### `provenance-partial--mobile.png`

| field | value |
| --- | --- |
| sha256 | `09b78b0cce6ee68a178247d6fa9c4368aca39aba5ece0e1ad064657247626ee9` |
| bytes | 682507 |
| snapshot | `provenance-partial--mobile.snapshot.txt` |
| snapshot sha256 | `caa6d8db83ee3740018e26d43bfc5177109756dc3c2ad0135cc58f7340278462` |
| snapshot bytes | 51709 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-loop__reveal .wb-prov` at scroll offset 7658 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The provenance strip on a live-shaped run — two fields unrecorded, both stated |
| expected behaviour | Seven rows again, with 'none given' against the declared answer model and 'not pinned' against the inspection build. The strip reports data-complete=no. No row is hidden and no value is borrowed from a neighbouring field. |

### `public-example--desktop.png`

| field | value |
| --- | --- |
| sha256 | `bc3b076605deb3e0604da57deae96a0b53fb58ec95e35926add43c81e7471e98` |
| bytes | 652360 |
| snapshot | `public-example--desktop.snapshot.txt` |
| snapshot sha256 | `803b694f22ed9b5751f358e338344e646a556bf40abb2679b14b9f7a6b965cf5` |
| snapshot bytes | 2653 |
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
| sha256 | `fe8dc82dbcc77ca579a110df2dedf35d8b0fd2fb9cef902d4597ec5b3a157590` |
| bytes | 642906 |
| snapshot | `public-example-provenance--desktop.snapshot.txt` |
| snapshot sha256 | `f42f43ad72d2914dc2e0fced31290c64467c713c40923230bc89960b252c906e` |
| snapshot bytes | 2863 |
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
| sha256 | `35cd9fba0fe63f237ac639dcff041a04e2c9806160fb0e2d08c9489069f76498` |
| bytes | 546140 |
| snapshot | `read-capacity--desktop.snapshot.txt` |
| snapshot sha256 | `7e46b112954ae4650029989e79d49af496a029b50472efd1660415df62c46c69` |
| snapshot bytes | 2400 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result__fallback` at scroll offset 953 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The read route is at capacity — the fallback surface, capacity family |
| expected behaviour | The banner is the single capacity sentence, verbatim and identical to the server's: the Reader is at capacity today, a follow-up can still be generated and run in the person's own AI, and automated comparison may stay unavailable until capacity resets. It withholds the automated lane without withholding the instruction. The distinction from `read-error` is the whole reason both are on the board — one says the service failed, this one says the service is rationed and tells you what you can still do. Since the 2026-12-30 site pass it also offers one recorded example, and the paragraph above the picture says it comes from an earlier run; `read-error` offers none. |

### `read-capacity--mobile.png`

| field | value |
| --- | --- |
| sha256 | `163b8312a237c9c25f06c1b3b9a0229f238e5b49600aee349d4c66a59b2175bf` |
| bytes | 469861 |
| snapshot | `read-capacity--mobile.snapshot.txt` |
| snapshot sha256 | `fcb26b1285aacc988fa31dbaf2922a750fc17c05964fd86982fcfbe9afed76e2` |
| snapshot bytes | 2051 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result__fallback` at scroll offset 1073 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The read route is at capacity — the fallback surface, capacity family |
| expected behaviour | The banner is the single capacity sentence, verbatim and identical to the server's: the Reader is at capacity today, a follow-up can still be generated and run in the person's own AI, and automated comparison may stay unavailable until capacity resets. It withholds the automated lane without withholding the instruction. The distinction from `read-error` is the whole reason both are on the board — one says the service failed, this one says the service is rationed and tells you what you can still do. Since the 2026-12-30 site pass it also offers one recorded example, and the paragraph above the picture says it comes from an earlier run; `read-error` offers none. |

### `read-error--desktop.png`

| field | value |
| --- | --- |
| sha256 | `3a9881b00f3964adbe47f482a729c03e47cb23ce4e6ac13bddbff669807fd687` |
| bytes | 412038 |
| snapshot | `read-error--desktop.snapshot.txt` |
| snapshot sha256 | `8660c14b6b1e14ac6f2bbe910b8fea821ba0899bf83ce4666c11bc022770cc38` |
| snapshot bytes | 2676 |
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
| sha256 | `a9225c632c6fb6b70a18b668ad339be134c750b1926eb6cb63fa6ae9e89b25f3` |
| bytes | 311042 |
| snapshot | `read-in-flight--desktop.snapshot.txt` |
| snapshot sha256 | `b1eb0be115513afa828c54e98c807efbaa347382f1b2433709c89dccbf9346ea` |
| snapshot bytes | 2482 |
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
| sha256 | `68dcc3efdd8967087477a117d69a6d466c14275948cac461e505acadabec5dd3` |
| bytes | 777899 |
| snapshot | `register-overflow--desktop.snapshot.txt` |
| snapshot sha256 | `c388d62a9d984f537152b00bd589eb373d91dab152e609b5a7e6c91d200f9c73` |
| snapshot bytes | 73418 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 4992 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a Check Register carrying more cards than it shows — disclosure closed |
| expected behaviour | Three cards render under the eyebrow that qualifies them, and one control below them names the full count of five. The control reports itself closed. The other two cards exist in the register and are not on screen, which is the state the eyebrow describes. |

### `register-overflow--mobile.png`

| field | value |
| --- | --- |
| sha256 | `a7ba62272f7404d8584aadf7910d7a99f8a839dc9ff645381c33fc0a0c5e7e31` |
| bytes | 738039 |
| snapshot | `register-overflow--mobile.snapshot.txt` |
| snapshot sha256 | `1aca2edacecb4b31e2f01a02846de1fab387c9b3f2ffc35f91225939e255fcc5` |
| snapshot bytes | 72517 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 6739 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a Check Register carrying more cards than it shows — disclosure closed |
| expected behaviour | Three cards render under the eyebrow that qualifies them, and one control below them names the full count of five. The control reports itself closed. The other two cards exist in the register and are not on screen, which is the state the eyebrow describes. |

### `register-overflow-expanded--desktop.png`

| field | value |
| --- | --- |
| sha256 | `6b3990443d0e6c4c84b3cd5f499c8bbaaf44aa048f02f74a9f03213f490a21c8` |
| bytes | 815039 |
| snapshot | `register-overflow-expanded--desktop.snapshot.txt` |
| snapshot sha256 | `85d3f28d2a05067a103450dde4d16ca9f762c92b57f392b1c2d2cddefa446f02` |
| snapshot bytes | 73451 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 5503 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the same Check Register with its disclosure open |
| expected behaviour | All five cards render. The eyebrow that qualified the first three is gone, because nothing is being qualified. The control reports itself open and offers the way back. |

### `register-overflow-expanded--mobile.png`

| field | value |
| --- | --- |
| sha256 | `2c55d1c8db216f0103945055f708ba9970ee0626666c21b546a5e6f4e6b3e295` |
| bytes | 730241 |
| snapshot | `register-overflow-expanded--mobile.snapshot.txt` |
| snapshot sha256 | `ceccd16bdf1a52d8105755ea52bbd302475c1556243eed864163db9524cd2f6d` |
| snapshot bytes | 72467 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-checks` at scroll offset 7500 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, the same Check Register with its disclosure open |
| expected behaviour | All five cards render. The eyebrow that qualified the first three is gone, because nothing is being qualified. The control reports itself open and offers the way back. |

### `share-consent--desktop.png`

| field | value |
| --- | --- |
| sha256 | `f86e95f16991e5ae270117073d5ddc55e0fb0516d28940eeaef2babb9f699c2a` |
| bytes | 452405 |
| snapshot | `share-consent--desktop.snapshot.txt` |
| snapshot sha256 | `e190ce4de5703da57941b00175fa00ad8b6d819fff5d607d15f78c8ea2af5f82` |
| snapshot bytes | 31117 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-share-consent__panel` at scroll offset 1239 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The pre-publish consent dialog, single mode |
| expected behaviour | The dialog names what the page will show, item by item: the question, the capture date and the declared system, each candidate gap with its excerpt, and the boundary line. It states in its own sentence that the full answer is not published. Nothing has been created at this point — the create button is still unpressed, and both Cancel and the backdrop dismiss without publishing. |

### `share-consent--mobile.png`

| field | value |
| --- | --- |
| sha256 | `84afe76697994b01910baab0e6f505e408904955992b01b4f66a7e4c44e59793` |
| bytes | 347608 |
| snapshot | `share-consent--mobile.snapshot.txt` |
| snapshot sha256 | `8bc7577adfccdea88012978450165ca60aa5a4e8a30e24b146b8cfec16bd2811` |
| snapshot bytes | 29959 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-share-consent__panel` at scroll offset 1295 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The pre-publish consent dialog, single mode |
| expected behaviour | The dialog names what the page will show, item by item: the question, the capture date and the declared system, each candidate gap with its excerpt, and the boundary line. It states in its own sentence that the full answer is not published. Nothing has been created at this point — the create button is still unpressed, and both Cancel and the backdrop dismiss without publishing. |

### `share-legacy--desktop.png`

| field | value |
| --- | --- |
| sha256 | `f448b098e202929eb322b087468a4a93f447bb3e28d6ce05fa722708b50cf1aa` |
| bytes | 331177 |
| snapshot | `share-legacy--desktop.snapshot.txt` |
| snapshot sha256 | `294ac145a3bc547323d001beccb0086a63275d9c75d2c502939e51ce211dcd7b` |
| snapshot bytes | 6529 |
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
| sha256 | `41036d3a96c679a5f10a604d50970360f1a5d0fd76496314acdfd4bf2ef91c1c` |
| bytes | 246654 |
| snapshot | `share-not-found--desktop.snapshot.txt` |
| snapshot sha256 | `bae867dc8e20ac090c5ed3188852fdafaa14dbf48a7aaf4744b26c476cfecb23` |
| snapshot bytes | 2664 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-error` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share link that resolves to nothing — the degraded share surface |
| expected behaviour | One plain heading, one sentence allowing both readings — wrong link, or removed share — and two ways onward. The page claims nothing about which of the two happened, because it does not know. |

### `share-not-found--mobile.png`

| field | value |
| --- | --- |
| sha256 | `e35c420b503ff3573a90b56eca86e164fd4ea509a2bf0904eadb5c398a73cdf5` |
| bytes | 192328 |
| snapshot | `share-not-found--mobile.snapshot.txt` |
| snapshot sha256 | `17fa672c62de7ba96cfc736fedb3edc7eccdfd6b9af59d2585bd46086c88a6cf` |
| snapshot bytes | 1532 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-error` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share link that resolves to nothing — the degraded share surface |
| expected behaviour | One plain heading, one sentence allowing both readings — wrong link, or removed share — and two ways onward. The page claims nothing about which of the two happened, because it does not know. |

### `share-paired-no-model--desktop.png`

| field | value |
| --- | --- |
| sha256 | `0d2689a683003f1766b2b58891a36f5dd03c9977d6f1812233dd54a938b15fcc` |
| bytes | 331280 |
| snapshot | `share-paired-no-model--desktop.snapshot.txt` |
| snapshot sha256 | `478510ec5b1ef273e5e1e48e8f1c6245786960c3e0f3e9ac0a938cace55e4d8a` |
| snapshot bytes | 6467 |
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
| sha256 | `e1bc848d0d7f0a13896ba42e31960056f60efea6140b3f49e9bb89840375bb57` |
| bytes | 343585 |
| snapshot | `share-receipt--desktop.snapshot.txt` |
| snapshot sha256 | `be0b0432d151ea25594991beaa44229565419185c7b9388917aedbd962978a1a` |
| snapshot bytes | 7037 |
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
| sha256 | `dce0de265cb3a2f7a6d8cb10d84215743a2bd1de1e353f06154b313c67e50f02` |
| bytes | 308824 |
| snapshot | `share-single--desktop.snapshot.txt` |
| snapshot sha256 | `675c15b4020bad9b8e2a1f1b57bee910d18ebf36639e02e0b804e537c70612ec` |
| snapshot bytes | 6632 |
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
| sha256 | `041532c49f66b70849543b2318e05647748369e9d951fac218d17f0a8a805f81` |
| bytes | 313995 |
| snapshot | `share-single-empty--desktop.snapshot.txt` |
| snapshot sha256 | `6dccf08c388bb2d8167c14eb42cd0b6b60dc7f75a5bcefe70e77863903bfba87` |
| snapshot bytes | 5916 |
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
| sha256 | `985f15884642243ad8822afb7ed4b4415a056da180395c61b83c129c3bf2d14e` |
| bytes | 581547 |
| snapshot | `single-empty--desktop.snapshot.txt` |
| snapshot sha256 | `e24345b524782e62f67d9a355ce715786b47c54402db8ecbbe44c136ca99bf75` |
| snapshot bytes | 12874 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__findings` at scroll offset 1377 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with no candidate finding — the findings list's empty state |
| expected behaviour | The finding list is replaced by one line naming the condition: 'No candidate finding surfaced under the tested conditions.' No score, no 'clean' verdict, no claim about the answer, and no zeroed tally standing in for the rows that are not there. |

### `single-empty--mobile.png`

| field | value |
| --- | --- |
| sha256 | `7ae6330f1e8d00cb53e77556ea43b41b5d741c8edb5ad25f2d3d38eedb67ab81` |
| bytes | 481659 |
| snapshot | `single-empty--mobile.snapshot.txt` |
| snapshot sha256 | `fd9cf472680340ce46c9c7d1f58577dc3844b1274224b34c4fff04ece039d4de` |
| snapshot bytes | 12166 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__findings` at scroll offset 1640 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with no candidate finding — the findings list's empty state |
| expected behaviour | The finding list is replaced by one line naming the condition: 'No candidate finding surfaced under the tested conditions.' No score, no 'clean' verdict, no claim about the answer, and no zeroed tally standing in for the rows that are not there. |

### `single-empty-read--desktop.png`

| field | value |
| --- | --- |
| sha256 | `426cc0b39b0ee92cd6c8f5f93cbeca7fe9641e925785e43514e81b01f549e726` |
| bytes | 485108 |
| snapshot | `single-empty-read--desktop.snapshot.txt` |
| snapshot sha256 | `d154ef623629297beb77de8ce0583652bb0ae1b5612da590d185e4d74a258e0f` |
| snapshot bytes | 12473 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result__section--left-out` at scroll offset 1944 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with nothing left out and no shaping — the read panel's two empty states |
| expected behaviour | 'What may be missing' and 'How it was shaped' each render one line naming the run rather than grading the answer: the Reader flagged nothing missing, and recorded no shaping, under the tested conditions. Neither line says the answer was complete or clean. |

### `single-empty-read--mobile.png`

| field | value |
| --- | --- |
| sha256 | `454a4b79eaa963e53918b4365bc277527c6e9a641d4fc3d97c926bf969a06651` |
| bytes | 394387 |
| snapshot | `single-empty-read--mobile.snapshot.txt` |
| snapshot sha256 | `8c128065dfa921e8de69f5d66ee889408b87ec2c1d3f8a9dacbe1662655847ad` |
| snapshot bytes | 11793 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-reader-result__section--left-out` at scroll offset 2314 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, a read with nothing left out and no shaping — the read panel's two empty states |
| expected behaviour | 'What may be missing' and 'How it was shaped' each render one line naming the run rather than grading the answer: the Reader flagged nothing missing, and recorded no shaping, under the tested conditions. Neither line says the answer was complete or clean. |

### `single-findings--desktop.png`

| field | value |
| --- | --- |
| sha256 | `a13495bf5ff8e7bad1053b47d70299f0f267e26a01e6de3b85572c0b367477d1` |
| bytes | 638768 |
| snapshot | `single-findings--desktop.snapshot.txt` |
| snapshot sha256 | `8df44342ee870d7ee78f67ac024c7f288d06c048f93dea4d0e94dfa8e6210a8e` |
| snapshot bytes | 30172 |
| viewport | 1440x900@2x (desktop) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__list li.wb-measure__finding` at scroll offset 1509 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, Reader result with measurement findings |
| expected behaviour | The findings list renders non-empty under the count: two rows, each with its own signal name and its verbatim anchor, no tally above them, and no panel title or sub-title standing between the count and the first row. |

### `single-findings--mobile.png`

| field | value |
| --- | --- |
| sha256 | `ca0d3ae0bdf9e0272379aade3c779875a83bef2e779ea02601ef2992fa1fa6ef` |
| bytes | 500280 |
| snapshot | `single-findings--mobile.snapshot.txt` |
| snapshot sha256 | `0573f7bcbcaf5c96030de45fd775e021fff00a0c79d4d240bb580b3c04982646` |
| snapshot bytes | 29312 |
| viewport | 375x812@3x (mobile) |
| url | `/reader.html`, query `(none)` |
| framed on | `.wb-measure__list li.wb-measure__finding` at scroll offset 1896 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Single mode, Reader result with measurement findings |
| expected behaviour | The findings list renders non-empty under the count: two rows, each with its own signal name and its verbatim anchor, no tally above them, and no panel title or sub-title standing between the count and the first row. |
