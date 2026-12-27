# Ist das wirklich die veröffentlichte App?

[English](verify.md)

deContact läuft in deinem Browser, und dein Browser holt es von einer Webadresse. Dass dort die App liegt, deren Code hier öffentlich steht, musst du uns nicht glauben. Du kannst es selbst prüfen, ohne Konto und ohne uns zu fragen.

Komm über die eingetippte Adresse des Repositorys oder eine Suchmaschine hierher, nicht nur über den Link in der App: Eine gefälschte App könnte auf eine gefälschte Seite verlinken.

Die App liegt unter drei Adressen, und wie du prüfst, hängt von der Adresse ab:

| Adresse | Was GitHub veröffentlicht hat | Was die Adresse ausliefert |
|---|---|---|
| [kontakt.nicokrause.com](https://kontakt.nicokrause.com) | [Liste](https://github.com/NiKrause/deContact/tree/published) | [abfragen](https://dns.google/query?name=_dnslink.kontakt.nicokrause.com&type=TXT) |
| [kontakte.le-space.de](https://kontakte.le-space.de) | [Liste](https://github.com/Le-Space/kontakte/tree/published) | [abfragen](https://dns.google/query?name=_dnslink.kontakte.le-space.de&type=TXT) |
| [nikrause.github.io/deContact](https://nikrause.github.io/deContact/) | täglich geprüft, siehe unten |  |

## In einer Minute, ohne etwas zu installieren

**Die ersten beiden Adressen** liefern die App aus IPFS aus, anhand ihrer **CID**: ein Fingerabdruck, berechnet aus allen Dateien der App. Ändert sich ein Zeichen in einer Datei, ist der Fingerabdruck ein anderer. GitHub schreibt die CID jeder Version auf, die es veröffentlicht, und die Domain sagt, welche CID sie ausliefert.

1. Öffne in der Tabelle oben die **Liste**. Unter **Now** steht die CID, ein langes Wort, das mit `bafy` beginnt. Gibt es die Liste noch nicht: Sie begann Ende Dezember 2026, mit der ersten Version, die danach veröffentlicht wurde.
2. Öffne daneben **abfragen**. Hinter `dnslink=/ipfs/` steht ebenfalls eine CID.
3. Sind beide gleich? Dann zeigt die Domain auf die Version, die GitHub veröffentlicht hat.

Kurz nach einer neuen Version können sich die beiden einige Minuten lang unterscheiden.

**nikrause.github.io/deContact** liegt nicht auf IPFS und hat keine CID. Diese Adresse prüft GitHub Actions für alle, einmal am Tag und nach jeder neuen Version: Es baut die App frisch aus dem Code und vergleicht jede Datei mit der, die die Adresse ausliefert. Ein grüner Haken ganz oben bei [Check the site](https://github.com/NiKrause/deContact/actions/workflows/check-site.yml) heißt: Sie waren gleich.

## In fünf Minuten: die CID aus dem berechnen, was du bekommst

Die erste Prüfung glaubt, was die Domain über sich selbst sagt. Diese lädt die App herunter und berechnet den Fingerabdruck auf deinem Rechner. Du brauchst ein Terminal und [`ipfs`](https://docs.ipfs.tech/install/command-line/) (nach der Installation einmal `ipfs init` ausführen):

```bash
curl -o site.tar "https://kontakt.nicokrause.com/?format=tar"
mkdir site
tar -xf site.tar --strip-components=1 -C site
ipfs add -r -Q --only-hash --hidden --cid-version=1 --chunker=size-262144 site
```

Die letzte Zeile gibt eine CID aus. Sie muss die aus der Liste sein. Der Gateway braucht manchmal ein bis zwei Minuten, und wenn er abbricht, starte ihn noch einmal. Hochgeladen wird nichts (`--only-hash`).

## Für Entwickler: aus dem Code selbst bauen

Die Prüfungen oben zeigen, dass du bekommst, was GitHub veröffentlicht hat. Dass GitHub genau diesen Code veröffentlicht hat, zeigt die dritte: selbst bauen. Der Build ist reproduzierbar: Derselbe Code ergibt auf jedem Rechner dieselben Dateien und dieselbe CID. Mit git, Node 22 und pnpm, für den Commit, der in der Liste unter **Built from** steht:

```bash
git clone https://github.com/NiKrause/deContact.git && cd deContact
git checkout <commit>
pnpm install --frozen-lockfile
INSTANCE=p2p-kontakt pnpm run check:production-build
ipfs add -r -Q --only-hash --hidden --cid-version=1 --chunker=size-262144 build
```

Für kontakte.le-space.de heißt die Instanz `le-space-kontakte`. Wie du die Seite auf GitHub Pages mit einem Build vergleichst und ein signiertes Release prüfst: [verify-a-build.md](verify-a-build.md) (englisch).

## Was das zeigt und was nicht

| Es zeigt | Es zeigt nicht |
|---|---|
| Was du heruntergeladen hast, ist die Version, die GitHub veröffentlichte | Dass dein Browser dieselben Dateien bekam: Er fragt selbst an und vergleicht sie mit keiner CID. Ein Server, der eine bestimmte Person täuschen will, kann dem Browser andere Dateien geben als der Prüfung |
| Mit eigenem Build: Diese Version ist dieser Code, ohne Zusätze | Dass der Code fehlerfrei ist. Er ist öffentlich, andere können ihn lesen; siehe das [Bedrohungsmodell](threat-model.md) (englisch) |
| Es gilt für den Moment deiner Prüfung | Was die Adresse morgen ausliefert |

Volle Gewissheit gibt heute keine Webseite, egal von wem: Der Browser müsste jede Datei mit einer öffentlichen Liste vergleichen, bevor er sie ausführt. Mozilla und Cloudflare arbeiten daran ([WAICT](https://hacks.mozilla.org/2026/05/trustworthy-javascript-for-the-open-web/)); bisher gibt es einen frühen Prototyp in einer Testversion von Firefox. Bis dahin schützt, dass jeder jederzeit nachprüfen kann und eine Fälschung so auffallen kann.

**Die beiden unterscheiden sich, und nicht nur einige Minuten nach einer neuen Version?** Öffne dein Adressbuch dort nicht und sag dem Betreiber Bescheid: Die Adresse steht im Impressum, unter dem Startbildschirm.
