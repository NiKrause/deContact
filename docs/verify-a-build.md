# Check that the app you are served is the published code

The technical page. For everybody, and for the instances on IPFS with their CIDs:
[verify.md](verify.md) ([Deutsch](verify.de.md)).

deContact runs in your browser, and your browser gets it from a web server: today
https://nikrause.github.io/deContact/. Whoever controls that server, or anything between it
and you, could serve something else than the code in this repository. This page says how to
check that what is served is exactly what a commit of this repository builds.

## What makes a build the same

Every push to `main` is built by GitHub Actions and published (`.github/workflows/main.yml`,
job `build-pages`). The build is reproducible: built from the same commit, it gives the same
bytes, on any machine.

- The version shown in the app counts the commits since the tag of `package.json`'s version
  (`scripts/app-version.js`), so a build needs the full history and the tags.
- The time the app shows as "published" is the time of the commit, not the time of the
  build (`vite.config.js`).
- The dependencies are the ones in `pnpm-lock.yaml`, installed with `--frozen-lockfile`.
- Built with Node 22, as GitHub Actions builds it.

The build ends with `build/build-manifest.json`: the version, the commit, every file with its
SHA-256, and the build's fingerprint (`scripts/build-manifest.mjs`). The fingerprint is printed
in the summary of every run of the workflow, and the manifest is published with the app at
https://nikrause.github.io/deContact/build-manifest.json.

## Rebuild a commit and compare

```sh
git clone https://github.com/NiKrause/deContact.git
cd deContact
git checkout <commit>          # the commit the app names in its About section
pnpm install --frozen-lockfile
BASE_PATH=/deContact pnpm run build
node scripts/build-manifest.mjs build --compare https://nikrause.github.io/deContact/
```

The last command fetches every file of your build from the server and compares it with yours.
It ends with `the same` (and exit code 0) when every file is identical, and otherwise lists
the files that differ or are not served (and exits with 1). The server may serve files your
build does not have; the app does not load them.

Without the script, the fingerprint of a build directory is:

```sh
cd build && LC_ALL=C find . -type f ! -name build-manifest.json -print0 | sort -z | xargs -0 sha256sum | sha256sum
```

Build in a fresh clone, as above: a `node_modules` that is not exactly the lock file's gives
other bytes.

## Check a signed release without building

A release can be signed by its maintainer, who builds it on their own computer and signs it
when their build is byte for byte the published one ([sign-a-release.md](sign-a-release.md)).
The signature is kept in the git tag `release/<version>`.

```sh
pnpm release:verify                      # the site at GitHub Pages
pnpm release:verify <address of a site>  # a copy elsewhere
```

fetches the site's manifest and the release's tag, checks the signature against the keys in
`src/lib/release/keys.js` of your checkout, and then every file the site serves against the
signed manifest. It ends with `VERIFIED` and exit code 0, or says what does not hold and exits
with 1, also when the version served is not signed.

## Checked every day

GitHub Actions does all of the above once a day and after every deploy
(`.github/workflows/check-site.yml`, `scripts/check-site.mjs`): it fetches the site's manifest,
checks that the commit it names is one of `main`, builds that commit afresh, compares the
fingerprint and every file the site serves, and checks the release's signature where there is
one. A version that is not signed is said, not failed. Right after a deploy the CDN may serve
pages of the last one for some minutes, so whatever differs is checked once more after ten.
A red run of "Check the site" means the site serves something no commit of `main` builds; its
summary names the files.

The same check by hand:

```sh
node scripts/check-site.mjs                 # GitHub Pages
node scripts/check-site.mjs <address>       # a copy elsewhere
```

## What this does and does not tell you

It tells you whether the server serves the published code at the moment you check, to you. A
server that serves other code to some people only, and the published code to everybody who
checks, is not found this way. Nor does it tell you what your browser loaded yesterday, or
what it will load tomorrow: the app's service worker takes a new version as soon as the server
offers one, and the browser replaces the service worker itself whenever the server serves
another one. Only the browser could check every version before it runs; the Web App
Integrity, Consistency and Transparency proposal (WAICT) would have it do so, with a manifest
much like `build-manifest.json`.
