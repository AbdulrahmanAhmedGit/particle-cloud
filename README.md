# Particle Cloud

Generate animated GIFs that carry a 16-bit identifier or up to 32 UTF-8 bytes in a cloud of particles. Rendering runs locally in Chromium through the Python package.

## Quick start

~~~sh
python -m pip install ./python
python -m playwright install chromium
~~~

~~~python
from particle_cloud import Options, save_gif

save_gif("cloud.gif", "Hello", options=Options(tint="#913fc0", repair=True))
~~~

See the [Python API and configuration](python/README.md) for numeric inputs, rendering options, and GIF settings.

## Research

- [Animated research paper](paper/particle-cloud.pdf) and [LaTeX build instructions](paper/README.md)
- [Original animated example](paper/particle-cloud-0xB230.gif)
- [Packet erasure simulation](paper/research/packet_loss.py) and [results](paper/research/packet_loss.csv)

## Verify GIF output

~~~sh
python -m pip install ./python Pillow
python -m playwright install chromium
python -I python/verify.py
~~~

The verification decodes GIF pixels with text metadata disabled.
