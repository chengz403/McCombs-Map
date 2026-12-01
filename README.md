# McCombs Map

Walkable 3D map of McCombs GSB Level 3. The standalone HTML page uses Three.js from a CDN and requires no build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000.

## GSB Level 3 controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Left joystick |
| Look | Drag | Drag |
| Jump | Space | Jump button |
| Run | Shift | Push the joystick to the edge |
| Zoom | Scroll | — |

## What's modeled on GSB Level 3

- **Escalator hallway:** wood wall with bulletin board, escalators down, GSB 3.128 recessed entry with double doors, teal Student Honor Code wall, benches, hanging wayfinding sign, windows at the far end.
- **Salem Center lobby (3.118):** curved pixel-film glass wall with a scrolling LED stock ticker, Corporate & Foundation Relations (3.126) door, wall clock showing the real time, column and the north entrance doors.

## Features

- **Find a room:** type the start of a room number or a name like `Salem Center` and choose a suggestion. Floor arrows stay in place along the walking route, and the direction prompt gives the next general heading. The finder also accepts `exit`.
- **Start at an entrance:** teleport to the north entrance or the escalator hallway.

## Extending the map

Coordinates in `index.html` use the pixel grid of the floor-plan directory photo: `X(px)` and `Z(px)` convert to meters at 0.05 m per pixel.

- **Rooms for the finder:** add an entry to `ROOM_DB` with a `dest` point in front of the door.
- **Entrances:** add an entry to `ENTRANCES` with a spawn `pos` and a `look` target.
- **Routing:** if new walls block a route, add walkable waypoints to `NODES`.

Edit `wayfinding.js` to change the shared room suggestions or route guidance. Run `python3 sync-wayfinding.py` to update the floor pages that use it. Each HTML page includes the shared code so that its raw download can still run on its own.

The ticker prices are simulated, not live quotes.

## CBA / GSB Level 2 (work in progress)

`cba-second-floor.html` is the second-floor walkthrough. The Hall of Honors region is built directly from the
`CBA Second Floor Hall of Honors` floor plan (north is up, 0.039 m per plan unit: its six entry door leaves are
23.5 units, a standard 36 in door). Everything in that region is placed in plan units through `hall(x, y)`.

- **West to east:** TV wall, aisle, lockers, escalators, one thick wall, carpet with two columns, Hall of Honors with the NYSE booth, glass entry vestibule.
- **TV wall:** a north-south wall at plan x = 79.2 with the screens facing the aisle (east). The lockers sit between the orange pilasters on the opposite side of the aisle.
- **Escalators:** two flights running north-south, parallel to the TV wall and against the thick wall.
- **The thick wall** (plan x 307.5 to 335.4) is one solid block. Its west face is the wall beside the escalators; its east face holds the Faculty Honors Hall plaques.
- **CBA North:** glass doors, orange pilaster and bins at the north end of the aisle.

The CBA and GSB wings are still the earlier traced layout. They attach through the corridor that leaves the south lobby, and they have not been rebuilt from their own plans yet.

Hall positions live in `HP` and `FW` near the top of the script, so the plan numbers can be adjusted in one place.
