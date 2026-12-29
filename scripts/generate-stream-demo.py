#!/usr/bin/env python3
"""Generate original demo artwork and short sample videos for /film."""

from __future__ import annotations

import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "stream" / "art"
VIDEO = ROOT / "public" / "stream" / "video"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

TITLES = [
    {
        "slug": "norrskensjagarna",
        "title": "Norrskensjägarna",
        "genre": "Äventyr",
        "palette": ("#07140f", "#123528", "#c8f542", "#7ad7ff", "#f4f1ea"),
        "motif": "aurora",
    },
    {
        "slug": "stalstaden",
        "title": "Stålstaden",
        "genre": "Action",
        "palette": ("#120c0a", "#3a1d12", "#ff7a3c", "#c8f542", "#f0e6d8"),
        "motif": "city",
    },
    {
        "slug": "midnattsbageriet",
        "title": "Midnattsbageriet",
        "genre": "Komedi",
        "palette": ("#1a1020", "#3b2048", "#f2c14e", "#c8f542", "#ffe9c7"),
        "motif": "bakery",
    },
    {
        "slug": "sista-fyren",
        "title": "Den sista fyren",
        "genre": "Drama",
        "palette": ("#071018", "#123044", "#9ad0ea", "#c8f542", "#e8eef2"),
        "motif": "lighthouse",
    },
    {
        "slug": "pixeljakten",
        "title": "Pixeljakten",
        "genre": "Science fiction",
        "palette": ("#070814", "#1a1450", "#7a5cff", "#c8f542", "#d9d6ff"),
        "motif": "grid",
    },
    {
        "slug": "skuggor-kajen",
        "title": "Skuggor över kajen",
        "genre": "Thriller",
        "palette": ("#08090c", "#1a2230", "#4d6a88", "#c8f542", "#d5dde6"),
        "motif": "harbor",
    },
    {
        "slug": "osterlen-sommar",
        "title": "Sommar på Österlen",
        "genre": "Romantik",
        "palette": ("#1a1208", "#c46a2d", "#f2c14e", "#c8f542", "#fff1d6"),
        "motif": "fields",
    },
    {
        "slug": "maskinverkstan",
        "title": "Lilla maskinverkstan",
        "genre": "Familj",
        "palette": ("#10160c", "#2d4a1e", "#8fd14f", "#c8f542", "#f3f7e8"),
        "motif": "gears",
    },
    {
        "slug": "nattpasset",
        "title": "Nattpasset",
        "genre": "Kriminal",
        "palette": ("#090b12", "#1b2438", "#6f8cff", "#c8f542", "#e4e9f5"),
        "motif": "night",
    },
    {
        "slug": "kodnamn-bjork",
        "title": "Kodnamn Björk",
        "genre": "Thriller",
        "palette": ("#0c120c", "#243524", "#9bbf6a", "#c8f542", "#eef5e4"),
        "motif": "forest",
    },
    {
        "slug": "kafe-kosmos",
        "title": "Kafé Kosmos",
        "genre": "Science fiction",
        "palette": ("#140816", "#3a1848", "#ff6ad5", "#c8f542", "#ffe3f6"),
        "motif": "cafe",
    },
    {
        "slug": "hemliga-kartan",
        "title": "Hemliga kartan",
        "genre": "Äventyr",
        "palette": ("#141008", "#3d2e14", "#e0b15a", "#c8f542", "#f8edd4"),
        "motif": "map",
    },
]


