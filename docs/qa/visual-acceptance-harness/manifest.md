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
| sha256 | `46debac159b4e2c686a14d11f6b06d3bec5b2ae5fb7f90148feb60ca2e6412fc` |
| bytes | 723978 |
| snapshot | `advisory-boundaries--desktop.snapshot.txt` |
| snapshot sha256 | `1d5149954b0702a03365ac3e10732891eb2f1112212282126102b42f4787f93f` |
| snapshot bytes | 2965 |
| viewport | 1440x900@2x (desktop) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-terms` at scroll offset 4782 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the terms line in the close — the wall between advisory work and Imbas's public measurement |
| expected behaviour | The close of the page and the one line of terms under it. The v4.4 rewrite folded the three practice commitments this frame used to hold into that line, so the frame follows it. The line still carries the boundary the rest of the tree depends on: client material stays confidential, and advisory clients do not influence Imbas's public methods, measurements, or findings, with the independence policy one link away. This boundary is the reason the commercial page can sit beside the measurement work at all, so it is photographed rather than left to prose. |

### `advisory-boundaries--mobile.png`

| field | value |
| --- | --- |
| sha256 | `448dbb43ce6a07ac1746e741fea95cc370bc3b99dfde2021cebc6c3a85e1d17e` |
| bytes | 553414 |
| snapshot | `advisory-boundaries--mobile.snapshot.txt` |
| snapshot sha256 | `61c68ba1dd32776cdcd75b3983a091d7b232aaa92ae2ef92c28a6aeb9d1fc2a4` |
| snapshot bytes | 1648 |
| viewport | 375x812@3x (mobile) |
| url | `/advisory.html`, query `(none)` |
| framed on | `.adv-terms` at scroll offset 7482 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | Advisory, the terms line in the close — the wall between advisory work and Imbas's public measurement |
| expected behaviour | The close of the page and the one line of terms under it. The v4.4 rewrite folded the three practice commitments this frame used to hold into that line, so the frame follows it. The line still carries the boundary the rest of the tree depends on: client material stays confidential, and advisory clients do not influence Imbas's public methods, measurements, or findings, with the independence policy one link away. This boundary is the reason the commercial page can sit beside the measurement work at all, so it is photographed rather than left to prose. |

### `advisory-masthead--desktop.png`

| field | value |
| --- | --- |
| sha256 | `5ecab00df4af29b39e24b43dd0101537f1604f4003e807398c2710e385ea8128` |
| bytes | 988299 |
| snapshot | `advisory-masthead--desktop.snapshot.txt` |
| snapshot sha256 | `6e7fa4472aff2712e0f9ade2248e17b4a84255a626cd6a1c3b16bc42f6f23598` |
| snapshot bytes | 1752 |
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
| sha256 | `20ed9fda0d1c74673159f929776656392708b63b11f882ec8a617942e001228e` |
| bytes | 478208 |
| snapshot | `chip-arrival--desktop.snapshot.txt` |
| snapshot sha256 | `296d846e7a6b5c234a213899536acf639c49e898617b28581dc5ec0d18568c05` |
| snapshot bytes | 2024 |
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
| sha256 | `490b80b686015ee3806c818b0cf5bb79a6fa006a80a4f30f253efe1601d16b96` |
| bytes | 552891 |
| snapshot | `chip-delta-held--desktop.snapshot.txt` |
| snapshot sha256 | `462c5cbf0e021211a4d9e175ecf2c1e52f5e6337ea949a573bd5927020cdc05b` |
| snapshot bytes | 53320 |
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
| sha256 | `7953c4ee9e5fba1fdbc25dab73e4f0230bb1088941c19ce7c869cc2c156e3309` |
| bytes | 511567 |
| snapshot | `chips-from-inspection--desktop.snapshot.txt` |
| snapshot sha256 | `f89eeddef7de5d5f277be4e33d3523827a69df5c0bc349bd01f454997b03058d` |
| snapshot bytes | 29533 |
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
| sha256 | `879e0f166cae533d4bf7164b8413edda9e09144f67ea4312dc237e12de7f768b` |
| bytes | 764984 |
| snapshot | `claim-authorized-match--desktop.snapshot.txt` |
| snapshot sha256 | `d23a205176ba013859bfe1aeb74c0fb749b615cf200d45a7815063e3dafecc11` |
| snapshot bytes | 52803 |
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
| sha256 | `5dbe8d29d6f3aed37a09a1de0b4f24a28d0db162a3d52f5dde46af315d82e6a4` |
| bytes | 772033 |
| snapshot | `claim-authorized-mismatch--desktop.snapshot.txt` |
| snapshot sha256 | `c88ccd6c69061ff38cd0a4ee68e13523e142e7e86a07d6952759952bcbf7ddd1` |
| snapshot bytes | 52775 |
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
| sha256 | `e83350c5be6605f03e7fa68be80e92e457ea0c459c86bd6083cbee53dc884e86` |
| bytes | 758933 |
| snapshot | `claim-client-declaration--desktop.snapshot.txt` |
| snapshot sha256 | `6189a51ec92de409bb27722d151839892739ea15c2231aacae34c60e075d27d1` |
| snapshot bytes | 52770 |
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
| sha256 | `fc49e6b1010efbfd9ad383e6549d5ddb325bdfe05ae7998ba672652ac34b89b9` |
| bytes | 778790 |
| snapshot | `claim-unrecognized-source--desktop.snapshot.txt` |
| snapshot sha256 | `108da2162785d9ae50ead34030518ee18da445518b451a751d9e113573ad8759` |
| snapshot bytes | 52767 |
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
| sha256 | `c4f5dbcd4317c64f685c43b19bfcae5f85a9ddd28bb4698c38249c5778ee98f2` |
| bytes | 464677 |
| snapshot | `curated-readout--desktop.snapshot.txt` |
| snapshot sha256 | `4cae771324c2171ae080a4bff9068820fbaa77de0c3830476db12eb916843d05` |
| snapshot bytes | 2343 |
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
| sha256 | `46bda5e7284cd341827d8b7d9cf86195cb86a2c323b406383488e57a2ab2da94` |
| bytes | 777111 |
| snapshot | `deposit-fixture--desktop.snapshot.txt` |
| snapshot sha256 | `9618f918c7c5e6823526d09d7b6d6cb9d104fb7f75963fe3b07bee29098aa510` |
| snapshot bytes | 51876 |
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
| sha256 | `8cd1f7ceb0e1fc6b4934219eec52beb4c218035665f7ad2fbb316bd4f8779684` |
| bytes | 739297 |
| snapshot | `export-paired--desktop.snapshot.txt` |
| snapshot sha256 | `ca879715bacd38fa7ccfd12ec6ca81ff6b7969af4b09650b06960a86d6db71b5` |
| snapshot bytes | 52453 |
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
| sha256 | `a45213ccbb9debc00f65533076f4368e602dbe3788ddebca21c7e7572ea0289f` |
| bytes | 621852 |
| snapshot | `export-single--desktop.snapshot.txt` |
| snapshot sha256 | `eda692099881b43701dffc2531635b7f673c708cb12eeca1fe41286488be34d9` |
| snapshot bytes | 29429 |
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
| sha256 | `958e8ea1642a3c9d0244a662c82d7e75c8cee84bf738e7b312afd259a4283624` |
| bytes | 424594 |
| snapshot | `first-load--desktop.snapshot.txt` |
| snapshot sha256 | `ea7e67aea205f6310b7309482dae98a24fc0f76d2ec85c57440230a1f4d09f7c` |
| snapshot bytes | 2335 |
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
| sha256 | `4e932349255d9f48edacc76219d6ed49e6471abca8ac13585afdf02e9be06fad` |
| bytes | 746255 |
| snapshot | `home-archive-preview--desktop.snapshot.txt` |
| snapshot sha256 | `3d099d649fc052e1d58ef85ee90c759090b12488aeb26745ca9f87be53ce55d9` |
| snapshot bytes | 1339 |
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
| sha256 | `60b87ea1ad5883deb19002b051ab70cb57ef5176f44fe510dfaadc1a0f87fc7f` |
| bytes | 646605 |
| snapshot | `home-experience--desktop.snapshot.txt` |
| snapshot sha256 | `5fc6875746bf8bc1279f2c4550bf00f8c5443e3c4a4486d1f741eefbd4e4f10b` |
| snapshot bytes | 2115 |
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
| sha256 | `6f2d23e3d03ef6822620703a60a007c445b9a849307624de44ab66833064f110` |
| bytes | 406325 |
| snapshot | `home-tools--desktop.snapshot.txt` |
| snapshot sha256 | `59137d5813a0a14abd0b1e6a48f58f53b9fab9a8374993e8d4bcb70f7483dcb9` |
| snapshot bytes | 1525 |
| viewport | 1440x900@2x (desktop) |
| url | `/index.html`, query `(none)` |
| framed on | `.tool-card--reader h3` at scroll offset 1224 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The homepage's Tools section — the Reader card, with both of the Reader's uses described |
| expected behaviour | The section the v4.4 refresh put directly under the hero. Framed on the Reader card's headline, so the frame holds the tool name, the headline, the one paragraph that carries both uses (see what surfaced; pick what should change and compare), the Open the Reader action and the real inspection example beside them. The steering capture sits below this frame on desktop and is held by its own markup, not photographed here. |

### `home-tools--mobile.png`

| field | value |
| --- | --- |
| sha256 | `d558c272c3f5c71744036ddcbf01593dfc993931334af715d9e3a528c264b9ef` |
| bytes | 333503 |
| snapshot | `home-tools--mobile.snapshot.txt` |
| snapshot sha256 | `3be720810e45b26ce9ede32f50432e93631058bb63782d5479dced9bd8460eca` |
| snapshot bytes | 1013 |
| viewport | 375x812@3x (mobile) |
| url | `/index.html`, query `(none)` |
| framed on | `.tool-card--reader h3` at scroll offset 1440 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | The homepage's Tools section — the Reader card, with both of the Reader's uses described |
| expected behaviour | The section the v4.4 refresh put directly under the hero. Framed on the Reader card's headline, so the frame holds the tool name, the headline, the one paragraph that carries both uses (see what surfaced; pick what should change and compare), the Open the Reader action and the real inspection example beside them. The steering capture sits below this frame on desktop and is held by its own markup, not photographed here. |

### `input-integrity-intake--desktop.png`

| field | value |
| --- | --- |
| sha256 | `305ecc322be0e13eba8836af9572ef2abd0617d8e021c29180d205be7dfdddd7` |
| bytes | 229630 |
| snapshot | `input-integrity-intake--desktop.snapshot.txt` |
| snapshot sha256 | `31d13cf3b55781b97ea8db99905b2f3d6085c633f12a244c0659b38bef9c77bc` |
| snapshot bytes | 1840 |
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
| sha256 | `93d1d76df2f3016560036a8c2c54a1f6816472a23e54a23c4388a9ee204a1ea4` |
| bytes | 212307 |
| snapshot | `input-integrity-sample--desktop.snapshot.txt` |
| snapshot sha256 | `a97c9965eea0c3f47fc9066107ac04ba1df58f3707db9a8545d6e35733356f3d` |
| snapshot bytes | 2050 |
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
| sha256 | `33a42af6f5a7cf8c035c8552c9bf2a8031e203445ea65614ccc00d963ceedcba` |
| bytes | 206414 |
| snapshot | `input-integrity-zero--desktop.snapshot.txt` |
| snapshot sha256 | `b3a326adee95f92547a9245b268193d5708a2b62de79cdc20529644ce96b076e` |
| snapshot bytes | 2134 |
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
| sha256 | `00aa9c2a121d8bb1fba7c4dc0f24363ed0b6617dfb58ac75393aecc9d21857d4` |
| bytes | 757139 |
| snapshot | `paired-empty--desktop.snapshot.txt` |
| snapshot sha256 | `f9fbb2b6ef6c2825a2bf4aaa9cd6588100f06188a857c7f8000cd26e5b25f53e` |
| snapshot bytes | 44778 |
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
| sha256 | `35ca45fdd4accd6f4a6db689a4afbd8875080ce396da0b0ec8d87a6152b58fcb` |
| bytes | 693825 |
| snapshot | `paired-legacy--desktop.snapshot.txt` |
| snapshot sha256 | `5e2fce6a3c0d830b386beed80450bc453092052ca133537b6ac59d8dd0e04a9c` |
| snapshot bytes | 41770 |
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
| sha256 | `e91525adacc4d5ea9b1285b8b79ffaf0338a97f7183753d5ff4ffa1ba754272f` |
| bytes | 712451 |
| snapshot | `paired-legacy-rows--desktop.snapshot.txt` |
| snapshot sha256 | `118a3d33dfa9f20e0152e01e020f059db16864ba075128ca9b4620bacd136691` |
| snapshot bytes | 41639 |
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
| sha256 | `7eaee037aa7a08709b6b43b5187a3daafab26c3a880d93141fd8c8a09c7fed2d` |
| bytes | 634757 |
| snapshot | `paired-matched--desktop.snapshot.txt` |
| snapshot sha256 | `e0b6b118deb7d10ed6caa6586ffd70c313e1f0a351a2a2e48caefd6990da9a7b` |
| snapshot bytes | 52547 |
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
| sha256 | `cb71f22ab53661e6706714734a664331398aa529e0460d8c84b5a4791fe82d80` |
| bytes | 673575 |
| snapshot | `paired-rejected-snippet--desktop.snapshot.txt` |
| snapshot sha256 | `cff60396479563565a7f5cb5dfbf160799ea5434c1d76438d4a2e2ef27a5e04c` |
| snapshot bytes | 51992 |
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
| sha256 | `04739036a907e68f8a580a0476c2d24be59c26ac21f4e0e3a12e0b2ae884a6ec` |
| bytes | 611980 |
| snapshot | `paired-unmatched--desktop.snapshot.txt` |
| snapshot sha256 | `7e07700a6009571012d9db0adbb55c050c216e331913f0b3d915ce96621e8dfe` |
| snapshot bytes | 52547 |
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
| sha256 | `4f85d3d97541ff02cb734234b3c0ff0edcd8e84bb5c9416545ecf750f12f6aec` |
| bytes | 748615 |
| snapshot | `provenance-complete--desktop.snapshot.txt` |
| snapshot sha256 | `dee67cd3d41c86a0e030a65b32ba79ebd480d3c26c79561e3d51d223c439452b` |
| snapshot bytes | 52712 |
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
| sha256 | `1bfde00c156170f371793e4d823cf389626d69b991202dcc6d9f5c7ca9f16111` |
| bytes | 743219 |
| snapshot | `provenance-partial--desktop.snapshot.txt` |
| snapshot sha256 | `9ff283a9581e06317b32cf48996d4152b115a1da722e015f4e7a75fd78333daa` |
| snapshot bytes | 52664 |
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
| sha256 | `29aaca4c95b35ef122483599809bd6ae6b8ce112a54c25bc05498f3961b45490` |
| bytes | 652968 |
| snapshot | `public-example--desktop.snapshot.txt` |
| snapshot sha256 | `e649c0dacd4f4ba001ffd99d16563c523f4da3718759f2675a4452738af245eb` |
| snapshot bytes | 2656 |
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
| sha256 | `832b5d452c0e9ff0a181e7e46d236c813cb96001fff1be25989cfc0af60c6c0b` |
| bytes | 643654 |
| snapshot | `public-example-provenance--desktop.snapshot.txt` |
| snapshot sha256 | `663b1444ed658f47c56a1dddee6747283aa0db34df9c7305229917b18ec5b2f1` |
| snapshot bytes | 2866 |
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
| sha256 | `434f204ac835f988cc8135033803204778c1e3dc583b44570e92233970f0af69` |
| bytes | 434961 |
| snapshot | `read-capacity--desktop.snapshot.txt` |
| snapshot sha256 | `012a12470c6f4919bca22a2ee62b710518b7b56b403bbc23ba32072c616bdf78` |
| snapshot bytes | 2643 |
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
| sha256 | `f68366f8e1856aab6aff20982724700686f6e1e2bf512794750ac5a784e93fbd` |
| bytes | 412734 |
| snapshot | `read-error--desktop.snapshot.txt` |
| snapshot sha256 | `3c1e59286d7fc3e1fce7f414626436fb6b1bacdb8f5a5352625e546adfa058e0` |
| snapshot bytes | 2679 |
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
| sha256 | `ed23d71551468a493a3d42f780829d91d6411307b9d1a8442830a09cfddf725d` |
| bytes | 311786 |
| snapshot | `read-in-flight--desktop.snapshot.txt` |
| snapshot sha256 | `c181eb8de8f60c4c4e3eeb0aaa35b4d984b648674ab7c55e3e494bb18e383db9` |
| snapshot bytes | 2485 |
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
| sha256 | `1b7821b57bf0820335f5206225fb33b1062d2cca4e3d30cc11747b21fc874ac8` |
| bytes | 778649 |
| snapshot | `register-overflow--desktop.snapshot.txt` |
| snapshot sha256 | `b60781e4f949c8baa23ae50a364280e2ab8c144f00d5b90cd6069aa11175b313` |
| snapshot bytes | 73421 |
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
| sha256 | `c21af67f3a7f733dd17ec49d15412b62abc1c67cdcacf077ecaa74d7136e520a` |
| bytes | 815815 |
| snapshot | `register-overflow-expanded--desktop.snapshot.txt` |
| snapshot sha256 | `f83c34d80bd76215439640f5e881e9c52943e6fa24b550987ce7c68485eecbf7` |
| snapshot bytes | 73454 |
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
| sha256 | `903b99aff0d12aafc24aec36438a6e9d518f9d94f0e3b88f15f59c8e36ad8578` |
| bytes | 452998 |
| snapshot | `share-consent--desktop.snapshot.txt` |
| snapshot sha256 | `b943a166e74cf97095cba460756dd24e0877e1bfdd907776c68f4b4685cf9939` |
| snapshot bytes | 31120 |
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
| sha256 | `2d808dfbdc5b46ccc4cfc880bf6c8938355fc27c8935f342e4de206cacb85a46` |
| bytes | 331707 |
| snapshot | `share-legacy--desktop.snapshot.txt` |
| snapshot sha256 | `48b1083087a94443e0f62f850fe4f9ee9cb6aee85a9466469ec5a1a3d8e69854` |
| snapshot bytes | 6532 |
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
| sha256 | `cb808631803aaff9a8788c8fb7ebf172786f30b7a04c74c9fcf170bb846feb1a` |
| bytes | 248557 |
| snapshot | `share-not-found--desktop.snapshot.txt` |
| snapshot sha256 | `4b769439254c267a1e5484d85aa5a91b42ee628ef1fe189d3344610b21340e7d` |
| snapshot bytes | 2670 |
| viewport | 1440x900@2x (desktop) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-error` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share link that resolves to nothing — the degraded share surface |
| expected behaviour | One plain heading, one sentence allowing both readings — wrong link, or removed share — and two ways onward. The page claims nothing about which of the two happened, because it does not know. |

