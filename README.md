# McCombs Map: CBA 6th Floor

A walkable, third-person 3D model of the CBA 6th floor and the Sixth Floor Walkway to CBA North. The layout is traced from the two floor plans; colors, materials and props come from photos of the hallways. It is a single HTML file using three.js from a CDN, so there is no build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk forward / back | W / S or ↑ / ↓ | Push the joystick up / down |
| Turn left / right (the view turns with you) | A / D or ← / → | Push the joystick left / right |
| Step aside | Q / E | — |
| Look | Drag | Drag |
| Jump | Space | Jump button |
| Run | Shift | Push the joystick to the edge |
| Zoom | Scroll | — |

## What's modeled

- **Every room on the floor plan:** about 110 rooms, each with a door and a room plaque on the side that faces the hallway.
- **Walls:** eggshell paint (a soft, slightly yellow off-white, sampled from the photos) with a black rubber base on every painted wall in the building and the walkway; only the 6.426 / 6.432 suite keeps its grey fabric panels.
- **North wing (6.3xx and 6.48x–6.49x):** eggshell walls with a black base, oak doors in black frames, a dead-end hallway with an EXIT sign, trash and recycling bins.
- **South-east corner (floor plan + walk-through videos):** the south corridor, with white tile, pairs of grey squares down the middle and blue and terracotta recycling bins, passes 6.426A's oak door on the right and ends at a vestibule under an EXIT sign. On the vestibule's east wall, the black-framed glass double doors of the **Herb Kelleher Entrepreneurship Center** (6.424, with 6.424A behind it) sit under the center's name in raised letters, with an oak-framed display case beside them. The hall then runs west to the Republic Capital Group Wealth Management Conference Room (6.420), whose double door has one leaf open under the lettering and an EXIT sign, with teal benches along 6.426A's wall and a white and a blue bin by the door. On the hall's south side: the entrance to 6.422 (an oak-framed glass door under a dark transom with a black sidelight, 6.422A inside), a white pier, and the stair lobby with the south-east stair's double oak doors and an extinguisher cabinet, which also leads to the corridor along the atrium. 6.426A runs the full width between 6.420 and the corridor, and the 6.426 / 6.432 suite is entered from the corridor between 6.432N and 6.426, as on the plan. Start at "Herb Kelleher Center · entrance", "Hall · Republic Capital Group" or "South corridor · toward Herb Kelleher".
- **CBA North corridor (the default start, from the photos of the top of the escalator):** the walkway leads into the corridor marked "◀ CBA NORTH" on the floor plan. It has dark terrazzo, the big hanging sign for the Rosenbaum Center for Behavioral Business Studies and the Republic Capital Group Wealth Management Conference Room, the glass-front office suite on the left, the bench hall opening on the right, and the Rosenbaum Center opening in the end wall under its lettering and an EXIT sign. By the opening: a whiteboard easel, a sign stand, notices, and a bench with someone waiting.
- **Office suite behind the glass doors (photo):** frameless glass double doors with bronze rails, PULL handles and a brass threshold, the right leaf swung open, on the north side of the CBA North corridor. Inside: a waiting area with black, light-blue and orange chairs against a grey partition, and the long carpeted hall of 6.306–6.326 on the left with honey-oak doors, wastebaskets and a door under an EXIT sign at the far end. Start at "Glass doors to the office suite".
- **Atrium (from photos of the McCombs atrium):** four floors deep. Level 6 is the top floor: a continuous band of dark-framed glass with blinds behind it all the way round. Above it are a cream stone parapet with dark louvers and a hipped glass skylight on a black steel frame. Below level 6, three floors of red brick with tall, narrow windows. On the ground floor: glass shopfronts, the green-and-white "Research That Impacts Tomorrow" storefront with screens, a Longhorn head between the window rows, pennants on angled poles ("Competitive Spirit", "Learning", "Individual Opportunity", "Discovery"), globe lamps, and square light-wood tables with mustard chairs on a polished grey floor. From the west corridor you look out through floor-to-ceiling glass with a black rail, between terracotta columns, with two club chairs by the glass. Pick "Atrium overlook" to look across, or "Atrium · ground floor café" to walk among the tables.
- **West corridor (corridor along the atrium):** the dark terrazzo from the bench hall runs past the elevator and ends at a dark strip, with white tile beyond. The **elevator** (photo) sits in a recessed alcove under a lowered soffit with two downlights and a sprinkler head. It has stainless doors in a stainless frame, a position indicator and a fire-service call panel on one side, and the "The science of conscience · Ethics Unwrapped" poster on the other. Across the corridor, the **6.402 Behavioral Lab door** (photo) is set back in a shallow recess beside the terracotta column at the atrium's corner: a honey-oak door with a narrow vision window, a dark frame, the 6.402 plaque, a "Not an entrance. Please go around." sign, and a glass-fronted bulletin case on the side wall. Two beige lounge chairs sit by the atrium glass. The corridor continues to the stairs, restrooms and 6.404–6.418. Start at "Elevator · west corridor" or "6.402 · Behavioral Lab door".
- **Sixth Floor Walkway:** dark speckled terrazzo, terracotta columns, two escalators side by side down to level 5 (the west one tops out at the west end, the east one at the CBA end) inside a well with a solid half-wall and a black rail, green club chairs, tan doors for offices 6.202–6.220, and the glass doors into the Finance Office with the clock and STAIR 4 sign beside them (from the walkway video). Start at "Walkway · toward the Finance Office" to match the video's view.
- **Floor:** dark, glossy brown terrazzo on the walkway, the CBA North corridor and the bench hall; white speckled tile on the rest of the main floor. Past the Rosenbaum Center opening, the entry hall and the narrow hall by 6.494–6.498 have cream tile with scattered brown and tan squares, and the 6.489–6.492 office hall and the 6.304 suite have plain white tile. Carpet in the Herb Kelleher Center and the glass-front office suite.
- **Rosenbaum Center entry (from the walk-through video):** through the opening, a hall with a long cork bulletin board on the right ends at the yellow 6.498 door; the narrow hall on the left ends at the yellow 6.494 door with a narrow window.
- **Rosenbaum office halls (from the second walk-through video):** eggshell walls, plain white glossy tile through the whole north wing, oak doors in black frames with room plaques, small black wastebaskets beside the doors, and a grey and blue recycling pair at the end of the 6.304 hall.
- **Camera:** in tight halls where there's no room behind you, the view switches to first person.
- **Bench hall (photos):** just before the Rosenbaum Center opening, the CBA North corridor turns right into the wide hall between the 6.304 suite and 6.499, as on the floor plan. It runs down to the south-west stairs. On the left: teal-and-wood benches, and the yellow 6.499 door with a narrow window. On the right, where the 6.304 suite starts: a grey and blue round bin pair, a "Quiet Please · Office Area" plaque, a wall TV and the lighter patch of wall. After that come the first 6.304 suite opening, two more benches and a wood cube. Next is the water station: a grey wall fountain with a stainless basin, bubbler, push bar and backsplash, with a recessed extinguisher cabinet beside it and the 6.304 plaque and Rosenbaum Center arrow sign above it. The second 6.304 opening comes right before the corner. At the bottom are the stairs' double oak doors with push bars and small windows under an EXIT sign. The STAIR sign is on the wall at the top corner of the frame, with a card reader and light switch below it. The hanging "← Republic Capital Group / Wealth Management Conference Room" sign points left into the corridor along the atrium, which leads to the elevator, restrooms and the rest of the loop. Start at "Bench hall · toward the stairs".
- **6.304 suite (photos):** both openings from the bench hall lead into white-tile halls with oak doors; the upper one ends at 6.304B with an "Are you TUF enough?" poster and an EXIT sign. Type `6.304` in the finder to go to the suite entrance.
- **People on the floor:** six people walk to real office doors along the halls, keep to the middle and to the right, slow down and step aside for you and each other, slide along walls instead of pushing into them, pause at a door, then pick a new one. They glance at you as you pass, and you can't walk through them.
- **Turning corners:** turning swings the view with you, like turning your head. Walking into the end of a hall that only continues one way turns you that way on its own; at a T-junction you choose.
- **No diagonal shortcuts:** people and the route arrows walk straight down the halls and turn square at corners, the way people walk in a building.

