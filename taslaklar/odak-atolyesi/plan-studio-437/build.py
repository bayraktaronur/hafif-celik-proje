"""Build the offline Plan Studio 437 application from this checkout (Python 3.10+)."""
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
    roots = {"common": here.parent, "321": here.parent / "plan-studio-321", "335": here.parent / "plan-studio-335", "336": here.parent / "plan-studio-336", "337": here.parent / "plan-studio-337", "338": here.parent / "plan-studio-338", "339": here.parent / "plan-studio-339", "340": here.parent / "plan-studio-340", "341": here.parent / "plan-studio-341", "342": here.parent / "plan-studio-342", "343": here.parent / "plan-studio-343", "344": here.parent / "plan-studio-344", "345": here.parent / "plan-studio-345", "346": here.parent / "plan-studio-346", "347": here.parent / "plan-studio-347", "348": here.parent / "plan-studio-348", "349": here.parent / "plan-studio-349", "350": here.parent / "plan-studio-350", "351": here.parent / "plan-studio-351", "352": here.parent / "plan-studio-352", "353": here.parent / "plan-studio-353", "354": here.parent / "plan-studio-354", "355": here.parent / "plan-studio-355", "356": here.parent / "plan-studio-356", "357": here.parent / "plan-studio-357", "358": here.parent / "plan-studio-358", "359": here.parent / "plan-studio-359", "360": here.parent / "plan-studio-360", "361": here.parent / "plan-studio-361", "362": here.parent / "plan-studio-362", "363": here.parent / "plan-studio-363", "364": here.parent / "plan-studio-364", "365": here.parent / "plan-studio-365", "366": here.parent / "plan-studio-366", "367": here.parent / "plan-studio-367", "368": here.parent / "plan-studio-368", "369": here.parent / "plan-studio-369", "370": here.parent / "plan-studio-370", "371": here.parent / "plan-studio-371", "372": here.parent / "plan-studio-372", "373": here.parent / "plan-studio-373", "374": here.parent / "plan-studio-374", "375": here.parent / "plan-studio-375", "376": here.parent / "plan-studio-376", "377": here.parent / "plan-studio-377", "378": here.parent / "plan-studio-378", "379": here.parent / "plan-studio-379", "380": here.parent / "plan-studio-380", "381": here.parent / "plan-studio-381", "382": here.parent / "plan-studio-382", "383": here.parent / "plan-studio-383", "384": here.parent / "plan-studio-384", "385": here.parent / "plan-studio-385", "386": here.parent / "plan-studio-386", "387": here.parent / "plan-studio-387", "388": here.parent / "plan-studio-388", "389": here.parent / "plan-studio-389", "390": here.parent / "plan-studio-390", "391": here.parent / "plan-studio-391", "392": here.parent / "plan-studio-392", "393": here.parent / "plan-studio-393", "394": here.parent / "plan-studio-394", "395": here.parent / "plan-studio-395", "396": here.parent / "plan-studio-396", "397": here.parent / "plan-studio-397", "398": here.parent / "plan-studio-398", "399": here.parent / "plan-studio-399", "400": here.parent / "plan-studio-400", "401": here.parent / "plan-studio-401", "402": here.parent / "plan-studio-402", "403": here.parent / "plan-studio-403", "404": here.parent / "plan-studio-404", "405": here.parent / "plan-studio-405", "406": here.parent / "plan-studio-406", "407": here.parent / "plan-studio-407", "408": here.parent / "plan-studio-408", "409": here.parent / "plan-studio-409", "410": here.parent / "plan-studio-410", "411": here.parent / "plan-studio-411", "412": here.parent / "plan-studio-412", "413": here.parent / "plan-studio-413", "414": here.parent / "plan-studio-414", "415": here.parent / "plan-studio-415", "416": here.parent / "plan-studio-416", "417": here.parent / "plan-studio-417", "418": here.parent / "plan-studio-418", "419": here.parent / "plan-studio-419", "420": here.parent / "plan-studio-420", "421": here.parent / "plan-studio-421", "422": here.parent / "plan-studio-422", "423": here.parent / "plan-studio-423", "424": here.parent / "plan-studio-424", "425": here.parent / "plan-studio-425", "426": here.parent / "plan-studio-426", "427": here.parent / "plan-studio-427", "428": here.parent / "plan-studio-428", "429": here.parent / "plan-studio-429", "430": here.parent / "plan-studio-430", "431": here.parent / "plan-studio-431", "432": here.parent / "plan-studio-432", "433": here.parent / "plan-studio-433", "434": here.parent / "plan-studio-434", "435": here.parent / "plan-studio-435", "436": here.parent / "plan-studio-436", "437": here}
    source = roots[meta["source"]] / name
    data = read(source)
    if hashlib.sha256(data.encode()).hexdigest() != meta["sha256"]:
        raise ValueError(f"Source differs from Plan Studio 437: {name}")
    payload[name] = data

# This app must also work from a local HTML file with no network.
font_files = {400: ('Poppins-Regular.ttf', 'cdedb1729acac414ed01744a11da7badb86adf13108e7bd3fa161b9323f7fe54'), 500: ('Poppins-Medium.ttf', 'fcff04f4bec2b3636f05ed894dc1f9a752c4cb587ee49857ec7a82abaf6ca016'), 600: ('Poppins-SemiBold.ttf', 'dae40ca7b35fe7501bda2e4140a6860b1db47330be5d3c8ab6971fd83a70e9a5')}
fonts = {}
for weight, (filename, digest) in font_files.items():
    raw = (here.parent / "plan-studio-380" / "poppins" / filename).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("Poppins source changed: " + filename)
    fonts[weight] = "data:font/ttf;base64," + base64.b64encode(raw).decode()
license_text = read(here.parent / "plan-studio-380" / "poppins" / "OFL.txt")
assert "SIL OPEN FONT LICENSE" in license_text
assert payload["phone-type.js"].count("/* FONT_DATA */{}") == 1
assert payload["phone-type.js"].count("/* FONT_LICENSE */''") == 1
payload["phone-type.js"] = payload["phone-type.js"].replace("/* FONT_DATA */{}", json.dumps(fonts)).replace("/* FONT_LICENSE */''", json.dumps(license_text))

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
target = here.parent / "prefabrik-437.html"
target.write_text(template.replace("@@PROGRAM@@", packed), encoding="utf-8", newline="\n")
print(f"{target.name}  {hashlib.sha256(target.read_bytes()).hexdigest()}")
