// The catalogues as this instance shows them (lib/instance.js): its name where they say
// "deContact". Everything that shows a text reads them from here.
import { APP_NAME } from '../instance.js';
import { branded } from '../instance-config.js';
import de from './de.js';
import en from './en.js';
import es from './es.js';
import fr from './fr.js';
import it from './it.js';

/** @type {{ en: typeof en, de: typeof de, es: typeof es, fr: typeof fr, it: typeof it }} */
export const CATALOGUES_BRANDED = {
	en: branded(en, APP_NAME),
	de: branded(de, APP_NAME),
	es: branded(es, APP_NAME),
	fr: branded(fr, APP_NAME),
	it: branded(it, APP_NAME)
};
