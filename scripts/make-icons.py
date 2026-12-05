"""Generate every BlockNet icon and installer bitmap from one master image.

Replace assets/app-icon.png with your own 1024x1024 PNG, then run:
    pnpm icons          (python scripts/make-icons.py)

Outputs
    build/icon.png            512x512  (Linux / previews / README)
    build/icon.ico            16-256   (Windows exe + installer)
    build/icon-48.png         48x48    (small previews)
    build/installerHeader.bmp 150x57   (NSIS header on every page)
    build/installerSidebar.bmp 164x314 (NSIS welcome/finish page)
    build/uninstallerSidebar.bmp       (uninstaller welcome/finish)
    public/favicon.png        64x64    (web preview tab)
    android/app/src/main/res/mipmap-*/ic_launcher.png + _round + _foreground
"""
from __future__ import annotations

import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont, ImageOps
except ImportError:  # the system Python may not have Pillow; fall back to the bundled runtime
    bundled = Path("C:/Users/Qiu/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/python.exe")
    if bundled.exists() and Path(sys.executable).resolve() != bundled.resolve():
        import subprocess

        sys.exit(subprocess.call([str(bundled), str(Path(__file__).resolve()), *sys.argv[1:]]))
    raise SystemExit("Pillow is required: python -m pip install pillow")

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
BUILD = ROOT / "build"
SOURCE = ASSETS / "app-icon.png"
MASTER = 1024
SS = 2048  # supersampled canvas for the built-in default icon

FONT_DIR = Path("C:/Windows/Fonts")
FONT_LATIN_BOLD = FONT_DIR / "seguiqb.ttf"  # Segoe UI Semibold; fallbacks below
FONT_LATIN = FONT_DIR / "segoeui.ttf"
FONT_CJK_BOLD = FONT_DIR / "msyhbd.ttc"
FONT_CJK = FONT_DIR / "msyh.ttc"


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    for candidate in (path, FONT_LATIN_BOLD, FONT_LATIN, FONT_CJK):
        try:
            return ImageFont.truetype(str(candidate), size)
        except OSError:
            continue
    return ImageFont.load_default()


