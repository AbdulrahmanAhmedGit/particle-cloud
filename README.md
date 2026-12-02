# Particle Cloud

**An animated cloud that carries data in its pixels.**

Particle Cloud is an optical codec, a Python GIF library, and an interactive research exhibition. It encodes a 16-bit identifier or up to 32 UTF-8 bytes in an animated particle cloud. A decoder reads the data from small differences in pigment between neighboring points. The movement gives the cloud its shape, and for text messages the changing frames carry successive pieces of the message.

[Explore the exhibition](https://lab.abdulrahman-aladgham.dev/particle-cloud/) · [العربية](https://lab.abdulrahman-aladgham.dev/particle-cloud/ar/) · [Research paper](paper/particle-cloud.pdf) · [Python API](python/README.md)

<p align="center">
  <img src="paper/particle-cloud-0xB230.gif" width="330" alt="Looping blue particle cloud encoding the hexadecimal identifier 0xB230">
  <br>
  <sub><code>0xB230</code> · 36 frames · 2.88 seconds per loop</sub>
</p>

## Explore Optical Poetry

**Optical Poetry** is the bilingual Particle Cloud website. Start with a plain-language tour of how an image can carry information, then inspect the alignment pattern, scrub through a transmission, or see what happens when a packet goes missing.

In the browser playground, you can encode a number or write a short message in English, Arabic, or mixed scripts. Choose a Classic or Shell cloud, adjust its appearance, export a GIF, and use the decoder to try reading a compatible GIF from its pixels. The playground also generates a Python example for the current settings. GIF generation and decoding run in the browser.

The site lives on the [`website` branch](https://github.com/AbdulrahmanAhmedGit/particle-cloud/tree/website/particle-cloud-optical-poetry). See the [website README](https://github.com/AbdulrahmanAhmedGit/particle-cloud/blob/website/particle-cloud-optical-poetry/README.md) for local development and testing.

## Use the Python library

From a checkout of this repository, install the package with Python 3.10 or later. GIF generation uses local Chromium and works offline once the dependencies are installed.

```sh
python -m pip install ./python
python -m playwright install chromium
```

```python
from particle_cloud import Mode, Options, save_gif

# A single identifier in a looping cloud.
save_gif("identifier.gif", "0xB230", mode=Mode.HEX)

# A violet cloud with indexed text packets and optional XOR repair.
save_gif(
    "message.gif",
    "مرحبا 🌊",
    options=Options(tint="#913fc0", repair=True, embed_text=False),
)
```

Use `gif_bytes()` to get the GIF in memory. Numeric inputs span 0–65,535 and accept hexadecimal, binary, decimal, octal, or one or two big-endian bytes. The text limit counts encoded bytes, so Arabic letters and emoji can use more than one byte each. The example disables the optional GIF text comment so optical verification can be done from the frames alone.

The API exposes tint, background, optical contrast, particle motion, and timing. Customized colors and geometry can reduce contrast or crop the alignment pattern, so check the output at its intended display size. [Python options and examples](python/README.md)

## How the scan works

```mermaid
flowchart LR
    A["Camera frame"] --> B["Luma or color contrast"]
    B --> C["Pilot alignment and bit sampling"]
    C --> D["BCH and CRC"]
    D --> E["16-bit word"]
```

1. **Find the pattern.** Known pilot pairs help the decoder locate and align the cloud even when the camera sees it at an angle.
2. **Read the word.** Each data pair encodes a bit through local contrast. The decoder checks brightness first and can use RGB channel spread when a colored cloud has weak brightness contrast. BCH corrects bit errors and a CRC checks the decoded word.
3. **Fill in missing packets.** Text repeats in indexed packets, so later loops can fill gaps. With `repair=True`, each group of up to five data packets carries one XOR parity packet. If the parity and the other data packets arrive, the decoder can recover one missing packet in that group.

The reference numeric GIF holds one word throughout its 2.88-second loop. By default, a text packet lasts 240 ms across three 80 ms GIF frames. This gives the reader several opportunities to sample the word. Text loops vary in length with the payload and repair settings. [Format and timing details](paper/particle-cloud.pdf)

## What the experiments showed

| Experiment | Result |
| --- | --- |
| Low-luma-contrast color fixture | The decoder read **18 of 18 words** across six hues. The earlier decoder read 3 of 18. |
| Python GIF with intentionally dropped packets | The decoder recovered the **exact text** after all frames for one packet per group were removed, including the length packet. GIF text metadata was disabled. |
| Simulated 5% independent packet loss | For a 27-byte message, XOR repair raised the share of completed reads within 10 seconds from **27.1% to 76.3%**. |

For that 27-byte message, repair extends the transmission loop from 8.64 to 10.08 seconds. The simulation showed little change in 95th-percentile completion time under 15% burst loss. These results come from controlled image fixtures, GIF decoding, and a packet-level simulation. [Methods and limitations](paper/particle-cloud.pdf)

## Reproduce the results

```sh
python -m pip install ./python Pillow
python -m playwright install chromium
python -I python/verify.py
python3 paper/research/packet_loss.py
```

The GIF check disables the optional text comment and passes rendered frames through the bundled decoder. It exercises numeric input formats, Arabic and emoji, the 32-byte boundary, and repair after intentionally erasing packets. The simulator prints the same columns as the archived packet-loss data.

| Resource | Where to look |
| --- | --- |
| Paper and reference animation | [PDF](paper/particle-cloud.pdf) · [LaTeX build guide](paper/README.md) · [Original GIF](paper/particle-cloud-0xB230.gif) |
| Color and resampling measurements | [Base reads](paper/research/color_read.csv) · [Retry reads](paper/research/color_retry.csv) · [128-pixel resampling](paper/research/color_128.csv) |
| Packet-loss experiment | [Archived CSV](paper/research/packet_loss.csv) · [Simulation script](paper/research/packet_loss.py) |
| Python implementation | [Package and API guide](python/README.md) · [Pixel verification script](python/verify.py) |

## Licensing

Particle Cloud's original software is licensed under the
[Particle Cloud Source-Available Software License v1.0](LICENSE).

The license permits free personal, non-commercial use and private modifications.
Educational, non-profit, and AI use require prior written permission.
Commercial use and SaaS require prior written authorization under a separate
paid license. Commercial AI use also requires explicit AI authorization.
Third-party components retain their own terms.

[Licensing permissions](LICENSING.md) · [Apply for commercial licensing](COMMERCIAL.md) · [Copyright and third-party notices](NOTICE)

## Contact

- General inquiries · [contact@abdulrahman-aladgham.dev](mailto:contact@abdulrahman-aladgham.dev)
- Licensing and permissions · [licensing@abdulrahman-aladgham.dev](mailto:licensing@abdulrahman-aladgham.dev)
