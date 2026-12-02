const assetWaitMs = 4500;

async function loadOpeningFonts(root: HTMLElement) {
  if (!document.fonts) return;

  const text = root.querySelectorAll<HTMLElement>('.arrival-copy h1 > span, .arrival-copy > p, #overview h2');
  const faces = Array.from(text, (element) => {
    const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(element);
    return document.fonts.load(
      `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`,
      element.textContent ?? '',
    );
  });

  await Promise.allSettled(faces);
  await document.fonts.ready;
}

async function loadPigmentArtwork() {
  const image = new Image();
  image.src = `${import.meta.env.BASE_URL}graphics/pigment-flow.webp`;
  await image.decode();
}

export async function prepareExhibition() {
  const loader = document.getElementById('exhibition-loader');
  const root = document.getElementById('root');
  if (!loader || !root) return;
  loader.setAttribute('data-mounted', '');
  loader.removeAttribute('data-failed');

  let timeout = 0;
  await Promise.race([
    Promise.allSettled([loadOpeningFonts(root), loadPigmentArtwork()]),
    new Promise<void>((resolve) => { timeout = window.setTimeout(resolve, assetWaitMs); }),
  ]);
  window.clearTimeout(timeout);

  document.documentElement.removeAttribute('data-exhibition-loading');
  root.inert = false;
  loader.remove();

  // React mounts after the browser first tries to resolve a deep-link fragment.
  try {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    target?.scrollIntoView({ behavior: 'instant' });
  } catch {
    // Ignore invalid escaped fragments.
  }
}
