# Fiber-coupled Xe light source: assembled 3D layout

**Calculated layout, not yet built or measured.**

Open the viewer: https://donghyeonlee98.github.io/fiber-xe-source-3d/ (Korean: https://donghyeonlee98.github.io/fiber-xe-source-3d/?lang=ko, or the EN / Korean button at the top right)

## What is shown

| Stage | Parts |
|---|---|
| Lamp | Newport 66984-300XF-R1: 66902 research arc lamp housing (F/1 condenser, 1.5 in flange), 6258 300 W ozone-free Xe lamp |
| Filter | Newport 62020 filter holder with 81094 AM1.5G filter (50.8 x 50.8 mm) in the 33 mm collimated beam |
| Fiber launch | Newport 77776 fiber bundle focusing assembly (F/2.2, manual shutter, 11 mm ferrule input) |
| Fiber | Newport 77527 glass bundle, 3.2 mm active diameter, NA 0.56, 1829 mm |
| Exit optics | Thorlabs AD11F + SM1L15 + ACL25416U-A with two SM1RR rings; bundle face 10.7 mm from the lens; 15 mm spot at 91 mm working distance |
| 940 nm arm | Thorlabs M940L3 into SM1L30 (ACL25416U-B + ACL2520U-B) and SM1SMA, M107L02 fiber, SM1SMA + SM1L30 + ACL25416U-B at 30 deg to the Xe axis, same spot |
| Mounts | SM1RC/M, TR100/M, PH100/M, BA1/M on an M6 / 25 mm optical table |
| Electronics | Newport 69911 power supply (406 x 305 x 132 mm), Thorlabs DC40 LED driver |

## How to read it

Every part in the list carries one of three source tags:

- **from vendor drawing**: dimensions read from the manufacturer's dimensional drawing or spec page (positions inside the lens tubes are calculated from those numbers);
- **approximate (not in drawing)**: shape or size estimated from product photos or scaled from a drawing that does not dimension it;
- **assumed**: no source; a value chosen for this layout (for example the 81094 filter thickness, the lamp length, the sample size and the cable routes).

No manufacturer CAD files were used. The model was checked for overlapping solids; the only contacts are the fiber armour ends entering their ferrules and SMA sleeves.

Controls: drag to orbit, scroll or pinch to zoom, click a part (or a list entry) for its part number, dimensions and source. Toggles for the Xe and 940 nm light paths, a section cut at the optical axes, an explode slider and dimension labels.

Three.js r128 (MIT licence) is bundled in `vendor/`.
