# McCombs Map

Walk through GSB and CBA Levels 3, 4 and 5 in one 3D game. Both escalator banks connect the floors. The CBA escalators also reach the Level 6 atrium overlook. Use your movement controls to walk across the animated treads. The minimap follows you and switches floors on the slope.

## Play

Download and open [the raw game HTML](https://raw.githubusercontent.com/chengz403/McCombs-Map/main/index.html) or serve this folder with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000). The HTML includes the floor models and their textures. It loads Three.js from a CDN.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | WASD or arrow keys | Left joystick |
| Look around | Hold right-click and drag | Drag |
| Jump | Space | Jump button |
| Run | Shift | Push the joystick to the edge |
| Zoom | Scroll all the way in for first person | — |
| Auto-walk | Auto-walk button or T | Auto-walk button |

Use **Find a room** to get stable directions across floors. For example, search for Ford Career Center, 3.128, or 5.130. Select **Auto-walk** in the directions to follow the route, including escalator trips. Use your movement controls or select **Stop walking** to take over. On Levels 3 through 5, the GSB east hallway leads directly to the CBA study area and escalators. Use **Jump to a spot** to teleport to the Level 3 north or west outdoor entrance.

## Model sources

The campus uses the detailed Level 3 model from `third-floor`, the Level 4 model from `4th-floor`, and the Level 5 model from `feature/fifth-floor`. The Level 4 plan supplies the common world coordinates for the atrium and both escalator banks. The shared atrium keeps the Level 3 furniture. Its upper windows, glazing, and skylight follow the atrium photo and the upper-floor models.

- `models/level3.js`, `models/level4.js`, and `models/level5.js` contain floor geometry, rooms, collision boundaries, and waypoints.
- `campus-layout.js` aligns the floors and builds the shared atrium, escalators, and Level 6 overlook.
- `campus-map.js` draws the rooms, shared walls, and walkable corridors, with room numbers centered inside their outlines.
- `campus.js` handles the player, NPCs, minimap, and routes between floors. `wayfinding.js` supplies the room suggestions and stable direction cues.

Run `python3 build-campus.py` after an edit to regenerate the downloadable `index.html`.
