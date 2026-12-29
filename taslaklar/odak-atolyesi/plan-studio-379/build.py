"""Build the offline Plan Studio 379 application from this checkout (Python 3.10+)."""
import base64
import gzip
import hashlib
import json
import re
from pathlib import Path

here = Path(__file__).resolve().parent
read = lambda file: file.read_text(encoding="utf-8-sig")
files = json.loads(read(here / "assets.json"))
payload = {}
for name, meta in files.items():
    if Path(name).name != name or name == "rayon-local.js":
        raise ValueError(name)
    roots = {"common": here.parent, "321": here.parent / "plan-studio-321", "335": here.parent / "plan-studio-335", "336": here.parent / "plan-studio-336", "337": here.parent / "plan-studio-337", "338": here.parent / "plan-studio-338", "339": here.parent / "plan-studio-339", "340": here.parent / "plan-studio-340", "341": here.parent / "plan-studio-341", "342": here.parent / "plan-studio-342", "343": here.parent / "plan-studio-343", "344": here.parent / "plan-studio-344", "345": here.parent / "plan-studio-345", "346": here.parent / "plan-studio-346", "347": here.parent / "plan-studio-347", "348": here.parent / "plan-studio-348", "349": here.parent / "plan-studio-349", "350": here.parent / "plan-studio-350", "351": here.parent / "plan-studio-351", "352": here.parent / "plan-studio-352", "353": here.parent / "plan-studio-353", "354": here.parent / "plan-studio-354", "355": here.parent / "plan-studio-355", "356": here.parent / "plan-studio-356", "357": here.parent / "plan-studio-357", "358": here.parent / "plan-studio-358", "359": here.parent / "plan-studio-359", "360": here.parent / "plan-studio-360", "361": here.parent / "plan-studio-361", "362": here.parent / "plan-studio-362", "363": here.parent / "plan-studio-363", "364": here.parent / "plan-studio-364", "365": here.parent / "plan-studio-365", "366": here.parent / "plan-studio-366", "367": here.parent / "plan-studio-367", "368": here.parent / "plan-studio-368", "369": here.parent / "plan-studio-369", "370": here.parent / "plan-studio-370", "371": here.parent / "plan-studio-371", "372": here.parent / "plan-studio-372", "373": here.parent / "plan-studio-373", "374": here.parent / "plan-studio-374", "375": here.parent / "plan-studio-375", "376": here.parent / "plan-studio-376", "377": here.parent / "plan-studio-377", "378": here.parent / "plan-studio-378", "379": here}
    source = roots[meta["source"]] / name
    data = read(source)
    if hashlib.sha256(data.encode()).hexdigest() != meta["sha256"]:
        raise ValueError(f"Source differs from Plan Studio 379: {name}")
    payload[name] = data

editor = read(here / "editor.html")
template = read(here / "shell.html")
for name in re.findall(r'(?:src|href)="([\w.-]+\.(?:css|js))\?v=\d+"', editor + payload["stair-editor.html"]):
    if name not in payload:
        raise ValueError(f"Missing dependency: {name}")
for name in ("homeCatalog", "data"):
    value = json.loads(re.search(r'<script id="' + name + r'" type="application/json">(.*?)</script>', template)[1])
    if value not in [None, {}]:
        raise ValueError("The distribution must not contain project records.")
program = json.dumps({"editor": editor, "assets": payload}, ensure_ascii=False, separators=(",", ":"))
packed = base64.b64encode(gzip.compress(program.encode(), compresslevel=5, mtime=0)).decode()
assert template.count("@@PROGRAM@@") == 1
target = here.parent / "prefabrik-379.html"
target.write_text(template.replace("@@PROGRAM@@", packed), encoding="utf-8", newline="\n")
print(f"{target.name}  {hashlib.sha256(target.read_bytes()).hexdigest()}")
