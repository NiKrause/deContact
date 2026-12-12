# deContact: notes for agents and contributors

## Where deContact is developed

- deContact is developed in **NiKrause/deContact** only: every change, branch and pull request
  goes here.
- **Le-Space/kontakte** is a fork that serves the instance Le Space Kontakte
  (`instances/le-space-kontakte.json`, kontakte.le-space.de). It is a mirror of this
  repository's `main`: never commit, push or open a pull request there. Its own settings are
  repository settings and secrets, not files. `.github/workflows/sync-fork.yml` brings it up to
  date every hour, and `aleph.yml` publishes it after its tests.
- What an instance needs (its name, operator, domain, passkey domain, where it is served) goes
  into `instances/` here, so that every fork runs the same files
  (`docs/run-your-own-instance.md`).
