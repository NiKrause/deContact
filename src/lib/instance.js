/**
 * The instance this build is (instance-config.js, docs/run-your-own-instance.md): its name,
 * address, colours and operator. vite.config.js reads instances/<INSTANCE>.json and hands it
 * over as VITE_INSTANCE; a script outside Vite gets it from instances/load.js.
 */
// Vite's in the app and in the unit tests; the environment's in a script outside Vite
// (instances/load.js handInstance: playwright.config.js, scripts/*)
const handed = import.meta.env?.VITE_INSTANCE ?? globalThis.process?.env?.VITE_INSTANCE;
if (!handed) throw new Error('no instance: build with Vite, or import instances/hand.js first');

/** @type {import('./instance-config.js').Instance} */
export const INSTANCE = Object.freeze(JSON.parse(handed));

/** the name people see: "deContact", "P2P-Kontakt", "Le Space Kontakte" */
export const APP_NAME = INSTANCE.name;
