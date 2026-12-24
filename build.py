"""Build the app's shared entry point and a standalone, offline web game."""
import re
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
game = root / 'Game'
fonts = root / 'node_modules/@fontsource/barlow-condensed'
sets = {
    "latin": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    "vietnamese": "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
}
font_css = []
for weight in (700, 800):
    for subset, characters in sets.items():
        file = fonts / "files" / f"barlow-condensed-{subset}-{weight}-normal.woff2"
        data = b64encode(file.read_bytes()).decode()
        font_css.append("@font-face{" + f'font-family:"Barlow Condensed";font-style:normal;font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{data}) format("woff2");unicode-range:{characters}' + "}")
font_css.append("/*\n" + (fonts / "LICENSE").read_text() + "\n*/")
scripts = (src / "scripts.txt").read_text().splitlines()
code = "\n".join((src / name).read_text() for name in scripts)
for marker, path in [
    ("/* BOSS_BETWEENS */{}", "insteps/rects.json"),
    ("/* CADENCE_RECTS */{}", "cadence/rects.json"),
    ("/* ELITE_RECTS */[]", "sentinels/rects.json"),
]:
    assert code.count(marker) == 1, marker
    code = code.replace(marker, (src / path).read_text())

html = (src / "shell.html").read_text()
for marker, name in [
    ("/* DOJO */", "dojo.css"),
    ("<!-- DOJO -->", "dojo.html"),
    ("/* REALM */", "realm.css"),
    ("/* JOURNEY */", "journey.css"),
    ("/* BATTLE HUD */", "battle-ui.css"),
    ("/* HUNT */", "hunt-book.css"),
]:
    assert html.count(marker) == 1, marker
    html = html.replace(marker, (src / name).read_text())
html = html.replace("/* FONT */", "\n".join(font_css)).replace("/* GAME */", code)

def inline(match):
    path = game / match[2]
    data = b64encode(path.read_bytes()).decode("ascii")
    return match[1] + "data:image/" + path.suffix[1:] + ";base64," + data + '"'

single, count = re.subn(r'(<img [^>]*?src=")(\w+\.(?:webp|png))"', inline, html)
assert count == html.count("<img ") == 56, "Missing WebP or PNG assets"
dist = root / "dist"
dist.mkdir(exist_ok=True)
(game / "index.html").write_text(html)
(dist / "Fist-of-Abyss.html").write_text(single)
print(f"Built Game/index.html and dist/Fist-of-Abyss.html with {count} images")
