/**
 * The instance this build is (instance-config.js, docs/run-your-own-instance.md): its name,
 * address, colours and operator. vite.config.js reads instances/<INSTANCE>.json and hands it
 * over as VITE_INSTANCE; without it (a script outside Vite) deContact's own.
 */
import deContact from '../../instances/decontact.json';
import known from '../../instances/known.json';
import { instanceOf } from './instance-config.js';

const handed = import.meta.env?.VITE_INSTANCE;

/** @type {import('./instance-config.js').Instance} */
export const INSTANCE = handed ? Object.freeze(JSON.parse(handed)) : instanceOf(deContact, known);

/** the name people see: "deContact", "P2P-Kontakt", "Le Space Kontakte" */
export const APP_NAME = INSTANCE.name;
