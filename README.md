# Particle Cloud

**An animated cloud that carries data in its pixels.**

Particle Cloud is a Python library for generating GIFs that encode a 16-bit identifier or up to 32 UTF-8 bytes. A decoder reads the payload from local contrast between grains while the cloud is in motion. GIF generation runs locally in Chromium and works offline once the dependencies are installed.

<p align="center">
  <img src="paper/particle-cloud-0xB230.gif" width="330" alt="Looping blue particle cloud encoding the hexadecimal identifier 0xB230">
  <br>
  <sub><code>0xB230</code> · 36 frames · 2.88 seconds per loop</sub>
</p>

[Research paper](paper/particle-cloud.pdf) · [Python API and options](python/README.md) · [Packet-loss data](paper/research/packet_loss.csv)

## Make your first cloud

From a checkout of this repository, install the package with Python 3.10 or later.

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
    "Hello, cloud!",
    options=Options(tint="#913fc0", repair=True, embed_text=False),
)
```

Use `gif_bytes()` to get the GIF in memory. Numeric input also supports binary, decimal, octal, and one or two big-endian bytes. The API exposes color, contrast, particle motion, and frame timing. [See all options](python/README.md)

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

The GIF check reads decoded pixels with the optional text comment disabled. The simulator prints the same columns as the [archived CSV](paper/research/packet_loss.csv). The [LaTeX build guide](paper/README.md) explains how to rebuild the paper and play its embedded animation.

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
