"""Run after installing the wheel, Pillow and Playwright Chromium."""
import base64
import io
import os
from importlib.resources import files

from PIL import Image
from playwright.sync_api import sync_playwright
from particle_cloud import Options, gif_bytes

ASSETS = files("particle_cloud").joinpath("assets")
VECTORS = [
    ("hex", "0xB107", 45319), ("binary", "1011000100000111", 45319),
    ("decimal", 45319, 45319), ("octal", "130407", 45319),
    ("bytes", bytes.fromhex("B107"), 45319), ("hex", "0000", 0),
    ("decimal", 65535, 65535), ("text", "test", "test"),
    ("text", "مرحبا 🌊", "مرحبا 🌊"), ("text", "x" * 32, "x" * 32),
    ("text", "repair", "repair"),
]


def run():
    samples = [gif_bytes(value, mode=mode, options=Options(embed_text=False, repair=value == "repair"))
               for mode, value, _ in VECTORS]
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page()
        for script in ("cloud-code.js", "cloud-message.js"):
            page.add_script_tag(content=ASSETS.joinpath(script).read_text(encoding="utf-8"))
        for (mode, value, expected), sample in zip(VECTORS, samples):
            gif = Image.open(io.BytesIO(sample))
            assert gif.info.get("comment") is None
            page.evaluate("window.accept = cloudMessage.receive(); void 0")
            recovered = None
            # All transmitted text frames, or three phases of a classic loop.
            phases = range(gif.n_frames) if mode == "text" else (0, 12, 24)
            for index in phases:
                # Erase one complete word from each repair group, including
                # the length in the first group. Never read the GIF comment.
                if value == "repair" and index // 3 in (1, 8):
                    continue
                gif.seek(index)
                buf = io.BytesIO()
                gif.convert("RGB").save(buf, format="PNG")
                answer = page.evaluate("""async ([png, time, text]) => {
                  const img = new Image(); img.src = 'data:image/png;base64,' + png;
                  await img.decode();
                  const c = document.createElement('canvas'); c.width=c.height=img.width;
                  const ctx = c.getContext('2d'); ctx.drawImage(img,0,0);
                  const {code} = cloudCode.scanCloud(ctx.getImageData(0,0,c.width,c.height));
                  if (code === null) return null;
                  return text ? accept(code,time)?.text ?? null : code;
                }""", [base64.b64encode(buf.getvalue()).decode(), index * 80, mode == "text"])
                if mode != "text":
                    assert answer == expected, (mode, index, answer)
                if answer is not None:
                    recovered = answer
            assert recovered == expected, (mode, recovered)
            print(mode, repr(value), gif.n_frames, "frames; recovered", repr(recovered), flush=True)
        browser.close()


if __name__ == "__main__":
    run()
