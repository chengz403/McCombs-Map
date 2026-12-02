"""Build the single-file campus game for hosting or downloading."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
assets = {
    "directory": "level4-directory.jpg",
    "memorial": "treleven-memorial.jpg",
    "peggy": "peggy-lounge-textures.jpg",
    "secondPortrait": "second-floor-portrait.jpg",
    "secondHistory": "second-floor-history.jpg",
    "secondHallwayPrint": "level2-hallway-print.jpg",
    "tvSlides": "tv-slides.jpg",
    **{f"minimap{level}": f"minimap-directory-{level}.jpg" for level in range(2, 6)},
}
encoded = {
    key: "data:image/jpeg;base64," + base64.b64encode((root / "assets" / file).read_bytes()).decode("ascii")
    for key, file in assets.items()
}
scripts = ["wayfinding.js", "campus-map.js", "directory-map.js", "models/level2.js", "models/level3.js", "models/level4.js", "models/level5.js",
           "models/level6.js", "campus-layout.js", "campus.js"]
header = (root / "models/shell.html").read_text()
s = ["const CAMPUS_ASSETS=" + json.dumps(encoded, separators=(",", ":")) + ";"]
s.extend((root / script).read_text() for script in scripts)
three = '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>'
(root / "index.html").write_text(header + three + "\n<script>\n" + "\n".join(s) + "\n</script>\n</body>\n</html>\n")
