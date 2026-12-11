#!/usr/bin/env python3
"""List the images in assets/home/<project>/ for the homepage (index.html).

Drop images into a project's folder, then run:  python3 dev/home-images.py

  assets/home/highfive/01.webp       carousel slides, in file-name order
  assets/home/highfive/02.jpg
  assets/home/highfive/pair-1.webp   supporting images under the text: pair-1 big, pair-2 small
  assets/home/highfive/pair-2.webp

Writes assets/home/images.json, which the page reads. A project whose folder is empty (or
missing) keeps the images listed in the page itself. Sizes: slides 2400 x 1350 (16:9),
pair-1 1750 x 1094 (16:10), pair-2 842 x 1094.
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = ROOT / "assets" / "home"
PROJECTS = ["chariot-brand", "highfive", "meraki", "chariot", "semi-sweet", "pagerduty", "cooper",
            "company-perks", "looker", "chariot-infographic"]
KINDS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".mp4", ".webm"}
WANT = {"slide": (16, 9), "pair-1": (16, 10), "pair-2": (842, 1094)}


def size(path):
    """Pixel size via macOS sips; None if it can't tell (e.g. svg, mp4)."""
    try:
        out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(path)],
                             capture_output=True, text=True, check=True).stdout
        nums = [int(line.split()[-1]) for line in out.splitlines() if "pixel" in line]
        return tuple(nums) if len(nums) == 2 else None
    except Exception:
        return None


def note(path, kind):
    s = size(path)
    if not s:
        return ""
    w, h = s
    tw, th = WANT[kind]
    off = abs((w / h) / (tw / th) - 1)
    shape = "" if off < 0.06 else f"  (shape is off from {tw}:{th}, so it will be cropped or sit on a panel)"
    return f"  {w}x{h}{shape}"


def main():
    HOME.mkdir(parents=True, exist_ok=True)
    data = {}
    for pid in PROJECTS:
        folder = HOME / pid
        folder.mkdir(exist_ok=True)
        files = sorted(f for f in folder.iterdir() if f.suffix.lower() in KINDS and not f.name.startswith("."))
        rel = lambda f: f.relative_to(ROOT).as_posix()
        pairs = [f for f in files if f.name.lower().startswith("pair")]
        slides = [f for f in files if f not in pairs]
        # pair-1 is the big image, pair-2 the small one; a missing one keeps the page's image
        big = next((f for f in pairs if f.stem.lower() == "pair-1"), None)
        small = next((f for f in pairs if f.stem.lower() == "pair-2"), None)
        odd = [f for f in pairs if f not in (big, small)]
        entry = {}
        if slides:
            entry["slides"] = [rel(f) for f in slides]
        if big or small:
            entry["pair"] = [rel(big) if big else None, rel(small) if small else None]
        if entry:
            data[pid] = entry
        found = sum(1 for f in (big, small) if f)
        print(f"{pid}: {len(slides)} slide(s), {found} supporting" + ("" if entry else "  (empty: keeps the page's images)"))
        for f in slides:
            print(f"   {f.name}{note(f, 'slide')}")
        for f, kind in ((big, "pair-1"), (small, "pair-2")):
            if f:
                print(f"   {f.name} (big)" if kind == "pair-1" else f"   {f.name} (small)", end="")
                print(note(f, kind))
            elif entry.get("pair"):
                print(f"   {kind}: none, keeps the page's {'big' if kind == 'pair-1' else 'small'} image")
        if odd:
            print(f"   ignored: {', '.join(f.name for f in odd)} (name supporting images pair-1 and pair-2)")
    out = HOME / "images.json"
    out.write_text(json.dumps(data, indent=2) + "\n")
    print(f"\nWrote {out.relative_to(ROOT)}. Refresh the page to see the changes.")


if __name__ == "__main__":
    main()
