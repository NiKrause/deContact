// Node only: the instance a build or a script outside Vite is (docs/run-your-own-instance.md).
// INSTANCE names a file in instances/ (`INSTANCE=p2p-kontakt`) or a JSON file elsewhere;
// deContact's own unless told. It is handed over as VITE_INSTANCE, which src/lib/instance.js
// reads: Vite puts it into the app, Playwright's workers and the scripts find it in their
// environment. Read with fs, as Node imports JSON only with an import attribute, which the
// linter cannot parse yet.
import { readFileSync } from 'node:fs';
import { instanceOf } from '../src/lib/instance-config.js';

/** the instance INSTANCE names, checked (instance-config.js) */
export function loadInstance(name = process.env.INSTANCE) {
	const file = name ? (name.endsWith('.json') ? name : `./instances/${name}.json`) : './instances/decontact.json';
	const settings = JSON.parse(readFileSync(new URL(file, `file://${process.cwd()}/`), 'utf8'));
	const known = JSON.parse(readFileSync(new URL('./known.json', import.meta.url), 'utf8'));
	return instanceOf(settings, [...known, ...(settings.knownInstances ?? [])]);
}

/** the instance, handed over as VITE_INSTANCE unless that is set already */
export function handInstance() {
	const instance = process.env.VITE_INSTANCE ? JSON.parse(process.env.VITE_INSTANCE) : loadInstance();
	process.env.VITE_INSTANCE ||= JSON.stringify(instance);
	return instance;
}