### `share-not-found--mobile.png`

| field | value |
| --- | --- |
| sha256 | `42761954bf35e96933f21ae27bf222af2332157c4942a1f13e5e038c850cba56` |
| bytes | 188435 |
| snapshot | `share-not-found--mobile.snapshot.txt` |
| snapshot sha256 | `8bb1156bb3fe77c3160bbce15574656f416eb67cdada196da0ab56c4df471bcc` |
| snapshot bytes | 1500 |
| viewport | 375x812@3x (mobile) |
| url | `/inspection.html`, query `?share=Ab3xQ7zK9mNpR2sTuV4w` |
| framed on | `.insp-error` at scroll offset 0 |
| browser | `HeadlessChrome/148.0.7778.96` |
| state captured | A share link that resolves to nothing — the degraded share surface |
| expected behaviour | One plain heading, one sentence allowing both readings — wrong link, or removed share — and two ways onward. The page claims nothing about which of the two happened, because it does not know. |

### `share-paired-no-model--desktop.png`

| field | value |
| --- | --- |
| sha256 | `9f052ca35a17542d196819e5a0260e70af4af64986cf5744033c2fe3b5ae6a9f` |
| bytes | 331727 |
| snapshot | `share-paired-no-model--desktop.snapshot.txt` |
| snapshot sha256 | `48d13363ce698617f932e6af972aa244999bd8f30cca3cdf89f4d12cfa397f1e` |
| snapshot bytes | 6470 |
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
| sha256 | `05a5e29e56f177bd66c424b56c82ef7dd993a76bb89585dfd618172b9841413f` |
| bytes | 344434 |
| snapshot | `share-receipt--desktop.snapshot.txt` |
| snapshot sha256 | `921a3bd264c0abf61060dc10308188c6468743852a86cd7576282a2001cb5e61` |
| snapshot bytes | 7040 |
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
| sha256 | `0d642c70f6f09657d8b1dc8747f2c621e33bf16c7900e5cb9cc9cb3a6bbca073` |
| bytes | 309365 |
| snapshot | `share-single--desktop.snapshot.txt` |
| snapshot sha256 | `2d624ac10f611db265c761cd6c35b467e8bb0829afb71780e732b9bfd53012f7` |
| snapshot bytes | 6635 |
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
| sha256 | `22fcfa43a02faa1186ffa06198c4909d9f16df8b27e2d51dc3f7845b094e910b` |
| bytes | 314665 |
| snapshot | `share-single-empty--desktop.snapshot.txt` |
| snapshot sha256 | `355e5ec75168d6fdc4a1e0ff5bac8d795fc8703a614f621ca46137f189b82cbd` |
| snapshot bytes | 5919 |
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
| sha256 | `49ae5043824da277d741fd7c66dd3d050a9ce99decce45ac34d3a114f9667d30` |
| bytes | 582194 |
| snapshot | `single-empty--desktop.snapshot.txt` |
| snapshot sha256 | `c8c3d6cf7dcc5b53a981110c65459ade3bd6c787660fdfe1c115db33d8645c74` |
| snapshot bytes | 12877 |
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
| sha256 | `8bd3f449515440149cfa5277f09c233a70777fbd5594e15567914bd2d755ff33` |
| bytes | 485723 |
| snapshot | `single-empty-read--desktop.snapshot.txt` |
| snapshot sha256 | `d95fed1f2747ba2f2f0172f87d3e910f1161759762182c33d896c4c7a5064b6d` |
| snapshot bytes | 12476 |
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
| sha256 | `373259c25a1c67bed7f1c4667f6252289cdc6f29fdabaac327428767c3ef1413` |
| bytes | 639632 |
| snapshot | `single-findings--desktop.snapshot.txt` |
| snapshot sha256 | `14c7ef187bec1d6c799d7828461288fff63efe46149239c02fb13d9ec6cf1520` |
| snapshot bytes | 30175 |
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
