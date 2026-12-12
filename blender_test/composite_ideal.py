import os
from PIL import Image, ImageDraw, ImageFont

BASE = r"C:\Users\User\jet spiral type video\blender_test"
IN_DIR = os.path.join(BASE, "frames_ideal")
OUT_DIR = os.path.join(BASE, "frames_ideal_hud")
os.makedirs(OUT_DIR, exist_ok=True)

FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
if not os.path.exists(FONT_BOLD):
    FONT_BOLD = r"C:\Windows\Fonts\arialbd.ttf"

f_cap = ImageFont.truetype(FONT_BOLD, 88)
f_card_big = ImageFont.truetype(FONT_BOLD, 68)
f_card_sub = ImageFont.truetype(FONT_BOLD, 24)
f_pin = ImageFont.truetype(FONT_BOLD, 28)

YELLOW = (255, 210, 63, 255)
WHITE = (248, 250, 252, 255)
BLACK = (10, 12, 18, 220)

# Word-by-word caption beats across 105 frames (3.5s @ 30fps)
BEATS = [
    (1, 36, [("Why", 1, 12), ("camera", 13, 24), ("lenses", 25, 36)]),
    (37, 72, [("have", 37, 46), ("six", 47, 58), ("blades", 59, 72)]),
    (73, 105, [("that", 73, 82), ("snap", 83, 93), ("shut.", 94, 105)]),
]


def draw_captions(draw, frame_idx):
    words = None
    for s, e, wlist in BEATS:
        if s <= frame_idx <= e:
            words = wlist
            break
    if not words:
        return

    # Measure total line width
    gap = 24
    widths = [draw.textbbox((0, 0), w, font=f_cap)[2] for w, _, _ in words]
    total_w = sum(widths) + gap * (len(words) - 1)
    x = (1080 - total_w) // 2
    y = 1460

    for (w, ws, we), ww in zip(words, widths):
        col = YELLOW if ws <= frame_idx <= we else WHITE
        # Crisp drop shadow + stroke
        draw.text((x, y), w, font=f_cap, fill=col, stroke_width=8, stroke_fill=BLACK)
        x += ww + gap


def fstop_for_frame(f):
    # Maps closed (f/16) -> open (f/1.4) -> closed (f/16)
    if f <= 10:
        t = 0.0
    elif f <= 35:
        t = (f - 10) / 25.0
    elif f <= 70:
        t = 1.0
    elif f <= 94:
        t = 1.0 - (f - 70) / 24.0
    else:
        t = 0.0
    val = 16.0 * (1.0 - t) + 1.4 * t
    return f"f/{val:.1f}"


def draw_hud(img, f):
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    # Subtle top & bottom gradient scrims for readability
    for y in range(0, 380):
        alpha = int(120 * (1.0 - y / 380.0))
        d.line([(0, y), (1080, y)], fill=(6, 10, 18, alpha))
    for y in range(1320, 1740):
        dist = abs(y - 1510) / 220.0
        alpha = int(max(0, 130 * (1.0 - dist)))
        d.line([(0, y), (1080, y)], fill=(6, 10, 18, alpha))

    # Top live aperture counter card
    card_box = [310, 150, 770, 295]
    d.rounded_rectangle(card_box, radius=24, fill=(14, 18, 28, 185), outline=(255, 255, 255, 55), width=2)
    f_str = fstop_for_frame(f)
    bbox = d.textbbox((0, 0), f_str, font=f_card_big)
    tw = bbox[2] - bbox[0]
    d.text(((1080 - tw) // 2, 168), f_str, font=f_card_big, fill=YELLOW)
    sub = "APERTURE OPENING"
    sb = d.textbbox((0, 0), sub, font=f_card_sub)
    d.text(((1080 - (sb[2] - sb[0])) // 2, 248), sub, font=f_card_sub, fill=(210, 220, 235, 230))

    # Callout pin during macro shot (frames 40..70)
    if 40 <= f <= 70:
        px, py = 460, 860
        lx, ly = 160, 680
        d.line([(px, py), (lx + 150, ly + 22)], fill=(255, 255, 255, 220), width=3)
        d.ellipse([px - 7, py - 7, px + 7, py + 7], fill=YELLOW, outline=WHITE, width=2)
        d.rounded_rectangle([lx - 20, ly - 12, lx + 300, ly + 42], radius=12, fill=(14, 18, 28, 200), outline=(255, 210, 63, 180), width=2)
        d.text((lx, ly), "6 TITANIUM BLADES", font=f_pin, fill=WHITE)

    draw_captions(d, f)
    return Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")


def main():
    for f in range(1, 106):
        in_path = os.path.join(IN_DIR, f"frame_{f:04d}.png")
        out_path = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        if not os.path.exists(in_path):
            raise FileNotFoundError(in_path)
        img = Image.open(in_path)
        out_img = draw_hud(img, f)
        out_img.save(out_path)
    print("Composited 105 HUD frames ->", OUT_DIR)


if __name__ == "__main__":
    main()
