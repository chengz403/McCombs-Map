# McCombs Map

Walkable 3D maps of McCombs GSB Level 3 and CBA Level 2. The standalone HTML pages use Three.js from a CDN and require no build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000. On the third-floor page, select **CBA Level 2** below the minimap to open the second-floor walkthrough.

Level 2 opens in **Walkthrough** at the Hall of Honors. Move the character with WASD, the arrow keys, or the on-screen arrows on touch devices. The camera follows automatically. Search for **2.304** to see orange floor arrows to McCombs Success Scholars, or choose **Overview** to see the whole floor. **GSB Level 3** returns to the third-floor page. Level 2 covers CBA and the Hall of Honors, with schematic distances and room interiors.

Floor plan references are the [CBA second floor](https://live-red-mccombs-school-of-business.pantheonsite.io/wp-content/uploads/2025/02/CBA2_2025.svg), the [Hall of Honors](https://live-red-mccombs-school-of-business.pantheonsite.io/wp-content/uploads/2025/01/CBA2_HallofHonors_2021.svg), and the [GSB second floor](https://live-red-mccombs-school-of-business.pantheonsite.io/wp-content/uploads/2025/02/GSB2_2025.svg).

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
