from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "chrome-web-store" / "assets"
IMAGES = ROOT / "images"

PAPER = "#faf5eb"
INK = "#211b16"
MUTED = "#655d55"
STAMP = "#d93616"
PANEL = "#11151d"
PANEL_TEXT = "#f2f4f8"
PANEL_MUTED = "#aab2c0"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    filename = "Arial Bold.ttf" if bold else "Arial.ttf"
    candidates = [
        Path("/System/Library/Fonts/Supplemental") / filename,
        Path("/Library/Fonts") / filename,
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", size)


def paste_contain(
    canvas: Image.Image,
    image: Image.Image,
    box: tuple[int, int, int, int],
    background: str,
) -> None:
    x, y, width, height = box
    scale = min(width / image.width, height / image.height)
    size = (round(image.width * scale), round(image.height * scale))
    resized = image.resize(size, Image.Resampling.LANCZOS)
    frame = Image.new("RGB", (width, height), background)
    frame.paste(resized, ((width - size[0]) // 2, (height - size[1]) // 2))
    canvas.paste(frame, (x, y))


def round_icon(size: int) -> Image.Image:
    source = Image.open(IMAGES / "hidetheai_1.png").convert("RGBA")
    bounds = source.getchannel("A").getbbox()
    if not bounds:
        raise RuntimeError("Icon source has no visible artwork")

    artwork = source.crop(bounds)
    mask = Image.new("L", artwork.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, artwork.width - 1, artwork.height - 1), fill=255)
    artwork.putalpha(mask)
    return artwork.resize((size, size), Image.Resampling.LANCZOS)


def draw_wordmark(
    draw: ImageDraw.ImageDraw,
    position: tuple[int, int],
    size: int,
    light: bool = False,
) -> None:
    x, y = position
    face = font(size, bold=True)
    foreground = PANEL_TEXT if light else INK
    inverse = PANEL if light else PAPER
    draw.text((x, y), "HideThe", fill=foreground, font=face)
    width = round(draw.textlength("HideThe", font=face))
    ai_width = round(draw.textlength("AI", font=face))
    draw.rectangle((x + width + 5, y - 2, x + width + ai_width + 15, y + size + 7), fill=foreground)
    draw.text((x + width + 10, y), "AI", fill=inverse, font=face)


def draw_features(
    draw: ImageDraw.ImageDraw,
    x: int,
    y: int,
    items: list[str],
) -> None:
    face = font(19, bold=True)
    for item in items:
        draw.rectangle((x, y + 7, x + 12, y + 19), fill=STAMP)
        draw.text((x + 25, y), item, fill=INK, font=face)
        y += 42


def screenshot(
    source_name: str,
    output_name: str,
    heading: str,
    description: str,
    features: list[str],
) -> None:
    canvas = Image.new("RGB", (1280, 800), PAPER)
    draw = ImageDraw.Draw(canvas)
    draw_wordmark(draw, (64, 72), 24)

    heading_face = font(58, bold=True)
    body_face = font(22)
    heading_lines = heading.split("\n")
    y = 145
    for line in heading_lines:
        draw.text((64, y), line, fill=INK, font=heading_face)
        y += 64

    y += 20
    for line in description.split("\n"):
        draw.text((64, y), line, fill=MUTED, font=body_face)
        y += 32

    draw_features(draw, 64, y + 38, features)

    source = Image.open(IMAGES / source_name).convert("RGB")
    paste_contain(canvas, source, (706, 48, 510, 704), PANEL)
    canvas.save(ASSETS / output_name, optimize=True)


def promo_tile() -> None:
    canvas = Image.new("RGB", (440, 280), PAPER)
    draw = ImageDraw.Draw(canvas)

    icon = round_icon(100)
    canvas.paste(icon, (28, 82), icon)

    draw_wordmark(draw, (150, 50), 23)
    heading = font(34, bold=True)
    body = font(16)
    draw.text((150, 101), "Search without", fill=INK, font=heading)
    draw.text((150, 138), "the AI.", fill=INK, font=heading)
    draw.text((150, 194), "Cleaner Google results.", fill=INK, font=body)
    canvas.save(ASSETS / "promo-440x280.png", optimize=True)


def marquee() -> None:
    canvas = Image.new("RGB", (1400, 560), PANEL)
    draw = ImageDraw.Draw(canvas)

    icon = round_icon(300)
    canvas.paste(icon, (130, 130), icon)

    draw_wordmark(draw, (500, 105), 36, light=True)
    heading = font(70, bold=True)
    body = font(27)
    draw.text((500, 183), "Search without", fill=PANEL_TEXT, font=heading)
    draw.text((500, 258), "the AI.", fill=PANEL_TEXT, font=heading)
    draw.text(
        (500, 376),
        "Cleaner Google results. Fewer AI sites. No tracking.",
        fill=PANEL_TEXT,
        font=body,
    )
    canvas.save(ASSETS / "promo-1400x560.png", optimize=True)


def social_card() -> None:
    canvas = Image.new("RGB", (1200, 630), PAPER)
    draw = ImageDraw.Draw(canvas)

    source = Image.open(IMAGES / "hidetheai_1.png").convert("RGBA")
    bounds = source.getchannel("A").getbbox()
    if not bounds:
        raise RuntimeError("Social image source has no visible artwork")
    icon = source.crop(bounds).resize((330, 330), Image.Resampling.LANCZOS)
    canvas.paste(icon, (72, 150), icon)

    draw_wordmark(draw, (470, 156), 36)
    heading = font(62, bold=True)
    body = font(32)
    draw.text((470, 240), "Hide AI Overviews.", fill=INK, font=heading)
    draw.text((470, 315), "Block AI-related sites.", fill=INK, font=heading)
    draw.text(
        (470, 435),
        "Cleaner Google results. No tracking.",
        fill=INK,
        font=body,
    )
    canvas.save(IMAGES / "og.png", optimize=True)


def main() -> None:
    Image.open(IMAGES / "icon-128.png").save(ASSETS / "icon-128.png", optimize=True)
    social_card()
    promo_tile()
    marquee()
    screenshot(
        "HideTheAI screenshot 1.png",
        "screenshot-search-modes.png",
        "Choose how\nGoogle loads.",
        "Reduce AI Overviews with -ai, use\nClassic Web, or leave searches unchanged.",
        ["Three search modes", "Toolbar controls", "No account or tracking"],
    )
    screenshot(
        "HideTheAI screenshot 2.png",
        "screenshot-result-filters.png",
        "Block the AI sites\nyou choose.",
        "Hide AI tools, content farms, and\nmore than 1,100 AI-related domains.",
        ["Seven filter categories", "Custom blocked domains", "Local processing"],
    )


if __name__ == "__main__":
    main()
