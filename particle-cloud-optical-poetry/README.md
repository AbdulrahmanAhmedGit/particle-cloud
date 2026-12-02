# Particle Cloud · Optical Poetry

The bilingual Particle Cloud exhibition explains how moving particles carry information. The browser playground renders, exports, and reads clouds from GIF pixels.

[Live exhibition](https://lab.abdulrahman-aladgham.dev/particle-cloud/)

## Run locally

With Node.js and Bun installed, run these commands from this directory.

```sh
bun install --frozen-lockfile
npm run dev
```

The exhibition runs in the browser and requires no API keys.

## Check the release build

```sh
npm run lint
bun test
npm run build:cloudflare
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for Cloudflare instructions and [LICENSE](public/legal/LICENSE) for the software terms.
