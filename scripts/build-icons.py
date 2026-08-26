from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "images" / "hidetheai_1.png"
SIZES = (16, 32, 48, 128)


def main() -> None:
    source = Image.open(SOURCE).convert("RGBA")
    bounds = source.getchannel("A").getbbox()

    if not bounds:
        raise RuntimeError(f"{SOURCE} has no visible artwork")

    artwork = source.crop(bounds)

    for size in SIZES:
        artwork_size = max(1, round(size * 0.875))
        resized = artwork.resize((artwork_size, artwork_size), Image.Resampling.LANCZOS)
        icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        offset = (size - artwork_size) // 2
        icon.alpha_composite(resized, (offset, offset))
        icon.save(ROOT / "images" / f"icon-{size}.png", optimize=True)


if __name__ == "__main__":
    main()
