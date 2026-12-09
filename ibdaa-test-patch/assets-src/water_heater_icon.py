"""Category icon for «سخانات المياه» (c30645614) in the style of the other
Ibdaa sub-category icons: coloured gradient disc + 3D-looking object.
Rendered at 2048 px with numpy shading, delivered as 512 px transparent PNG/WebP.
Usage: python3 water_heater_icon.py OUT_DIR
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

S = 2048
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)


def layer():
    return np.zeros((S, S, 4), np.float32)


def over(dst, rgb, alpha):
    """Alpha-composite colour field rgb (S,S,3) with alpha (S,S) over dst."""
    a = np.clip(alpha, 0, 1)[..., None]
    da = dst[..., 3:4]
    out_a = a + da * (1 - a)
    with np.errstate(invalid="ignore", divide="ignore"):
        out_rgb = (rgb * a + dst[..., :3] * da * (1 - a)) / np.where(out_a == 0, 1, out_a)
    dst[..., :3] = out_rgb
    dst[..., 3:4] = out_a


def aa(d, w=2.0):
    """Signed distance (negative inside) -> antialiased coverage."""
    return np.clip(0.5 - d / w, 0, 1)


def circle_sd(cx, cy, r):
    return np.hypot(xx - cx, yy - cy) - r


def ellipse_sd(cx, cy, rx, ry):
    k = np.hypot((xx - cx) / rx, (yy - cy) / ry)
    return (k - 1) * min(rx, ry)


def rrect_sd(x0, y0, x1, y1, r):
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    hx, hy = (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    dx = np.abs(xx - cx) - hx
    dy = np.abs(yy - cy) - hy
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r


def col(c):
    return np.array(c, np.float32) / 255.0


def lerp(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return a * (1 - t) + b * t


img = layer()

# 1) gradient disc (warm = heat), like the coloured discs of sibling icons
cx, cy, R = 1024, 1110, 820
t = ((xx - (cx - R)) * 0.55 + (yy - (cy - R)) * 0.85) / (2 * R)
disc = lerp(col((255, 170, 92)), col((214, 58, 32)), t)
# soft top-left sheen
sheen = np.exp(-(((xx - 760) / 520) ** 2 + ((yy - 640) / 420) ** 2)) * 0.18
disc = np.clip(disc + sheen[..., None], 0, 1)
over(img, disc, aa(circle_sd(cx, cy, R), 3))

# 2) cast shadow of the tank on the disc
sh = Image.fromarray((aa(rrect_sd(820, 520, 1420, 1860, 300), 3) * 255).astype(np.uint8))
sh = np.asarray(sh.filter(ImageFilter.GaussianBlur(60)), np.float32) / 255
sh *= aa(circle_sd(cx, cy, R), 3)
over(img, np.zeros((S, S, 3), np.float32) + col((90, 20, 5)), sh * 0.45)

# 3) pipes (behind the tank bottom), cold = blue, hot = red, chrome nuts
def pipe(x, ytop, ybot, c_main, c_dark):
    w = 46
    n = np.clip((xx - x) / w, -1, 1)
    shade = 0.55 + 0.45 * np.sqrt(np.clip(1 - n ** 2, 0, 1)) - 0.18 * n
    rgb = lerp(col(c_dark), col(c_main), shade)
    spec = np.exp(-((n + 0.45) / 0.12) ** 2) * 0.55
    rgb = np.clip(rgb + spec[..., None], 0, 1)
    m = aa(np.maximum(np.abs(xx - x) - w, np.maximum(ytop - yy, yy - ybot)))
    over(img, rgb, m)
    # chrome nut
    nw = 70
    n2 = np.clip((xx - x) / nw, -1, 1)
    chrome = lerp(col((120, 126, 136)), col((246, 248, 252)), 0.5 + 0.5 * np.cos(n2 * 3.0 + 0.6))
    m2 = aa(rrect_sd(x - nw, ytop - 10, x + nw, ytop + 95, 14))
    over(img, chrome, m2)


pipe(900, 1760, 1960, (70, 140, 235), (18, 52, 120))
pipe(1148, 1760, 1960, (236, 70, 60), (120, 18, 14))

# 4) tank body: vertical cylinder with white enamel shading
x0, x1 = 640, 1408
tcx, tr = (x0 + x1) / 2, (x1 - x0) / 2
ytop, ybot = 330, 1720
cap = 110  # ellipse half-height for caps
n = np.clip((xx - tcx) / tr, -1, 1)
nz = np.sqrt(np.clip(1 - n ** 2, 0, 1))
L = np.array([-0.55, 0.0, 0.83])
diff = np.clip(-0.55 * n + 0.83 * nz, 0, 1)
spec = np.clip(-0.35 * n + 0.94 * nz, 0, 1) ** 40
shade = 0.30 + 0.62 * diff
body = lerp(col((150, 158, 172)), col((252, 252, 253)), shade)
body = np.clip(body + spec[..., None] * 0.35, 0, 1)
# rim light on right edge (bounce from warm disc)
rim = np.clip((n - 0.78) / 0.22, 0, 1) ** 2 * 0.22
body = np.clip(body + rim[..., None] * col((255, 140, 80)), 0, 1)
body_sd = np.maximum(np.abs(xx - tcx) - tr, np.maximum(ytop - yy, yy - ybot))
body_sd = np.minimum(body_sd, ellipse_sd(tcx, ybot, tr, cap))
over(img, body, aa(body_sd))

# bottom chrome band
band_y0, band_y1 = ybot - 70, ybot
chrome = lerp(col((105, 112, 124)), col((240, 243, 248)), 0.25 + 0.75 * diff)
chrome = np.clip(chrome + spec[..., None] * 0.6, 0, 1)
band_sd = np.maximum(np.abs(xx - tcx) - tr, np.maximum(band_y0 - yy, yy - band_y1))
band_sd = np.minimum(band_sd, ellipse_sd(tcx, band_y1, tr, cap))
band_sd = np.maximum(band_sd, -ellipse_sd(tcx, band_y0, tr, cap))
over(img, chrome, aa(band_sd))

# top dome (ellipse cap) – lighter, with chrome lip
top_t = np.clip((yy - (ytop - cap)) / (2 * cap), 0, 1)
dome = lerp(col((255, 255, 255)), col((214, 219, 228)), top_t * 0.6 + 0.4 * np.clip(n, 0, 1))
over(img, dome, aa(ellipse_sd(tcx, ytop, tr, cap)))
lip = aa(np.abs(ellipse_sd(tcx, ytop + 4, tr - 4, cap - 4)) - 10)
lip *= (yy > ytop).astype(np.float32)
over(img, lerp(col((150, 156, 168)), col((235, 238, 244)), diff), lip * 0.9)

# 5) control panel (dark glass) with thermostat dial and LED scale
px0, px1, py0, py1 = 830, 1218, 760, 1300
panel_sd = rrect_sd(px0, py0, px1, py1, 60)
pt = (yy - py0) / (py1 - py0)
panel = lerp(col((52, 60, 74)), col((22, 26, 34)), pt)
gloss = np.clip(1 - (yy - py0) / 170, 0, 1) * 0.10
panel = np.clip(panel + gloss[..., None], 0, 1)
over(img, panel, aa(panel_sd))
over(img, np.zeros((S, S, 3), np.float32) + col((200, 206, 216)),
     aa(np.abs(panel_sd) - 5) * 0.9)

# temperature arc blue→red
dcx, dcy, dr = 1024, 1010, 150
ang = np.arctan2(yy - dcy, xx - dcx)  # -pi..pi, 0 = right
# arc from 135deg (bottom-left) clockwise through top to 45deg (bottom-right)
a = (np.degrees(ang) + 360) % 360
arc_pos = ((a - 135) % 360) / 270.0
in_arc = ((a >= 135) | (a <= 45)).astype(np.float32)
ring = aa(np.abs(np.hypot(xx - dcx, yy - dcy) - (dr + 46)) - 16) * in_arc
arc_rgb = lerp(col((60, 150, 255)), col((255, 70, 50)), arc_pos)
over(img, arc_rgb, ring)

# metallic dial knob
dn = np.hypot(xx - dcx, yy - dcy) / dr
conic = 0.5 + 0.5 * np.cos(ang * 2 + 0.8)
knob = lerp(col((120, 128, 140)), col((250, 251, 253)), 0.35 + 0.5 * conic + 0.15 * (1 - dn))
over(img, knob, aa(circle_sd(dcx, dcy, dr)))
over(img, np.zeros((S, S, 3), np.float32) + col((90, 96, 108)),
     aa(np.abs(circle_sd(dcx, dcy, dr)) - 4))
# pointer towards ~65% (warm)
pa = np.radians(135 + 270 * 0.68)
ux, uy = np.cos(pa), np.sin(pa)
proj = (xx - dcx) * ux + (yy - dcy) * uy
perp = np.abs(-(xx - dcx) * uy + (yy - dcy) * ux)
ptr = aa(np.maximum(perp - 14, np.maximum(-proj + 20, proj - (dr - 28))))
over(img, np.zeros((S, S, 3), np.float32) + col((232, 60, 40)), ptr)

# power LED
over(img, np.zeros((S, S, 3), np.float32) + col((60, 230, 120)),
     aa(circle_sd(1024, 1222, 20)))
glow = np.exp(-((np.hypot(xx - 1024, yy - 1222)) / 45) ** 2) * 0.5
over(img, np.zeros((S, S, 3), np.float32) + col((120, 255, 170)), glow)

out = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), "RGBA")
os.makedirs(OUT, exist_ok=True)
big = out.resize((1024, 1024), Image.LANCZOS)
big.save(os.path.join(OUT, "water-heaters-1024.png"), optimize=True)
small = out.resize((512, 512), Image.LANCZOS)
small.save(os.path.join(OUT, "water-heaters-512.png"), optimize=True)
small.save(os.path.join(OUT, "water-heaters-512.webp"), quality=90, method=6)
print("ok")
