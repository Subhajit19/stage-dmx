# BPC Stage Lab

A browser based 3D stage lighting preview for Baul Prog Collective. Built with React, React Three Fiber, Drei, Three.js, React Postprocessing, and Tailwind CSS.

## Working document: QLC+ control plan

The [BPC Stage Lighting Manual, Revision 2](./BPC_Stage_Lighting_Manual_Rev2.pdf) is the working reference for wiring and stage placement. This table defines the planned control ownership. The browser is still a preview; the live patch awaits verified fixture channel data.

The [fixture register and manufacturer intake](./docs/fixture-register.md) records the candidate SHEHDS PAR channel map, proposed four-light patch, and a reusable template for other vendors and focus lamps.

| Layer | Responsibility |
| --- | --- |
| QLC+ | Own physical fixture definitions, DMX addresses, show scenes, chase and fade timing, master, blackout, and ENTTEC Open DMX USB output. |
| Stage Lab wrapper | Connect to QLC+, trigger mapped controls, show live status, and render the six-light stage preview. |
| Hardware | Laptop → ENTTEC Open DMX USB → four floor PARs. Add the two focus lamps to the live patch only after their control method is confirmed. |



## Stage lighting manual

The uploaded [BPC Stage Lighting Manual, Revision 2](./BPC_Stage_Lighting_Manual_Rev2.pdf) is included in this repository. It covers the four-PAR wiring path from laptop and QLC+ through the ENTTEC Open DMX USB, stage placement, show-day checks, troubleshooting, and the planned QLC+ workflow.

The manual's 10-channel PAR mode and suggested start addresses are **provisional**. Check the [fixture register](./docs/fixture-register.md), the included SHEHDS manual, and the physical fixtures before patching or sending live output. The two focus lamps will be specified in the second pass.

## Run locally

Requires Node.js 20.19+ and npm.

```bash
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). Run `npm run build` to produce `dist/`.

## Baseline rig

| Preview ID | Position | Current controls | Live patch |
| --- | --- | --- | --- |
| W1–W2 | Floor, stage left | Intensity, RGB, white, amber | Pending actual fixture DMX mode |
| W3–W4 | Floor, stage right | Intensity, RGB, white, amber | Pending actual fixture DMX mode |
| F1 | Front of house, aimed at vocal | Intensity | Focus lamp model pending |
| F2 | Front of house, aimed at center | Intensity | Focus lamp model pending |

The four wash previews represent the four planned floor PARs, two per side and angled inward to reduce projector spill. The pair of focus previews represents fixed warm front lights. Their aim and color are illustrative and cannot be changed from this dashboard. `src/rig.js` is the source of fixture IDs, stage positions and starter looks. The rear projection retains “jalshaghor presents: BPC”.

## Preview controls

- Drag the stage to orbit or scroll to zoom; select a fixture fader to edit its available controls.
- Master and blackout affect the rendered lights. Atmospheric haze and bloom affect the 3D image only.
- Save four preview cues in this browser, recall them with a fade, or run the timed chase. This is local rehearsal state, not a QLC+ show file. Older twelve-fixture cues remain untouched in the browser under the previous storage key.
- Sound Active requests microphone permission and uses approximately 40–160 Hz to pulse the four wash previews. Audio is neither saved nor uploaded. Microphone input needs localhost or HTTPS.

## QLC+ integration boundary

This baseline has **no DMX output**. QLC+ will own the physical fixture definitions, channel patch, scenes, chases and ENTTEC Open DMX USB output. A later wrapper can mirror QLC+ state and operate its Virtual Console widgets from this dashboard. It must visibly distinguish disconnected preview from live output and should avoid competing Simple Desk overrides when QLC+ scenes own the channels.

The [candidate SHEHDS channel table](./docs/fixture-register.md) records the published 6- and 10-channel modes and proposed starts (001, 011, 021, 031). Confirm the exact fixture and its included manual, then bench-test the channels before a live patch. Add the focus lamp models and control modes to the fixture register when known. Do not infer UV, strobe or focus movement capabilities from this preview. For this baseline, the physical hardware wiring and QLC+ configuration stay in `BPC_Stage_Lighting_Manual_Rev2.pdf` as reference, not as verified fixture data.

The rendered beams and washes are artistic approximations. Verify stage focus, projector spill and fixture output at the venue.

## Release notes

### 1.0.0 baseline preview — December 15, 2026

- Replaced the earlier eight-PAR/four-moving-head mock rig with four floor washes and two fixed warm front focuses.
- Set two washes on each side, angled inward; aimed the front focuses at the vocal and center areas.
- Added a separate amber preview control beside RGB and white for each wash. Focus lamps have intensity control pending their actual fixture specification.
- Kept the rear projection artwork with “jalshaghor presents: BPC” and refined the beam rendering to leave the screen and silhouettes legible.
- Retained the master dimmer, blackout, atmospheric haze, microphone-driven bass pulse, four local preview cues, fade timer, and chase.
- Started a new six-fixture cue storage key so older twelve-fixture browser cues are not interpreted as this rig.
- Documented the planned QLC+ ownership of real fixture definitions, DMX output, scenes, and chases. This release is **preview only** and does not send DMX.