def motif_svg(kind: str, accent: str, glow: str, ink: str) -> str:
    if kind == "aurora":
        return f"""
        <path d="M0 220 C 180 80, 320 300, 520 140 S 860 260, 1200 90 L 1200 0 L 0 0 Z" fill="{glow}" opacity="0.28"/>
        <path d="M0 280 C 220 160, 400 340, 640 180 S 980 300, 1200 160" fill="none" stroke="{accent}" stroke-width="18" opacity="0.7"/>
        <circle cx="980" cy="120" r="46" fill="{ink}" opacity="0.85"/>
        <path d="M0 520 L 180 340 L 310 470 L 470 300 L 690 520 Z" fill="#04110c"/>
        <path d="M520 520 L 760 310 L 980 520 Z" fill="#082018"/>
        """
    if kind == "city":
        return f"""
        <rect x="80" y="210" width="90" height="310" fill="#1b120e"/>
        <rect x="190" y="140" width="120" height="380" fill="#24160f"/>
        <rect x="330" y="250" width="80" height="270" fill="#1b120e"/>
        <rect x="430" y="90" width="150" height="430" fill="#2a1a12"/>
        <rect x="610" y="180" width="110" height="340" fill="#1b120e"/>
        <rect x="750" y="120" width="140" height="400" fill="#24160f"/>
        <rect x="920" y="230" width="100" height="290" fill="#1b120e"/>
        <g fill="{accent}" opacity="0.8">
          <rect x="210" y="170" width="16" height="16"/><rect x="246" y="170" width="16" height="16"/>
          <rect x="460" y="130" width="18" height="18"/><rect x="500" y="130" width="18" height="18"/>
          <rect x="790" y="160" width="16" height="16"/><rect x="826" y="160" width="16" height="16"/>
        </g>
        <circle cx="980" cy="90" r="54" fill="{glow}" opacity="0.35"/>
        """
    if kind == "bakery":
        return f"""
        <rect x="250" y="210" width="700" height="310" rx="24" fill="#2a1833"/>
        <rect x="300" y="260" width="180" height="140" rx="12" fill="{glow}" opacity="0.35"/>
        <rect x="520" y="260" width="180" height="140" rx="12" fill="{accent}" opacity="0.25"/>
        <circle cx="860" cy="330" r="70" fill="{glow}"/>
        <path d="M250 210 L 600 90 L 950 210 Z" fill="#4a2758"/>
        """
    if kind == "lighthouse":
        return f"""
        <rect x="0" y="430" width="1200" height="170" fill="#0a1c28"/>
        <path d="M0 430 C 200 390, 400 470, 620 420 S 980 460, 1200 410 L 1200 600 L 0 600 Z" fill="#123044"/>
        <rect x="560" y="180" width="80" height="260" fill="{ink}"/>
        <polygon points="540,180 640,180 590,120" fill="{accent}"/>
        <circle cx="600" cy="200" r="18" fill="{glow}"/>
        <path d="M600 200 L 980 80 L 980 320 Z" fill="{glow}" opacity="0.18"/>
        """
    if kind == "grid":
        lines = []
        for x in range(0, 1201, 60):
            lines.append(f'<line x1="{x}" y1="0" x2="{x}" y2="600" stroke="{glow}" stroke-opacity="0.25"/>')
        for y in range(0, 601, 60):
            lines.append(f'<line x1="0" y1="{y}" x2="1200" y2="{y}" stroke="{glow}" stroke-opacity="0.25"/>')
        return "\n".join(lines) + f'<circle cx="600" cy="280" r="90" fill="none" stroke="{accent}" stroke-width="10"/>'
    if kind == "harbor":
        return f"""
        <rect x="0" y="360" width="1200" height="240" fill="#101820"/>
        <rect x="80" y="250" width="220" height="120" fill="#1a2230"/>
        <rect x="340" y="210" width="160" height="160" fill="#16202c"/>
        <polygon points="700,360 820,220 940,360" fill="#1c2836"/>
        <rect x="808" y="250" width="18" height="110" fill="{ink}"/>
        <circle cx="200" cy="120" r="40" fill="{glow}" opacity="0.4"/>
        """
    if kind == "fields":
        return f"""
        <circle cx="930" cy="140" r="70" fill="{glow}"/>
        <path d="M0 360 C 200 300, 400 400, 600 340 S 1000 300, 1200 360 L 1200 600 L 0 600 Z" fill="#8a4a1d"/>
        <path d="M0 430 C 240 390, 480 470, 720 410 S 1040 450, 1200 420 L 1200 600 L 0 600 Z" fill="#c46a2d"/>
        """
    if kind == "gears":
        return f"""
        <circle cx="420" cy="300" r="120" fill="none" stroke="{accent}" stroke-width="28"/>
        <circle cx="420" cy="300" r="40" fill="{glow}"/>
        <circle cx="700" cy="340" r="90" fill="none" stroke="{glow}" stroke-width="22"/>
        <circle cx="700" cy="340" r="28" fill="{accent}"/>
        """
    if kind == "night":
        return f"""
        <circle cx="980" cy="110" r="48" fill="{ink}" opacity="0.8"/>
        <rect x="120" y="220" width="70" height="300" fill="#151c2c"/>
        <rect x="220" y="160" width="90" height="360" fill="#1b2438"/>
        <rect x="340" y="250" width="60" height="270" fill="#151c2c"/>
        <rect x="760" y="190" width="110" height="330" fill="#1b2438"/>
        <rect x="900" y="240" width="80" height="280" fill="#151c2c"/>
        <g fill="{accent}" opacity="0.75">
          <rect x="240" y="190" width="14" height="14"/><rect x="270" y="230" width="14" height="14"/>
          <rect x="790" y="220" width="14" height="14"/>
        </g>
        """
    if kind == "forest":
        trees = []
        for i, x in enumerate(range(40, 1160, 90)):
            h = 180 + (i % 4) * 30
            trees.append(
                f'<polygon points="{x},520 {x+40},{520-h} {x+80},520" fill="#1b2a1b"/>'
            )
        return "\n".join(trees) + f'<circle cx="200" cy="120" r="36" fill="{glow}" opacity="0.5"/>'
    if kind == "cafe":
        return f"""
        <circle cx="600" cy="250" r="150" fill="none" stroke="{glow}" stroke-width="8" opacity="0.7"/>
        <circle cx="600" cy="250" r="90" fill="{accent}" opacity="0.2"/>
        <rect x="470" y="360" width="260" height="90" rx="20" fill="#2a1233"/>
        <ellipse cx="600" cy="360" rx="90" ry="24" fill="{ink}" opacity="0.8"/>
        """
    # map
    return f"""
    <path d="M180 140 L 520 90 L 860 160 L 1040 120 L 980 460 L 640 500 L 300 430 Z" fill="#3d2e14" stroke="{glow}" stroke-width="6"/>
    <path d="M300 220 C 420 180, 500 300, 640 250 S 860 280, 940 240" fill="none" stroke="{accent}" stroke-width="8"/>
    <circle cx="640" cy="250" r="14" fill="{accent}"/>
    """


