/**
 * Whether this device accepted the terms of use as they are now (legal.js), for the views: the
 * first screen and the invitation form ask until it has. Kept in deviceStorage, so a temporary
 * identity holds it in memory until a passkey secures it (held-storage.js).
 */
import { deviceStorage } from '../identity/held-storage.js'
import { termsStore } from './legal.js'

export const termsAccepted = termsStore(deviceStorage)
