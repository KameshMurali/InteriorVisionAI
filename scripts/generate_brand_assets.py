#!/usr/bin/env python3

from __future__ import annotations

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
BRANDING_DIR = ASSETS_DIR / "branding"

SOURCE_LOGO_PATH = BRANDING_DIR / "ShootWithKamzyLogo.png"
ICON_PATH = ASSETS_DIR / "icon.png"
ADAPTIVE_ICON_PATH = ASSETS_DIR / "adaptive-icon.png"
SPLASH_ICON_PATH = ASSETS_DIR / "splash-icon.png"
FAVICON_PATH = ASSETS_DIR / "favicon.png"
SOURCE_COPY_PATH = BRANDING_DIR / "shootwithkamzy-logo-source.png"
WIDE_LOGO_PATH = BRANDING_DIR / "shootwithkamzy-logo-preview.png"

BACKGROUND = (24, 24, 24, 255)


def ensure_directories() -> None:
    BRANDING_DIR.mkdir(parents=True, exist_ok=True)


def load_source_logo() -> Image.Image:
    if not SOURCE_LOGO_PATH.exists():
        raise FileNotFoundError(f"Source logo not found at {SOURCE_LOGO_PATH}")

    return Image.open(SOURCE_LOGO_PATH).convert("RGBA")


def create_square_logo(size: int = 1024) -> Image.Image:
    logo = load_source_logo()
    return logo.resize((size, size), Image.Resampling.LANCZOS)


def create_adaptive_icon(size: int = 1024) -> Image.Image:
    logo = load_source_logo()
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))

    # Keep the full composition slightly inset so Android masking does not trim the text.
    fitted = logo.resize((900, 900), Image.Resampling.LANCZOS)
    canvas.paste(fitted, ((size - 900) // 2, (size - 900) // 2), fitted)
    return canvas


def create_splash_art(size: int = 1024) -> Image.Image:
    logo = load_source_logo()
    canvas = Image.new("RGBA", (size, size), BACKGROUND)

    # A modest inset gives the splash image a little more breathing room.
    fitted = logo.resize((860, 860), Image.Resampling.LANCZOS)
    canvas.paste(fitted, ((size - 860) // 2, (size - 860) // 2), fitted)
    return canvas


def save_outputs() -> None:
    ensure_directories()

    source_logo = load_source_logo()
    icon = create_square_logo()
    adaptive_icon = create_adaptive_icon()
    splash_art = create_splash_art()

    source_logo.save(SOURCE_COPY_PATH)
    source_logo.save(WIDE_LOGO_PATH)
    icon.save(ICON_PATH)
    adaptive_icon.save(ADAPTIVE_ICON_PATH)
    splash_art.save(SPLASH_ICON_PATH)
    icon.resize((48, 48), Image.Resampling.LANCZOS).save(FAVICON_PATH)

    print(f"Saved {ICON_PATH}")
    print(f"Saved {ADAPTIVE_ICON_PATH}")
    print(f"Saved {SPLASH_ICON_PATH}")
    print(f"Saved {FAVICON_PATH}")
    print(f"Saved {SOURCE_COPY_PATH}")
    print(f"Saved {WIDE_LOGO_PATH}")


if __name__ == "__main__":
    save_outputs()
