# Fixture register and manufacturer intake

This is the working record for fixture specifications and the future QLC+ patch. A row marked **candidate** is documentation, not a live output profile. Verify the supplied manual and the physical fixture before sending DMX.

## Candidate wash: SHEHDS 18 × 18 W RGBWA+UV PAR

| Field | Current information |
| --- | --- |
| Role | Four floor washes, W1–W4 |
| Manufacturer / model | SHEHDS aluminum alloy LED flat PAR, 18 × 18 W, RGBWA+UV (6-in-1); listing model “18X18W 6IN1” |
| Purchase reference | [Amazon ASIN B0BQVM3ZSL](https://www.amazon.com/dp/B0BQVM3ZSL) |
| Manufacturer | [SHEHDS product page](https://shehds.com/products/aluminum-alloy-led-flat-par-18x18w-lighting-dj-par-cans-dmx-512-light-wash-stage-lighting) and [manual catalog](https://shehds.com/pages/user-manual-download) |
| DMX modes | 6 channels and 10 channels, per published manual copies |
| Patch status | Candidate; exact SKU, firmware/display menu and included manual await bench check |

### Candidate 10-channel mode

Offsets are relative to each fixture's start address. Published manual copies agree on the basic channel order, but disagree on some effect range boundaries. Record the exact values from the included manual and test the unit before building a QLC+ definition.

| Offset | Function | Stage Lab mapping / note |
| --- | --- | --- |
| 1 | Total dimmer | Wash intensity |
| 2 | Red | RGB red |
| 3 | Green | RGB green |
| 4 | Blue | RGB blue |
| 5 | White | White emitter |
| 6 | Amber | Amber emitter |
| 7 | UV | No dashboard control yet; keep at zero for baseline scenes |
| 8 | Strobe | Determine steady/off value on hardware before static cues |
| 9 | Auto / sound program selector | Keep in no-effect range for manual RGBWA control; verify range boundaries |
| 10 | Program speed / adjustment | Not used by baseline static cues |

A [reproduced SHEHDS manual](https://manualzz.com/doc/html/81041007/shehds-big-aluminum-alloy-led-par-18x18w-rgbwa-user-manual) lists CH9 as 0–49 no effect, 50–99 auto 1, 100–149 auto 2, 150–249 auto 3, and 250–255 sound. A [second scan](https://www.manualslib.com/manual/3112487/Shehds-Aluminum-Alloy-Led-Flat-Par-18x18w-Lighting.html?page=3) uses slightly different boundaries. The precise CH8 steady range is also unconfirmed. Do not use those program ranges as a live profile until checked against the shipped manual and fixture.

### Candidate 6-channel mode

CH1–CH6 directly control red, green, blue, white, amber, and UV. This mode has no separate total dimmer, strobe, or internal-program channels. A scanned menu shows d001–d512 for 10-channel addressing and A001–A512 for 6-channel addressing; verify the display on the received units.

### Proposed start addresses if 10-channel mode is confirmed

| Preview ID | Position | Candidate start | Channel span |
| --- | --- | ---: | --- |
| W1 | Floor, stage left | 001 | 001–010 |
| W2 | Floor, stage left | 011 | 011–020 |
| W3 | Floor, stage right | 021 | 021–030 |
| W4 | Floor, stage right | 031 | 031–040 |

These addresses avoid overlap in 10-channel mode. Set and test each fixture individually. Keep the rear projection screen clear of direct wash spill. The two front focus lamps remain unpatched until their exact model and control method are known.

## Add another manufacturer or fixture

Copy the following tables for each distinct model and revision. Attach or link the manufacturer's own channel chart and note any differences seen on the actual unit. Use one record per fixture type; list multiple instances and addresses under that record.

| Field | Entry |
| --- | --- |
| Manufacturer and exact model / SKU |  |
| Hardware or firmware revision; label/photo |  |
| Vendor / purchase link |  |
| Manufacturer product page |  |
| Manufacturer manual / DMX chart URL or repository path |  |
| Fixture role and quantity (wash, focus, etc.) |  |
| DMX modes, footprint, and display codes |  |
| DMX connector and power details |  |
| Planned instance IDs, positions and start addresses |  |
| QLC+ fixture definition name / source |  |
| Status (candidate / manual checked / bench verified / live patched) |  |
| Checked by and date; observed differences |  |

| Mode | Offset | Function | DMX value range | Default / safe value | Verified on unit? |
| --- | ---: | --- | --- | --- | --- |
|  | 1 |  |  |  |  |

**Intake workflow:** capture the vendor listing and manufacturer's manual; confirm the label, mode and display on the physical unit; test every channel with a single fixture; then record the verified ranges and patch QLC+. A future Stage Lab wrapper should consume only bench-verified profiles and distinguish preview from live output.
