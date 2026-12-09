// Node only: import this first, before anything that reads src/lib/instance.js (a script
// outside Vite): it hands the instance over as VITE_INSTANCE (load.js).
import { handInstance } from './load.js';

handInstance();
