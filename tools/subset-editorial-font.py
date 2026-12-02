"""Regenerate the bundled Chinese editorial typeface with fonttools 4.69.1."""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "src/assets/fonts"


def main():
    # The editorial font renders quotes, drop caps and credits from the bundled locales.
    text = "".join((ROOT / "src/data" / f"{locale}.ts").read_text() for locale in ("en", "zh"))
    text += (ROOT / "src/editorial-body.tsx").read_text() + "".join(map(chr, range(32, 127)))
    with TTFont(FONTS / "MaShanZheng-Regular.ttf", recalcTimestamp=False) as font:
        available = set(font.getBestCmap())
        options = subset.Options()
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        keep = subset.Subsetter(options=options)
        keep.populate(text=text)
        keep.subset(font)
        if available.intersection(map(ord, text)) != set(font.getBestCmap()):
            raise ValueError("Subset does not cover every available character used by the articles")
        font.save(FONTS / "MaShanZheng-Editorial.ttf")


if __name__ == "__main__":
    main()
