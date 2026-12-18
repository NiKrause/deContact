/**
 * The sections of Settings (#110), each at an address of its own (#/settings/circles), and
 * the line each shows in the list of Settings: where each stands, so the list says it before
 * a section is opened. Pure: what to show comes in, the words come from the catalogue's `t`.
 */
import { circleName } from '#lib/card/circles.js'
import { summaryOf, summaryText } from '#lib/network/peer-list.js'

/** in the order of the list */
export const SECTIONS = /** @type {const} */ (['appearance', 'security', 'circles', 'apps', 'forms', 'network', 'developer'])

/** what a wide screen shows beside the list before a section is chosen */
export const FIRST_SECTION = SECTIONS[0]

/**
 * The section an address names, or undefined for the list itself (#/settings) and for a name
 * that is no section (an old or mistyped link shows the list).
 * @param {string | undefined} subpage what follows #/settings/
 */
export function sectionOf(subpage) {
    return SECTIONS.includes(/** @type {any} */ (subpage)) ? /** @type {typeof SECTIONS[number]} */ (subpage) : undefined
}

/**
 * The line under each section in the list.
 * @param {{
 *   theme: string,
 *   accent: string,
 *   session?: { temporary?: boolean, slots?: { words?: boolean }[] } | null,
 *   circles: { circles: { id: string, name?: string }[], defaultCircle: string },
 *   peers: ReturnType<typeof import('#lib/network/peer-list.js').peerListOf>,
 *   webRTC: boolean,
 *   apps?: number,
 *   forms?: { templates: number, open: number }
 * }} state
 * @param {(key: string, values?: Record<string, any>) => string} t
 * @returns {Record<typeof SECTIONS[number], { text: string, attention?: boolean }>}
 */
export function sectionStates(state, t) {
    const slots = state.session?.slots ?? []
    const passkeys = slots.filter((slot) => !slot.words).length
    const words = slots.some((slot) => slot.words)
    const forNewCodes = state.circles.circles.find((circle) => circle.id === state.circles.defaultCircle)
    return {
        appearance: {
            text: t('settings.state.appearance', {
                theme: t(`settings.state.theme.${state.theme}`),
                accent: t(`accent.${state.accent}`)
            })
        },
        // a temporary identity (#97) is not kept anywhere yet: the one line that asks for something
        security: state.session?.temporary
            ? { text: t('settings.state.notSecured'), attention: true }
            : {
                  text: t('settings.state.security', {
                      passkeys: t('settings.state.passkeys', { count: passkeys }),
                      words: t(words ? 'settings.state.words' : 'settings.state.noWords')
                  })
              },
        circles: {
            text: t('settings.state.circles', {
                circles: t('settings.state.circleCount', { count: state.circles.circles.length }),
                newCodes: forNewCodes ? circleName(t, forNewCodes) : t('settings.state.wholeCard')
            })
        },
        // the apps paired with this address book on this device (lib/apps)
        apps: { text: state.apps ? t('settings.state.apps', { count: state.apps }) : t('settings.state.noApps') },
        // the form templates of this address book, and its links that are open (lib/forms)
        forms: {
            text: t('settings.state.forms', {
                templates: t('settings.state.formTemplates', { count: state.forms?.templates ?? 0 }),
                open: state.forms?.open ? t('settings.state.openLinks', { count: state.forms.open }) : t('settings.state.noOpenLinks')
            })
        },
        network: {
            text: t('settings.state.network', {
                peers: summaryText(summaryOf(state.peers), t),
                webrtc: t(state.webRTC ? 'settings.state.webrtcOn' : 'settings.state.webrtcOff')
            })
        },
        developer: { text: t('settings.state.developer') }
    }
}