def write_svg(path: Path, width: int, height: int, item: dict, card: bool) -> None:
    bg, mid, accent, glow, ink = item["palette"]
    title = item["title"]
    genre = item["genre"].upper()
    motif = motif_svg(item["motif"], accent, glow, ink)
    title_size = 48 if card else 78
    genre_size = 18 if card else 24
    title_y = 530 if card else 500
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 1200 600" role="img" aria-label="{title}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="{mid}"/>
      <stop offset="100%" stop-color="{bg}"/>
    </linearGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="45%" stop-color="{bg}" stop-opacity="0"/>
      <stop offset="100%" stop-color="{bg}" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="600" fill="url(#g)"/>
  {motif}
  <rect width="1200" height="600" fill="url(#fade)"/>
  {"" if not card else f'<text x="48" y="{title_y - 42}" fill="{accent}" font-family="DejaVu Sans, sans-serif" font-size="{genre_size}" letter-spacing="4">{genre}</text><text x="48" y="{title_y}" fill="{ink}" font-family="DejaVu Sans, sans-serif" font-size="{title_size}" font-weight="700">{title}</text>'}
</svg>
"""
    path.write_text(svg, encoding="utf-8")


def make_video(path: Path, item: dict, label: str, seconds: int = 8) -> None:
    bg, mid, accent, glow, ink = item["palette"]
    safe_title = label.replace(":", "\\:").replace("'", "\\'")
    vf = (
        f"drawtext=fontfile={FONT}:text='IRLGamers demo':fontsize=28:fontcolor={accent.replace('#', '0x')}:"
        f"x=48:y=48,"
        f"drawtext=fontfile={FONT}:text='{safe_title}':fontsize=42:fontcolor={ink.replace('#', '0x')}:"
        f"x=(w-text_w)/2:y=(h-text_h)/2,"
        f"drawtext=fontfile={FONT}:text='Egen exempelvideo':fontsize=22:fontcolor={glow.replace('#', '0x')}:"
        f"x=(w-text_w)/2:y=(h-text_h)/2+64"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "lavfi",
        "-i",
        f"color=c={bg.replace('#', '0x')}:s=854x480:d={seconds}",
        "-f",
        "lavfi",
        "-i",
        f"sine=frequency=196:sample_rate=44100:duration={seconds}",
        "-vf",
        vf,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "30",
        "-preset",
        "veryfast",
        "-c:a",
        "aac",
        "-b:a",
        "64k",
        "-shortest",
        "-movflags",
        "+faststart",
        str(path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main() -> None:
    ART.mkdir(parents=True, exist_ok=True)
    VIDEO.mkdir(parents=True, exist_ok=True)

    videos: list[tuple[str, dict, str]] = []
    for item in TITLES:
        write_svg(ART / f"{item['slug']}-hero.svg", 1600, 900, item, card=False)
        write_svg(ART / f"{item['slug']}-card.svg", 800, 450, item, card=True)
        if item["slug"] in {
            "nattpasset",
            "kodnamn-bjork",
            "kafe-kosmos",
            "hemliga-kartan",
        }:
            for season in (1, 2):
                for episode in (1, 2):
                    vid = f"{item['slug']}-s{season}e{episode}"
                    videos.append((vid, item, f"{item['title']} S{season}A{episode}"))
        else:
            videos.append((item["slug"], item, item["title"]))

    for vid, item, label in videos:
        make_video(VIDEO / f"{vid}.mp4", item, label)
        print(f"wrote {vid}")


if __name__ == "__main__":
    main()