def draw_default_icon() -> Image.Image:
    """Fallback art: the blockrooms maze and a doorway with light behind it."""
    s = SS
    image = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    radius = int(s * 0.225)
    bg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=(13, 13, 9, 255))
    image.alpha_composite(bg)
    draw = ImageDraw.Draw(image)

    # Faint wallpaper grid so the flat background still reads as a room.
    step = int(s * 0.11)
    for x in range(0, s, step):
        draw.line([(x, 0), (x, s)], fill=(20, 20, 14, 255), width=max(2, s // 700))
    for y in range(0, s, step):
        draw.line([(0, y), (s, y)], fill=(20, 20, 14, 255), width=max(2, s // 700))

    pad = int(s * 0.165)
    inner = s - pad * 2
    cell = inner // 5
    gap = int(s * 0.022)
    tile_radius = int(s * 0.018)
    missing = {(0, 0), (4, 0), (2, 2), (0, 4), (4, 4), (1, 3)}
    for row in range(5):
        for col in range(5):
            x0 = pad + col * cell
            y0 = pad + row * cell
            box = [x0, y0, x0 + cell - gap, y0 + cell - gap]
            if (row, col) in missing:
                draw.rounded_rectangle(box, radius=tile_radius, fill=(26, 26, 19, 255))
            else:
                shade = (232, 210, 74, 255) if (row + col) % 3 else (206, 185, 58, 255)
                draw.rounded_rectangle(box, radius=tile_radius, fill=shade)

    # Doorway in the bottom-middle cell: the only way out is through.
    door_w = int(cell * 0.52)
    door_h = int(cell * 0.60)
    door_x = pad + 2 * cell + (cell - door_w) // 2
    door_y = pad + 4 * cell + (cell - gap) - door_h
    # Warm light pooled behind the opening, then the dark door on top of it.
    glow_w, glow_h = int(cell * 1.9), int(cell * 1.7)
    mask = ImageOps.invert(Image.radial_gradient("L").resize((glow_w, glow_h), Image.LANCZOS))
    mask = mask.point(lambda v: int((v / 255) ** 2 * 120))
    glow = Image.new("RGBA", (glow_w, glow_h), (242, 206, 96, 255))
    glow.putalpha(mask)
    image.alpha_composite(glow, (door_x + door_w // 2 - glow_w // 2, door_y + door_h // 2 - glow_h // 2))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(
        [door_x, door_y, door_x + door_w, pad + 4 * cell + cell - gap],
        radius=int(tile_radius * 1.4),
        fill=(6, 6, 4, 255),
    )
    # Lit threshold: a thin warm line at the bottom of the doorway.
    draw.rectangle(
        [door_x + 4, pad + 4 * cell + cell - gap - 9, door_x + door_w - 4, pad + 4 * cell + cell - gap - 3],
        fill=(248, 214, 110, 235),
    )

    # Thin rim keeps the icon from melting into dark taskbars.
    draw.rounded_rectangle(
        [int(s * 0.012), int(s * 0.012), s - int(s * 0.012), s - int(s * 0.012)],
        radius=radius - int(s * 0.012),
        outline=(62, 57, 36, 255),
        width=max(3, s // 340),
    )
    return image.resize((MASTER, MASTER), Image.LANCZOS)


def load_master() -> Image.Image:
    if SOURCE.exists():
        icon = Image.open(SOURCE).convert("RGBA")
        if icon.width != icon.height:
            side = min(icon.width, icon.height)
            left = (icon.width - side) // 2
            top = (icon.height - side) // 2
            icon = icon.crop([left, top, left + side, top + side])
            print("warning: app-icon.png is not square, center-cropped to %dx%d" % (side, side))
        return icon.resize((MASTER, MASTER), Image.LANCZOS)
    print("assets/app-icon.png not found - generating the built-in default icon")
    ASSETS.mkdir(parents=True, exist_ok=True)
    icon = draw_default_icon()
    icon.save(SOURCE)
    print("wrote assets/app-icon.png (replace this file with your own art)")
    return icon


def circular(icon: Image.Image) -> Image.Image:
    mask = Image.new("L", icon.size, 0)
    ImageDraw.Draw(mask).ellipse([0, 0, icon.width - 1, icon.height - 1], fill=255)
    out = icon.copy()
    out.putalpha(mask)
    return out


def write_windows(icon: Image.Image) -> None:
    BUILD.mkdir(parents=True, exist_ok=True)
    icon.resize((512, 512), Image.LANCZOS).save(BUILD / "icon.png")
    icon.resize((48, 48), Image.LANCZOS).save(BUILD / "icon-48.png")
    # Pillow builds every size from the 1024px master, so 16px stays legible.
    icon.save(
        BUILD / "icon.ico",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print("wrote build/icon.png, build/icon.ico, build/icon-48.png")


# --- NSIS bitmaps -----------------------------------------------------------
# MUI header: 150x57, drawn on a white page background and shown top-right.
# MUI welcome/finish sidebar: 164x314, drawn full-bleed on the left.
def write_installer_bitmaps(icon: Image.Image) -> None:
    header = Image.new("RGB", (150, 57), (255, 255, 255))
    small = icon.resize((38, 38), Image.LANCZOS)
    header.paste(small, (4, 10), small)
    draw = ImageDraw.Draw(header)
    draw.text((47, 7), "BlockNet", font=font(FONT_LATIN_BOLD, 16), fill=(32, 33, 36))
    draw.text((47, 29), "受控网络 · 虚构浏览器", font=font(FONT_CJK, 8), fill=(95, 99, 104))
    header.save(BUILD / "installerHeader.bmp", format="BMP")

    def sidebar(subtitle: str, title: str) -> Image.Image:
        canvas = Image.new("RGB", (164, 314), (16, 16, 11))
        draw = ImageDraw.Draw(canvas)
        draw.rectangle([0, 0, 163, 3], fill=(232, 210, 74))
        art = icon.resize((92, 92), Image.LANCZOS)
        canvas.paste(art, (36, 38), art)
        # CJK bold covers Latin too, so titles like "卸载 BlockNet" never fall
        # back to tofu boxes the way Segoe UI Semibold would for the Han glyphs.
        draw.text((82, 152), title, font=font(FONT_CJK_BOLD, 20), fill=(240, 238, 228), anchor="mm")
        draw.text((82, 178), subtitle, font=font(FONT_CJK, 9), fill=(190, 186, 166), anchor="mm")
        draw.text((82, 286), "BLOCKNET 1.0", font=font(FONT_LATIN, 8), fill=(110, 106, 92), anchor="mm")
        return canvas

    sidebar("受控网络 · 虚构浏览器", "BlockNet").save(BUILD / "installerSidebar.bmp", format="BMP")
    sidebar("删除前会询问是否保留收藏与存档", "卸载 BlockNet").save(BUILD / "uninstallerSidebar.bmp", format="BMP")
    print("wrote build/installerHeader.bmp, build/installerSidebar.bmp, build/uninstallerSidebar.bmp")


def write_web(icon: Image.Image) -> None:
    public = ROOT / "public"
    public.mkdir(exist_ok=True)
    icon.resize((64, 64), Image.LANCZOS).save(public / "favicon.png")
    print("wrote public/favicon.png")


# --- Android launcher icons -------------------------------------------------
LEGACY_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
# Adaptive foreground canvas is 108dp; the safe zone is the middle 72dp.
FOREGROUND_SIZES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}


def write_android(icon: Image.Image) -> None:
    res = ROOT / "android" / "app" / "src" / "main" / "res"
    if not res.is_dir():
        print("android/ not found - skipping launcher icons (run pnpm exec cap add android)")
        return
    round_icon = circular(icon)
    for folder, size in LEGACY_SIZES.items():
        target = res / folder
        target.mkdir(parents=True, exist_ok=True)
        icon.resize((size, size), Image.LANCZOS).save(target / "ic_launcher.png")
        round_icon.resize((size, size), Image.LANCZOS).save(target / "ic_launcher_round.png")
    for folder, canvas_size in FOREGROUND_SIZES.items():
        canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        # Trim the source's transparent margin first, then fill 66% of the
        # canvas. That keeps the mark inside the 72dp safe zone while stopping
        # artwork with built-in padding from shrinking to a small island.
        art = icon.crop(icon.getbbox()) if icon.getbbox() else icon
        target = int(canvas_size * 0.66)
        ratio = min(target / art.width, target / art.height)
        art = art.resize((max(1, round(art.width * ratio)), max(1, round(art.height * ratio))), Image.LANCZOS)
        offset = ((canvas_size - art.width) // 2, (canvas_size - art.height) // 2)
        canvas.alpha_composite(art, offset)
        canvas.save(res / folder / "ic_launcher_foreground.png")

    # Adaptive icon background: derive it from the artwork so a replacement
    # icon still looks intentional instead of sitting on a random colour.
    top_pixel = icon.getpixel((MASTER // 2, int(MASTER * 0.06)))
    if top_pixel[3] < 128:
        top_pixel = (255, 255, 255, 255)
    hex_color = "#%02X%02X%02X" % top_pixel[:3]
    (res / "values").mkdir(parents=True, exist_ok=True)
    (res / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        '    <color name="ic_launcher_background">' + hex_color + "</color>\n"
        "</resources>\n",
        encoding="utf-8",
    )
    print("wrote android mipmap-* icons (background " + hex_color + ")")


def main() -> None:
    icon = load_master()
    write_windows(icon)
    write_installer_bitmaps(icon)
    write_web(icon)
    write_android(icon)


if __name__ == "__main__":
    sys.exit(main())
