"""python grid.py out.jpg t1 t2 ...  -> 2-wide grid of out/snaps/t*.jpg (review helper)"""
import sys
from pathlib import Path
from PIL import Image
snaps = Path(__file__).parent / "out" / "snaps"
ims = [Image.open(snaps / f"t{float(t):.2f}.jpg") for t in sys.argv[2:]]
w, h = ims[0].size
g = Image.new("RGB", (w * 2, h * ((len(ims) + 1) // 2)))
for i, im in enumerate(ims):
    g.paste(im, ((i % 2) * w, (i // 2) * h))
g.save(Path(__file__).parent / "out" / sys.argv[1], quality=88)
