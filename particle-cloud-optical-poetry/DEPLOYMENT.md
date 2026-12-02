# Particle Cloud deployment

## Build and check

From this project directory, install the locked dependencies and run:

```sh
bun install --frozen-lockfile
npm run lint
bun test
npm run build:cloudflare
```

The deployment build uses Vite's `/particle-cloud/` base and stages the public files under `build/cloudflare/particle-cloud/`. English and Arabic have separate entry paths in the asset tree. The build excludes AI Studio materials. The public license and notices mirror the adopted documents in the parent repository.

## Cloudflare

The `particle-cloud-exhibition` Worker serves `/particle-cloud` and `/particle-cloud/*` on the lab hostname. Those paths cover both exhibition languages, the self-hosted fonts and the research downloads.

```sh
npx wrangler@4.169.1 deploy --dry-run
npx wrangler@4.169.1 dev --local
```

With access to the production account and zone, run `npx wrangler@4.169.1 deploy` to publish the staged build. Confirm the two language paths, an asset, and the existing LSB-StegoCrypt entry after publishing. To withdraw the exhibition, remove only the two Particle Cloud route bindings and verify both exhibition URLs and LSB-StegoCrypt.
