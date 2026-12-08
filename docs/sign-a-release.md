# Sign a release

A signed release says: the holder of a key in `src/lib/release/keys.js` built this commit on
their own computer, got byte for byte what the site serves, and vouches for it. Anybody can
then check the site against the signature (`pnpm release:verify`, see
[verify-a-build.md](verify-a-build.md)) without building anything.

The private key never leaves the signer's computer: not into the repository, not into GitHub
Actions.

## Once: a key

```sh
pnpm release:key --name "Your Name"
```

asks for a passphrase (at least 12 characters), writes the private key, encrypted with it, to
`~/.decontact/release-key.pem`, and prints the entry for `RELEASE_KEYS` in
`src/lib/release/keys.js`. Add the entry in a pull request; releases can be signed from the
first commit on `main` that has it.

Make a second key the same way (`--out` names another file) and keep it, with its passphrase,
offline: on paper, on a stick in a drawer. Add its entry as well. If the first key is lost,
the second one still signs; without any key of the list, nobody can sign again.

## Every release

Once a commit on `main` is deployed (the Actions run of the commit is green, and the version
in the app's About section is the new one):

```sh
pnpm release:sign
```

1. asks for the key's passphrase;
2. fetches `main` from GitHub and checks out its newest commit in a directory of its own,
   apart from your working copy;
3. installs exactly the dependencies of `pnpm-lock.yaml` there and builds as GitHub Actions
   builds;
4. fetches every file the site serves and compares it with your build: it signs only when the
   site serves this very build, byte for byte;
5. puts the signature into the tag `release/<version>` on the commit, and tells you to push it:

```sh
git push origin release/<version>
```

Another commit than the newest on `main`: `pnpm release:sign <commit>`. A commit the site does
not serve (yet): `--anyway` signs it without comparing. Another key file: `--key <file>`.
Without a terminal the passphrase can come from `DECONTACT_RELEASE_PASSPHRASE`.

The tag holds a line for people and the signature as JSON:

```json
{
	"version": "0.7.130",
	"commit": "<the commit's 40 hex digits>",
	"fingerprint": "<the build's fingerprint>",
	"key": "<the key's id>",
	"signature": "<Ed25519, base64url>"
}
```

What is signed is the text

```
deContact release
version <version>
commit <commit>
fingerprint <fingerprint>
```

and the fingerprint covers every file of the build (`scripts/build-manifest.mjs`).

## When the builds differ

The script names the files that differ and signs nothing. Two builds of one commit differ
when they are not made the same way:

- a `node_modules` that is not exactly the lock file's: the script installs its own, so this
  happens only to builds made by hand;
- another major version of Node than the one in `.github/workflows/main.yml`;
- settings the build reads from the environment (`VITE_…`, `BASE_PATH`): the script leaves
  them out.

If none of these is it, it is a bug of the build's reproducibility: open an issue with the
names of the files that differ.
