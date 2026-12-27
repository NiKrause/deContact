# Is this really the published app?

[Deutsch](verify.de.md)

deContact runs in your browser, and your browser gets it from a web address. You need not take our word for it that this is the app whose code is public here. You can check it yourself, without an account and without asking us.

Come here by typing the address of the repository or through a search engine, not only through the link in the app: a forged app could link to a forged page.

The app is served at three addresses, and how you check depends on the address:

| Address | What GitHub published | What the address serves |
|---|---|---|
| [kontakt.nicokrause.com](https://kontakt.nicokrause.com) | [list](https://github.com/NiKrause/deContact/tree/published) | [ask](https://dns.google/query?name=_dnslink.kontakt.nicokrause.com&type=TXT) |
| [kontakte.le-space.de](https://kontakte.le-space.de) | [list](https://github.com/Le-Space/kontakte/tree/published) | [ask](https://dns.google/query?name=_dnslink.kontakte.le-space.de&type=TXT) |
| [nikrause.github.io/deContact](https://nikrause.github.io/deContact/) | checked every day, see below |  |

## In one minute, with nothing to install

**The first two addresses** serve the app from IPFS, by its **CID**: a fingerprint computed from all files of the app. Change one character in one file, and the fingerprint is another one. GitHub writes down the CID of every version it publishes, and the domain says which CID it serves.

1. Open the **list** in the table above. Under **Now** stands the CID, a long word that begins with `bafy`. If the list is not there yet: it began at the end of December 2026, with the first version published after that.
2. Open **ask** beside it. Behind `dnslink=/ipfs/` stands a CID as well.
3. Are both the same? Then the domain points at the version GitHub published.

Right after a new version the two can differ for some minutes.

**nikrause.github.io/deContact** is not on IPFS and has no CID. GitHub Actions checks it for everybody, once a day and after every new version: it builds the app afresh from the code and compares every file with what the address serves. A green tick at the top of [Check the site](https://github.com/NiKrause/deContact/actions/workflows/check-site.yml) says that they were the same.

## In five minutes: compute the CID from what you are served

The first check believes what the domain says about itself. This one downloads the app and computes the fingerprint on your computer. You need a terminal and [`ipfs`](https://docs.ipfs.tech/install/command-line/) (after installing it, run `ipfs init` once):

```bash
curl -o site.tar "https://kontakt.nicokrause.com/?format=tar"
mkdir site
tar -xf site.tar --strip-components=1 -C site
ipfs add -r -Q --only-hash --hidden --cid-version=1 --chunker=size-262144 site
```

The last line prints a CID. It must be the one in the list. The gateway can take a minute or two, and if it breaks off, start it again. Nothing is uploaded (`--only-hash`).

## For developers: build it from the code

The checks above show that you are served what GitHub published. That GitHub published this code and nothing else shows the third: build it yourself. The build is reproducible, so the same code gives the same files on every computer, and the same CID. With git, Node 22 and pnpm, for the commit that stands in the list under **Built from**:

```bash
git clone https://github.com/NiKrause/deContact.git && cd deContact
git checkout <commit>
pnpm install --frozen-lockfile
INSTANCE=p2p-kontakt pnpm run check:production-build
ipfs add -r -Q --only-hash --hidden --cid-version=1 --chunker=size-262144 build
```

For kontakte.le-space.de the instance is `le-space-kontakte`. How to compare the GitHub Pages site with a build, and how to check a signed release: [verify-a-build.md](verify-a-build.md).

## What this shows, and what it does not

| It shows | It does not show |
|---|---|
| What you downloaded is the version GitHub published | That your browser got the same files: it asks for itself, and does not compare them with a CID. A server that wants to deceive one person can give the browser other files than the check |
| With your own build: that version is this code, nothing added | That the code is free of mistakes. It is public, so others can read it; see the [threat model](threat-model.md) |
| It holds for the moment you check | What the address serves tomorrow |

No web page can give full certainty today, whoever offers it: the browser would have to compare every file with a public list before it runs it. Mozilla and Cloudflare work on that ([WAICT](https://hacks.mozilla.org/2026/05/trustworthy-javascript-for-the-open-web/)); so far there is an early prototype in a test version of Firefox. Until then the protection is that anybody can check at any time, so that a forgery can be found out.

**The two differ, and not only for a few minutes after a new version?** Do not open your address book there, and tell the maintainer: the address is in the imprint, under the start screen.
