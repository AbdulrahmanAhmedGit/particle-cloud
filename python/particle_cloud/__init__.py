"""Generate standalone particle-cloud GIFs using the reference Canvas renderer."""
import base64
import math
import os
import re
from dataclasses import asdict, dataclass, replace
from enum import Enum
from importlib.resources import files
from pathlib import Path
from tempfile import NamedTemporaryFile

from playwright.sync_api import sync_playwright


class Mode(str, Enum):
    HEX = "hex"
    BINARY = "binary"
    DECIMAL = "decimal"
    OCTAL = "octal"
    BYTES = "bytes"
    TEXT = "text"


@dataclass(frozen=True)
class Options:
    style: str = "auto"
    size: int = 450
    zoom: float = 1.0
    seed: int = 0xf501d
    particles: int = 24000
    shell_fraction: float = 0.68
    rotation: float = 0.105
    fold: float = 1.0
    dust: int = 5250
    filaments: float = 1.0
    motion: float = 1.0
    tint: str = "#1980da"
    background: str = "#ffffff"
    contrast: float = 1.0
    frames: int = 36
    frame_ms: int = 80
    packet_ms: int = 240
    blend_ms: int = 72
    palette: int = 256
    repeat: int = 0
    embed_text: bool = True
    repair: bool = False

    def __post_init__(self):
        bounds = {
            "size": (128, 1200), "seed": (0, 2**32-1), "particles": (0, 100000),
            "dust": (0, 30000), "frames": (2, 300), "frame_ms": (10, 500),
            "packet_ms": (100, 600), "blend_ms": (0, self.packet_ms),
            "palette": (2, 256), "repeat": (-1, 65535),
            "zoom": (0.25, 1.5), "shell_fraction": (0, 1), "rotation": (-2, 2),
            "fold": (0, 2), "filaments": (0, 4), "motion": (0, 5), "contrast": (0.1, 3),
        }
        for key, (low, high) in bounds.items():
            value = getattr(self, key)
            field_type = self.__dataclass_fields__[key].type
            if (type(value) not in (int, float) or field_type is int and type(value) is not int
                    or not math.isfinite(value) or not low <= value <= high):
                raise ValueError(f"{key} must be a {field_type.__name__} in [{low}, {high}]")
        if self.frame_ms % 10 or self.packet_ms % self.frame_ms:
            raise ValueError("frame_ms must use whole centiseconds and divide packet_ms")
        if self.style not in ("auto", "classic", "shell") or type(self.embed_text) is not bool or type(self.repair) is not bool:
            raise ValueError("Invalid style, embed_text or repair")
        for color in (self.background, self.tint):
            if not isinstance(color, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
                raise ValueError("Colors must use #RRGGBB")


def _payload(value, mode):
    mode = Mode(mode)
    if mode == Mode.TEXT:
        if not isinstance(value, str) or not 1 <= len(value.encode("utf-8")) <= 32:
            raise ValueError("Text must contain 1 to 32 UTF-8 bytes")
        return {"text": value}
    if mode == Mode.BYTES:
        if not isinstance(value, bytes) or not 1 <= len(value) <= 2:
            raise ValueError("Use one or two big-endian bytes")
        number = int.from_bytes(value, "big")
    elif type(value) is int:
        number = value
    elif isinstance(value, str):
        base = {Mode.HEX: 16, Mode.BINARY: 2, Mode.DECIMAL: 10, Mode.OCTAL: 8}[mode]
        number = int(value, base)
    else:
        raise TypeError("Expected an integer or a numeric string")
    if not 0 <= number <= 65535:
        raise ValueError("Numeric cloud payloads are unsigned 16-bit values")
    return {"word": number}


def gif_bytes(value, *, mode=Mode.TEXT, options=Options(), color=None, executable_path=None):
    """Encode in a private local Chromium process. Return complete GIF89a bytes."""
    if color is not None:
        options = replace(options, tint=color)
    payload = _payload(value, mode)
    resources = files(__package__)
    assets = resources.joinpath("assets")
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=executable_path or os.getenv("CHROMIUM_PATH"))
        try:
            page = browser.new_page()
            for name in ("cloud-color.js", "cloud-code.js", "cloud-message.js", "particle-engine.js", "classic-particles.js"):
                page.add_script_tag(content=assets.joinpath(name).read_text(encoding="utf-8"))
            module = base64.b64encode(assets.joinpath("gifenc-1.0.3.mjs").read_bytes()).decode()
            result = page.evaluate(resources.joinpath("render.js").read_text(encoding="utf-8"),
                                   {**payload, "options": asdict(options), "module": module})
        finally:
            browser.close()
    return base64.b64decode(result)


def save_gif(path, value, **kwargs):
    """Atomically replace path after a successful export. Return the output Path."""
    path = Path(path)
    data = gif_bytes(value, **kwargs)
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temporary = Path(temp.name)
    try:
        temporary.write_bytes(data)
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)
    return path