On the plan, north is to the left. The minimap follows you and keeps the plan's orientation.

## Features

- **Find a room:** type any room number (`6.492`, `6.432K`, `6.202`) or `elevator`, `restroom`, `stairs`, `walkway`, `atrium`, `lab`, `republic`, `kelleher`, `suite`. You get arrows on the floor, a beacon at the door, turn-by-turn steps and the route on the minimap. Routing uses A* on a walkable grid that moves only along the hall axes and penalizes turns, so new rooms are routed around automatically.
- **Start at an entrance:** teleport to the CBA North corridor, the bench hall, the glass suite doors, the atrium, the elevator, the Herb Kelleher Center, or either end of the walkway.

## Extending the map

Coordinates in `index.html` use the pixel grid of the 6th floor plan (1542×956), at 0.045 m per pixel. The walkway plan has its own grid; `wu()` and `wv()` convert it.

- **Rooms:** add `[label, x1, y1, x2, y2, door]` to `ROOMS`. `door` is the side facing the hallway (`n`, `s`, `e`, `w`) plus an optional position along that side, e.g. `'e.3'`. The room finder, minimap and routing pick it up.
- **Full names:** add the room to `NAMES` to show a full name in the finder.
- **Entrances:** add an entry to `ENTRANCES` with a spawn `pos` and a `look` target.
- **Suite look:** anything inside the `SUITE` rectangle gets the grey panel walls and carpet.

Rooms are drawn from the floor plan. Interior details (furniture, signs) are only modeled where there are photos.
