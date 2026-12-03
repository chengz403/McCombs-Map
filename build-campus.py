"""Build the single-file campus game for hosting or downloading."""
import base64
import json
import subprocess
from datetime import datetime, timezone
from html import escape
from pathlib import Path

root = Path(__file__).resolve().parent

def git_value(*args):
    try:
        result = subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True, encoding="utf-8")
    except OSError:
        return ""
    return result.stdout.strip() if result.returncode == 0 else ""
assets = {
    "atriumWallReference": "atrium-wall-reference.png",
    "directory": "level4-directory.jpg",
    "memorial": "treleven-memorial.jpg",
    "peggy": "peggy-lounge-textures.jpg",
    "secondPortrait": "second-floor-portrait.jpg",
    "secondHistory": "second-floor-history.jpg",
    "secondWilliamsMemorial": "second-floor-williams-memorial.jpg",
    "secondHallwayPrint": "level2-hallway-print.jpg",
    "tvSlides": "tv-slides.jpg",
    "salemDisplay": "salem-lobby-display.jpg",
    "salemNorthScreen": "salem-north-screen.jpg",
    "salemNorthDirectory": "salem-north-directory.jpg",
    "salemNorthDedication": "salem-north-dedication.jpg",
    "salemEscalatorScreen": "salem-escalator-screen.jpg",
    **{f"minimap{level}": f"minimap-directory-{level}.jpg" for level in range(2, 6)},
}
encoded = {
    key: ("data:image/png;base64," if file.endswith(".png") else "data:image/jpeg;base64,") + base64.b64encode((root / "assets" / file).read_bytes()).decode("ascii")
    for key, file in assets.items()
}
scripts = ["mobile-performance.js", "wayfinding.js", "campus-map.js", "directory-map.js", "models/level2.js", "models/level3.js", "models/level4.js", "models/level5.js",
           "models/level6.js", "campus-layout.js", "campus.js"]
branch = git_value("branch", "--show-current") or git_value("rev-parse", "--short", "HEAD") or "local"
changed = git_value("diff", "HEAD", "--name-only", "--", *scripts, "models/shell.html", "build-campus.py", "assets")
local_files = [root / name for name in changed.splitlines() if (root / name).is_file()]
updated = (datetime.fromtimestamp(max(path.stat().st_mtime for path in local_files), timezone.utc).isoformat()
           if local_files else git_value("log", "-1", "--format=%cI"))
updated = updated or datetime.now(timezone.utc).isoformat()
author = (git_value("config", "user.name") if local_files else "") or git_value("log", "-1", "--format=%an") or "Unknown updater"
stamp = (f'<aside class="version-watermark" aria-label="Map version">'
         f'<span title="{escape(branch, quote=True)}">Branch: {escape(branch)}{" · local edits" if local_files else ""}</span>'
         f'<span>Updated: {escape(author)}, <time id="build-updated" datetime="{escape(updated, quote=True)}">{escape(updated)}</time></span></aside>')
header = (root / "models/shell.html").read_text(encoding="utf-8").replace("<!-- MAP_VERSION_WATERMARK -->", stamp)
s = ["const CAMPUS_ASSETS=" + json.dumps(encoded, separators=(",", ":")) + ";"]
s.append("const buildUpdated=document.getElementById('build-updated');"
         "buildUpdated.textContent=new Date(buildUpdated.dateTime).toLocaleString(document.documentElement.lang||'en',"
         "{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});")
s.extend((root / script).read_text(encoding="utf-8") for script in scripts)
three = '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"></script>'
(root / "index.html").write_text(header + three + "\n<script>\n" + "\n".join(s) + "\n</script>\n</body>\n</html>\n", encoding="utf-8")
