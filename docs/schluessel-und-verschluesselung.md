# Schlüssel, Tresor und Verschlüsselung

[README](../README.md) · [How it works](how-it-works.md) · [Relays](relays.md) · [Configuration](configuration.md) · [Development](development.md)

Dieses Dokument erklärt auf Deutsch, wie deContact aus einem Passkey eine Identität macht und wie Adressbücher verschlüsselt sind. Es gibt zwei Abschnitte von [How it works](how-it-works.md) wieder: [Identity: passkeys and the vault](how-it-works.md#identity-passkeys-and-the-vault) und [Encryption: sealed to the reader](how-it-works.md#encryption-sealed-to-the-reader). Maßgeblich ist der englische Text; wer dort etwas ändert, ändert es auch hier.

- [Das Wichtigste in Kürze](#das-wichtigste-in-kürze)
- [Vom Passkey zur Identität](#vom-passkey-zur-identität)
- [Anlegen, wieder öffnen, Wiederherstellungswörter](#anlegen-wieder-öffnen-wiederherstellungswörter)
- [Was wo liegt](#was-wo-liegt)
- [Wer liest was](#wer-liest-was)
- [Ein Siegel im Einzelnen](#ein-siegel-im-einzelnen)
- [Was im Klartext bleibt](#was-im-klartext-bleibt)
- [Grenzen](#grenzen)
- [Begriffe](#begriffe)

## Das Wichtigste in Kürze

- Ein Passkey öffnet einen **Tresor**. Im Tresor liegt eine **Wurzel** von 32 Byte. Aus der Wurzel entsteht die Identität: eine `did:key` (Ed25519) und der zugehörige X25519-Schlüssel.
- Jeder weitere Passkey und die 24 Wiederherstellungswörter öffnen denselben Tresor. Alle schreiben deshalb als dieselbe DID.
- Jedes Dokument in einem Adressbuch ist an den **Besitzer dieses Adressbuchs** versiegelt, egal wer es schreibt. Alice schreibt ihre Karte in Bobs Adressbuch, und nur Bob kann sie lesen.
- Der Schlüssel dafür ist die DID selbst: Ihr X25519-Gegenstück lässt sich aus der DID berechnen. Es gibt kein Schlüsselverzeichnis.
- Relays und Kontakte, die ein Adressbuch als Sicherung mitführen, halten vom Inhalt der Karten nur Chiffrat. Was sie trotzdem sehen, steht [unten](#was-im-klartext-bleibt).

## Vom Passkey zur Identität

```mermaid
flowchart LR
    PK1["Passkey 1<br/>(der erste)"] -- "PRF-Ausgabe" --> S1["Slot 1"]
    PK2["Passkey 2<br/>(Sicherheitsschlüssel, anderes Gerät)"] -- "PRF-Ausgabe" --> S2["Slot 2"]
    W["24 Wiederherstellungswörter<br/>(BIP39, auf Papier)"] -- "BIP39-Seed" --> S3["Slot der Wörter"]
    S1 & S2 & S3 --> VK["Tresorschlüssel"] --> ROOT["Wurzel<br/>= PRF-Ausgabe von Passkey 1<br/>oder die einer vorläufigen Identität"]
    ROOT -- "HKDF 'decontact/identity/v1'" --> DID["Ed25519 did:key<br/>OrbitDB-Identität, signiert Anfragen und Einladungen"]
    DID -- "ihr X25519-Gegenstück" --> X["X25519-Schlüssel<br/>öffnet, was an die DID versiegelt ist"]
```

- **PRF.** Ein Passkey mit der WebAuthn-Erweiterung PRF antwortet auf dieselbe Eingabe immer mit derselben Ausgabe. deContact fragt immer dieselbe Eingabe ab, die für diese Website berechnet wird. Die Ausgabe bleibt im Arbeitsspeicher der Seite; im Klartext wird sie weder gespeichert noch gesendet.
- **Die Wurzel.** Ein neuer Tresor nimmt die PRF-Ausgabe des ersten Passkeys als Wurzel. Dieser Passkey allein bringt auf einem leeren Gerät die Identität zurück, auch wenn kein Tresor-Eintrag gefunden wird. Das Adressbuch kommt danach aus dem Netz: von einem Relay oder von einem Kontakt, der es als Sicherung mitführt. Eine Identität, die nach einem Einladungslink ohne Passkey begann, hat stattdessen eine zufällige Wurzel ([Starting without a passkey](how-it-works.md#starting-without-a-passkey)).
- **Ein Slot je Zugang.** Der Tresorschlüssel ist zufällig. In jedem Slot liegt er versiegelt unter einem Schlüssel, den nur dieser Passkey (oder die Wörter) ableiten kann: HKDF-SHA-256 über die PRF-Ausgabe mit `decontact/vault-slot/v1`, dann AES-GCM-256.
- **Die Identität.** HKDF-SHA-256 über die Wurzel mit `decontact/identity/v1` ergibt den Seed des Ed25519-Schlüssels. Die DID gehört damit keinem einzelnen Passkey.
- **Der X25519-Schlüssel.** Er stammt aus demselben Seed wie der Ed25519-Schlüssel. Jeder Passkey und jedes Gerät hat ihn also. Er liegt als nicht exportierbarer WebCrypto-Schlüssel im Arbeitsspeicher.

## Anlegen, wieder öffnen, Wiederherstellungswörter

Der Ablauf für ein Adressbuch, das auf dem Startbildschirm angelegt wird:

```mermaid
sequenceDiagram
    actor P as Person
    participant A as deContact im Browser
    participant K as Passkey
    participant S as localStorage
    participant R as Relay

    Note over P,R: Ein neues Adressbuch
    P->>A: Neues Adressbuch anlegen
    A->>K: Passkey registrieren (Abfrage 1)
    K-->>A: Credential-ID
    A->>K: PRF-Ausgabe lesen (Abfrage 2)
    K-->>A: PRF-Ausgabe
    Note over A: Wurzel = die PRF-Ausgabe<br/>Tresorschlüssel = zufällig<br/>Wurzel versiegelt unter dem Tresorschlüssel<br/>Tresorschlüssel versiegelt unter dem Slot-Schlüssel,<br/>HKDF der PRF-Ausgabe, 'decontact/vault-slot/v1'
    A->>S: Tresor-Eintrag, nichts Geheimes im Klartext
    Note over A: HKDF der Wurzel, 'decontact/identity/v1'<br/>ergibt die Ed25519 did:key und ihren X25519-Schlüssel,<br/>nur im Arbeitsspeicher
    A->>R: Tresor-Eintrag, in einem Log mit dem Namen der Nachschlage-ID des Slots

    Note over P,R: Wieder öffnen
    P->>A: Mit Passkey entsperren
    A->>K: PRF-Ausgabe lesen (eine Abfrage)
    K-->>A: PRF-Ausgabe
    A->>S: der Tresor-Eintrag
    S-->>A: Eintrag (ein leeres Gerät findet ihn auf dem Relay)
    Note over A: Slot-Schlüssel, dann Tresorschlüssel, dann Wurzel, dann die Identität

    Note over P,R: Wiederherstellungswörter, in den Einstellungen
    A-->>P: 24 BIP39-Wörter, einmal gezeigt, nie gespeichert
    Note over A: BIP39-Seed der Wörter, HKDF 'decontact/vault-slot/words/v1',<br/>dann ein Slot-Schlüssel wie bei einem Passkey:<br/>ein weiterer Slot um denselben Tresorschlüssel
    A->>S: Tresor-Eintrag mit dem Slot der Wörter
    A->>R: der Eintrag, auch unter der Nachschlage-ID der Wörter
```

- **Zwei Abfragen beim Anlegen, eine beim Öffnen.** Das Registrieren und das Lesen der PRF-Ausgabe sind getrennt, weil ein Authenticator beim Registrieren nicht mit PRF antworten muss. Zum Lesen und Schreiben fragt in dieser Sitzung danach nichts mehr den Passkey.
- **Die Nachschlage-ID.** Sie wird aus dem Geheimnis des Slots abgeleitet (`decontact/vault-lookup/v1`). Nur wer den Passkey oder die Wörter hat, kann den Namen des Logs bilden, in dem der Tresor-Eintrag liegt. So findet ein leeres Gerät den Eintrag allein mit dem Passkey.
- **Weitere Passkeys** kommen unter **Einstellungen → Passkeys und Wiederherstellung** dazu: je zwei Abfragen, je ein weiterer Slot.
- **Die Wörter** sind 24 BIP39-Wörter (256 Bit Zufall und eine Prüfsumme). Die App erzeugt sie, eine Person wählt sie nicht. Es gibt einen Satz je Tresor.
- **Eintippen ohne Strenge.** Auf dem Startbildschirm dürfen die Wörter so kommen, wie sie auf dem Papier stehen: eins pro Zeile oder hintereinander, nummeriert oder nicht, groß oder klein, mit Leerzeilen und beliebig vielen Leerzeichen. Jedes Wort darf auf seine ersten vier Buchstaben gekürzt sein, die bei BIP39 jedes Wort eindeutig machen. Das Feld zählt beim Tippen mit (*12 von 24 Wörtern*). Öffnen die Wörter nichts, sagt die App warum: wie viele es sind, welches Wort an welcher Stelle keins ist und welches wohl gemeint war, oder dass 24 Wörter nicht zusammenpassen (die Prüfsumme: eins falsch abgeschrieben oder zwei vertauscht).
- **Unter jeder Nachschlage-ID veröffentlicht.** Die Nachschlage-IDs aller Slots stehen versiegelt im Tresor, neben der Wurzel. Mit welchem Slot der Tresor auch geöffnet wurde: Jede Sitzung veröffentlicht den Eintrag unter der ID jedes Slots, auch unter der der Wörter. Die kann sonst nur die Sitzung ausrechnen, in der die Wörter angelegt wurden, und ein später hinzugekommenes Relay bekäme sie nie. Finden die Wörter keinen Eintrag, sagt die App das und nennt Tresordatei und Geräte-Link. Ob ein Relay Adressbuch und Tresor hält, steht unter **Einstellungen → Passkeys und Wiederherstellung**.

## Was wo liegt

| Ort | Was dort liegt | Geheim? |
|---|---|---|
| Arbeitsspeicher der Seite | Tresorschlüssel, Wurzel, Schlüssel der Identität, X25519-Schlüssel | ja, bis die Seite geschlossen wird |
| `localStorage` (`decontact.vaults.v1`) | der Tresor-Eintrag: die Wurzel versiegelt unter dem Tresorschlüssel, je Slot der Tresorschlüssel versiegelt, dazu Credential-ID und Name jedes Slots | nein, öffentliches JSON |
| IndexedDB | die Einträge der Adressbücher, die Karten darin versiegelt | Chiffrat |
| Relay | der Tresor-Eintrag, in einem Log je Slot, und die Adressbücher. Eine Sitzung schreibt den Eintrag in die Logs der Slots, die sie kennt: den, der sie geöffnet hat, und die in ihr angelegten | wie oben: nichts im Klartext außer dem, was [unten](#was-im-klartext-bleibt) steht |
| Papier | die Wiederherstellungswörter | ja |

Die E2E-Tests durchsuchen `localStorage`, `sessionStorage` und IndexedDB nach Wurzel, Schlüssel der Identität, X25519-Schlüssel und Tresorschlüssel.

## Wer liest was

Nur der Besitzer eines Adressbuchs liest es. Bob schreibt seine Karte in Alices Adressbuch, aber Alices Karte liest er in **seinem eigenen** Adressbuch, wo sie sie hineingeschrieben hat.

| In Alices Adressbuch | Geschrieben von | Versiegelt an | Gelesen von |
|---|---|---|---|
| ihre eigene Karte, Platzhalter, die Adressbücher, in die sie eingeladen wurde | Alice | Alice | Alices Geräte |
| Bobs Karte (`contact:<die DID, die Bob in ihrem Adressbuch hat>`, mit Alices Einladung) | Bob | Alice | Alices Geräte |
| das ganze Log | | | Relay und Kontakte führen es als Sicherung mit: Chiffrat |

Jede der beiden hat eine Kopie der Karte des anderen im eigenen Adressbuch, an sich selbst versiegelt. Nichts ist an zwei Leser versiegelt: Alices Karte für Bob ist ein eigenes Dokument in Bobs Adressbuch, mit dem, was Bobs Kreis zeigt.

```mermaid
flowchart LR
    AK["X25519-Schlüssel von Alices DID"]
    BK["X25519-Schlüssel von Bobs DID"]
    subgraph AB["Alices Adressbuch"]
        A1["Alices Karte<br/>geschrieben von Alice"]
        A2["Bobs Karte<br/>geschrieben von Bob"]
    end
    subgraph BB["Bobs Adressbuch"]
        B1["Alices Karte<br/>geschrieben von Alice"]
        B2["Bobs Karte<br/>geschrieben von Bob"]
    end
    AK -. "versiegelt an" .-> A1
    AK -. "versiegelt an" .-> A2
    BK -. "versiegelt an" .-> B1
    BK -. "versiegelt an" .-> B2
    A1 -- "Alice schreibt ihre Karte für Bob" --> B1
    B2 -- "Bob schreibt seine Karte für Alice" --> A2
```

**Bobs DID ist der öffentliche Schlüssel.** Eine `did:key` ist ein Ed25519-Schlüssel. Ihr X25519-Gegenstück ist der Schlüssel für die Schlüsselvereinbarung, den die did:key-Methode dafür festlegt (bei libsodium `crypto_sign_ed25519_pk_to_curve25519`). Jeder berechnet es allein aus der DID. Deshalb gibt es kein Schlüsselverzeichnis, nichts, was vor der ersten Anfrage nachgeschlagen werden müsste, und keinen Schlüssel, den jemand unter einer fremden DID eintragen könnte.

Auch eine **Anfrage** ist versiegelt, an ihren Empfänger. Darin liegen die signierte Anfrage und der Name des Absenders, weil der Empfänger das Adressbuch des Absenders nicht lesen kann.

## Ein Siegel im Einzelnen

So macht es `seal` in [`sealing.js`](../src/lib/encryption/sealing.js):

```mermaid
flowchart TD
    DID["did:key des Lesers<br/>ein öffentlicher Ed25519-Schlüssel"] -- "ihr X25519-Gegenstück" --> RPK["öffentlicher X25519-Schlüssel<br/>des Lesers"]
    EPH["ein frisches X25519-Schlüsselpaar<br/>nur für dieses Siegel"] --> DH["gemeinsames Geheimnis"]
    RPK --> DH
    DH -- "HKDF-SHA256<br/>Salt: beide öffentlichen Schlüssel<br/>Info: decontact/seal/v1" --> KEY["AES-GCM-256-Schlüssel"]
    CTX["der Kontext, als Zusatzdaten:<br/>Besitzer des Adressbuchs und _id des Dokuments,<br/>oder der Empfänger der Anfrage"] --> SEAL
    KEY -- "eine frische Nonce" --> SEAL["das Siegel: v, epk, ct<br/>epk: der frische öffentliche Schlüssel<br/>ct: Nonce und Chiffrat"]
```

- **Jedes Siegel hat einen eigenen Schlüssel.** Das frische Schlüsselpaar wird nach dem Versiegeln verworfen. Der Schreiber kann sein eigenes Siegel danach nicht mehr öffnen.
- **Der Kontext bindet das Siegel an seinen Ort.** Die Zusatzdaten nennen, was versiegelt wurde und wohin es gehört. Ein Siegel, das in ein anderes Adressbuch oder unter eine andere `_id` verschoben wird, öffnet sich dort nicht.
- **Öffnen** kann nur, wer den privaten X25519-Schlüssel der DID hat: der Besitzer des Adressbuchs, auf jedem seiner Geräte.

## Was im Klartext bleibt

Ein Dokument behält im Klartext, was der [Zugriffskontroller](how-it-works.md#who-may-write-into-an-address-book) prüft:

- immer die `_id`, bei der Karte eines Kontakts also `contact:<DID>`;
- bei der Karte eines Kontakts außerdem `owner` (dieselbe DID) und `invitation` (die Unterschrift des Besitzers für sie).

Diese DID ist nicht die des Kontakts, sondern eine, die er nur in diesem einen Adressbuch hat ([unten](#eine-did-pro-beziehung)).

Alles andere liegt in `sealed`: Namen, Adresse, E-Mail, Telefon, Profile, Foto und die Adresse des eigenen Adressbuchs des Schreibers.

Ein Relay sieht also, **wie viele** Karten ein Adressbuch hat, jede unter einer DID, die in keinem anderen Adressbuch vorkommt, und kann prüfen, ob diese DID dort schreiben darf. Wessen Karten es sind, sieht es nicht. Es sieht auch, dass der Besitzer eine Einladung widerrufen hat, aber nicht mehr wessen: Die `_id` des Widerrufs (`revoked:<Name>`) ist ein Name, den nur der Besitzer und dieser Kontakt errechnen können, jeder aus dem eigenen Schlüssel und der DID des anderen ([#273](https://github.com/NiKrause/deContact/issues/273)). Beim Entfernen löscht der Besitzer auch die Karte, also `contact:<DID>`: Auch diese DID sagt nicht, wer entfernt wurde. Nur Karten und Widerrufe aus älteren Versionen nennen noch die DID des Kontakts (`contact:<seine DID>`, `revoked:<seine DID>`). Dazu kommt, was jeder OrbitDB-Eintrag trägt: wer ihn geschrieben und signiert hat, und in welcher Reihenfolge. Den Inhalt einer Karte sieht es nicht. OrbitDBs eigene Verschlüsselung (`encryption.data`) wird nicht verwendet: Sie versiegelt den ganzen Eintrag, und ein Relay ohne Schlüssel sähe weder Schlüssel noch Besitzer noch Einladung und würde jede Karte eines Kontakts ablehnen.

## Eine DID pro Beziehung

Früher lag Bobs Karte in Alices Adressbuch unter Bobs eigener DID. Wer eine Kopie ihres Adressbuchs hielt (ein Relay, jeder ihrer Kontakte), las daraus, wer ihre Kontakte sind, und fand Bob in jedem anderen Adressbuch wieder. Seit [#273](https://github.com/NiKrause/deContact/issues/273) schreibt Bob in Alices Adressbuch unter einer DID, die er nur dort hat ([`pairwise.js`](../src/lib/identity/pairwise.js)).

- **Beide errechnen sie, nichts wird dafür verschickt oder gespeichert.** Bobs Schlüssel und Alices DID ergeben dasselbe X25519-Geheimnis wie ihr Schlüssel und seine DID. Daraus leitet HKDF-SHA256 mit beiden öffentlichen Schlüsseln, dem Wort *pairwise*, der DID der Besitzerin und der DID des Schreibers 32 Bytes ab, und daraus einen Ed25519-Schlüssel mit seiner `did:key`. Die DID, die Alice in Bobs Adressbuch hat, ist eine andere. Niemand sonst kann eine der beiden errechnen oder eine Vermutung prüfen.
- **Die Karte.** `_id`, `owner`, Alices Einladung und die Signatur des Eintrags gehören alle zu dieser DID. Wer Bob ist, steht im versiegelten Teil (`person`). Alices App nimmt die Karte nur dann als Bobs, wenn die DID die ist, die sie selbst für ihn errechnet.
- **Zugriffskontroller und Relays sind unverändert.** Für sie ist es ein Kontakt mit einer DID und einer Einladung dafür.
- **Ältere Apps.** Eine App von vor #273 erwartet die Einladung für ihre eigene DID. Die neue Schreibweise gilt deshalb nur, wenn die andere App gesagt hat, dass sie sie kann (`&v=2` am Ende von Einladungslink und Kontaktadresse, `pairwise: true` in einer Anfrage). Bestehende Kontakte ziehen um, sobald beide Apps es können: Alices Karte in Bobs Adressbuch trägt versiegelt ihre Einladung für die DID, die er in ihrem Adressbuch hat; seine App schreibt seine Karte dort neu und löscht die alte, und umgekehrt ([`moves.js`](../src/lib/network/moves.js)). Die alten Einträge bleiben in der Geschichte des Adressbuchs stehen, wie jeder Eintrag ([#85](https://github.com/NiKrause/deContact/issues/85)): Der Umzug betrifft, was von da an geschrieben wird.
- **Was es nicht verbirgt.** Die Adresse eines Adressbuchs folgt aus der DID seines Besitzers, und Bobs eigenes Adressbuch signiert Bob selbst. Ein Relay sieht, welche Geräte ein Adressbuch holen und bringen (Peer-ID, IP-Adresse). Und einem [Relay, das nur einen Kreis hält](relays.md#who-a-relay-keeps-address-books-for), sagt die App einer Person, wer ihre Kontakte sind, aber nur, wenn die Person es als ihr eigenes Relay eingetragen hat.

Ausführlich: [How it works](how-it-works.md#a-did-for-one-book-alone).

## Grenzen

- **Ein entfernter Passkey widerruft nichts.** Er wird auf diesem Gerät abgelehnt, hat die Wurzel aber gesehen.
- **Alte Wiederherstellungswörter öffnen alte Kopien.** Neue Wörter nehmen den Slot der alten aus dem Tresor. Tresorschlüssel und Wurzel bleiben aber gleich, und eine ältere Kopie des Eintrags, wie Relays und andere Geräte sie halten können, öffnet sich weiter mit den alten Wörtern. Alte Wörter sind deshalb zu vernichten.
- **Ohne PRF kein Tresor.** Ein Passkey, der ohne PRF-Ausgabe antwortet, kann kein Adressbuch öffnen.
- **Eine Identität, die ohne Passkey begann,** hat eine zufällige Wurzel. Auf einem leeren Gerät braucht sie den Tresor-Eintrag: vom Relay, über einen Geräte-Link oder aus einer Tresordatei. Der Passkey allein genügt dort nicht.
- **Was jemand schon bekommen hat, bleibt bei ihm.** Ein Adressbuch ist ein Log, an das nur angefügt wird. Wird eine Karte entfernt oder durch eine knappere ersetzt, kommt ein neuer Eintrag dazu; die älteren Fassungen bleiben im Log, bei ihm und auf Relays, und er kann sie weiter öffnen. Wirkliches Löschen ist offen ([#177](https://github.com/NiKrause/deContact/issues/177)).
- **Wer mit wem verbunden ist, ist für Relays sichtbar** (siehe [oben](#was-im-klartext-bleibt)), der Inhalt nicht.

## Begriffe

| Deutsch | Im Code und im englischen Text | Bedeutung |
|---|---|---|
| Tresor | vault | hält die Wurzel, versiegelt unter dem Tresorschlüssel |
| Tresor-Eintrag | vault record | das öffentliche JSON mit der versiegelten Wurzel und den Slots |
| Wurzel | root | 32 Byte, aus denen die Identität abgeleitet wird |
| Slot | slot | ein Zugang zum Tresor: ein Passkey oder die Wörter |
| Nachschlage-ID | lookup id | der Name, unter dem ein Slot seinen Tresor-Eintrag im Netz findet |
| Wiederherstellungswörter | recovery words | 24 BIP39-Wörter, ein Slot wie ein Passkey |
| Siegel | seal | ein an einen Leser verschlüsseltes Dokument |
| Geräte-Link, Tresordatei | device link, vault file | zwei Wege, den Tresor-Eintrag ohne Relay auf ein Gerät zu bringen |
