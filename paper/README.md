# Rebuilding the animated paper

Use pdfLaTeX with the animate, media9, zref, geometry, booktabs, hyperref, xcolor and Latin Modern packages. Run these commands in this directory.

```sh
pdflatex -halt-on-error -jobname=particle-cloud paper.tex
pdflatex -halt-on-error -jobname=particle-cloud paper.tex
```

Figure 1 uses all 36 composited PNG frames extracted from the supplied particle-cloud-0xB230.gif, played at 12.5 fps. The PNGs are build inputs. The compiled PDF embeds the frames and its playback controls. Open the PDF in a viewer supporting animate's JavaScript controls, such as desktop Adobe Acrobat Reader. The animation starts automatically when the page opens. The original GIF can also be played independently.
