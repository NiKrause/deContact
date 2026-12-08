// The catalogues as this instance shows them (lib/instance.js): its name where they say
// "deContact". Everything that shows a text reads them from here.
import { APP_NAME } from '../instance.js';
import { branded } from '../instance-config.js';
import de from './de.js';
import en from './en.js';

/** @type {{ en: typeof en, de: typeof de }} */
export const CATALOGUES_BRANDED = { en: branded(en, APP_NAME), de: branded(de, APP_NAME) };
