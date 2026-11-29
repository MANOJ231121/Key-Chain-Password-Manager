"""Create square Windows icons from the official Key-Chain logo.

Requires Pillow on the build machine. The resulting files are committed so
end users and normal builds do not need Python.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "frontend" / "src" / "assets" / "logo.png"
OUTPUT_DIR = ROOT / "build"
SIZE = 512
PADDING = 56
BACKGROUND = (0, 43, 56, 255)  # #002B38

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

logo = Image.open(SOURCE).convert("RGBA")
box = SIZE - PADDING * 2
scale = min(box / logo.width, box / logo.height)
resized = logo.resize((int(logo.width * scale), int(logo.height * scale)), Image.LANCZOS)

canvas = Image.new("RGBA", (SIZE, SIZE), BACKGROUND)
canvas.alpha_composite(resized, ((SIZE - resized.width) // 2, (SIZE - resized.height) // 2))

canvas.save(OUTPUT_DIR / "icon.png")
canvas.save(
    OUTPUT_DIR / "icon.ico",
    format="ICO",
    sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
)
print(f"Created {OUTPUT_DIR / 'icon.png'} and {OUTPUT_DIR / 'icon.ico'}")
