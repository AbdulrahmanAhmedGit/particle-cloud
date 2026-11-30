# Particle Cloud GIF

Local Python API for the Project Alpha particle-cloud wire format. Requires Python 3.10+ and headless Chromium. The wheel includes the browser codec, renderers and gifenc with its bundled notices. Generation runs offline after installation. No hosted service, Node runtime or API key is needed.

```sh
python -m pip install ./python
python -m playwright install chromium
```

Alternatively set CHROMIUM_PATH to a compatible installed Chromium executable. On Linux, Playwright can install missing system libraries with `python -m playwright install --with-deps chromium`.

```python
from particle_cloud import Mode, Options, gif_bytes, save_gif

save_gif("classic.gif", "0xB107", mode=Mode.HEX, color="#913fc0")
save_gif("binary.gif", "1011000100000111", mode="binary")
save_gif("decimal.gif", 45319, mode="decimal")
save_gif("octal.gif", "130407", mode="octal")
save_gif("bytes.gif", bytes.fromhex("B107"), mode="bytes")
data = gif_bytes("مرحبا 🌊", options=Options(size=600, particles=30000,
                 rotation=0.08, fold=1.2, seed=42, motion=0.8))
```

Use the optional color="#RRGGBB" keyword with either API to override Options.tint for one export. Dark or saturated colors on white retain more camera contrast than very pale colors.

Numeric strings use the selected base. Integer inputs already represent a value. Numeric values cover 0 through 65535, and byte inputs are one or two bytes in big-endian order. Text accepts 1–32 UTF-8 bytes and preserves whitespace and case. Each call starts a local browser and returns a complete animation. The destination directory must exist. In an asyncio application, invoke the synchronous API through asyncio.to_thread.

## Rendering controls

| Option | Default | Effect |
|---|---:|---|
| style | auto | Classic wisps for numbers and the projected shell for text. Override with classic or shell. |
| size, zoom | 450, 1 | Square output pixels and centered optical scale. Greater zoom can crop the cloud. |
| seed | 0xf501d | Deterministic decorative grains. Pilot geometry uses a separate fixed seed shared with the scanner. |
| particles, shell_fraction | 24000, 0.68 | Shell renderer grain count and fraction placed on its surface. |
| rotation, fold | 0.105, 1 | Shell rotation in radians per animation second and wrinkle amplitude multiplier. |
| dust, filaments | 5250, 1 | Classic dust count and filament grain density multiplier. |
| motion | 1 | Decorative animation speed. Zero freezes the art while text packets continue. |
| tint, background, contrast | #1980da, #ffffff, 1 | Pigment and paper endpoints and optical contrast multiplier. Defaults preserve reference colors. |
| frames | 36 | Frames per numeric loop. Text duration follows the number of packets. |
| frame_ms, packet_ms | 80, 240 | GIF frame delay and text-word dwell. Use multiples of 10 ms with frame_ms dividing packet_ms. |
| repair | False | For text, append one XOR repair word per group of up to five data words. Requires the updated scanner and lengthens the loop. |
| blend_ms | 72 | Smoothstep crossfade of premultiplied carrier colors in the shell renderer. Classic switches textures directly. |
| palette | 256 | Maximum colors in the shared GIF palette. |
| repeat | 0 | Zero loops forever, positive values request repeats, −1 plays once. |
| embed_text | True | Include the app's UTF-8 GIF comment for immediate file upload. Camera decoding always reads pixels. |

The scanner expects the reference pilot layout, BCH polynomial, framing and checksum. Artistic settings can reduce optical contrast or clip pilots. Validate customized output at the intended display size. Large canvases and long sequences increase memory and render time.

## Licensing

The original software is licensed under the
[Particle Cloud Source-Available Software License v1.0](LICENSE).
The wheel and source distribution also carry the
[gifenc MIT notice](particle_cloud/assets/gifenc.LICENSE.txt). The package
metadata lists both licenses because the archive contains separately licensed
components. This does not offer Particle Cloud's original code under MIT.
