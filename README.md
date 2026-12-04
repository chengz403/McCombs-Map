# McCombs Map

Walk through Levels 2–6 of McCombs in one 3D game. The GSB escalators serve Levels 2–5 and the CBA escalators serve Levels 2–6. The Level 3 balcony overlooks the Level 2 plaza lobby, and Level 6 looks down into the shared CBA atrium. The minimap switches floors on the escalators.

## Play

**[Play McCombs Map online](https://chengz403.github.io/McCombs-Map/)**

Download and open [the raw game HTML](https://raw.githubusercontent.com/chengz403/McCombs-Map/main/index.html) or serve this folder with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000). The HTML includes the floor models and their textures. It loads Three.js from a CDN.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | WASD or arrow keys | Left joystick |
| Look around | Hold right-click and drag | Drag |
| Jump | Space | Jump button |
| Run | Shift | Push the joystick to the edge |
| Zoom | Scroll all the way in for first person | — |
| Auto-walk | Auto-walk button or T | Auto-walk button |

Use **Find a room** to get directions across floors. Search for a room number or an office name, then select **Auto-walk** to follow the route, including escalator trips. Use your movement controls or select **Stop walking** to take over. **Jump to a spot** lists the outdoor entrances on Levels 2 and 3.

## Model sources

The campus uses the Level 2 model from `casey-second-floor-claude-copy`, Level 3 from `third-floor`, Level 4 from `4th-floor`, Level 5 from `feature/fifth-floor`, and Level 6 from `6th-Floor`. Level 2 uses the Level 3 elevator banks as alignment points. The Level 4 plan supplies the common coordinates for the CBA atrium and both escalator banks.

- `models/level2.js` through `models/level6.js` contain floor geometry, rooms, collision boundaries, and waypoints.
- `campus-layout.js` aligns the floors and builds the shared atrium and escalators.
- `campus-map.js` draws the rooms, shared walls, and walkable corridors, with room numbers centered inside their outlines.
- `directory-map.js` aligns the Level 2–5 directory photos and the Level 6 plan with the live player and route overlays in the minimap.
- `campus.js` handles the player, NPCs, minimap, and routes between floors. `wayfinding.js` supplies the room suggestions and stable direction cues.

Run `python3 build-campus.py` after an edit to regenerate the downloadable `index.html`.
