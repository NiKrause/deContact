# Packages installed from a file

`le-space-aleph-bootstrap-0.13.4.tgz` is `@le-space/aleph-bootstrap` 0.13.4, built from [relay-button at 823877a](https://github.com/NiKrause/relay-button/commit/823877ac), its release commit, and packed as the release workflow does it:

```bash
pnpm --filter @le-space/aleph-bootstrap run build:publish
node scripts/prepare-publish.mjs
cd packages/aleph-bootstrap/dist && npm pack
```

It is here because 0.13.4 could not be published to npm on 2026-12-23. Once it is there, set the version in `package.json`, run `pnpm install`, and remove this directory, its line in the `Dockerfile` and the one in `tests/areas.js`.
