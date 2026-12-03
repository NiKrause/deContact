import { readable } from 'svelte/store'
import { browser } from '$app/environment';

/** the place the address names: "/onboarding" of #/onboarding/<did>?…, "/designs" of #/designs?k=… */
function getHash () {
    if(browser){
        // without what follows a "?": a place may have a query and nothing between the two
        const hashWithDID = location.hash.replace(/^#/, '').split('?')[0]
        if(hashWithDID.length<2) return ""
        return hashWithDID.indexOf('/',1)!==-1?hashWithDID.substring(0,hashWithDID.indexOf('/',1)):hashWithDID
    }
}

function getDID () {
    if(browser){
        const hashWithDID = location.hash.replace(/^#/, '')
        if(hashWithDID.length<2) return ""
        const segment = hashWithDID.split("/")[2] // #/onboarding/<did>?...
        if (segment === undefined) return ""
        return segment.indexOf("?") !== -1 ? segment.substring(0, segment.indexOf("?")) : segment
    }
}

/** the part of a place's address after its name: #/settings/circles → "circles" (#110) */
function getSubpage () {
    if(browser){
        const path = location.hash.replace(/^#/, '').split('?')[0]
        return path.split('/')[2] ?? ''
    }
}

function getQuery(){
    if(browser) {
        const hashWithQueryParam = location.hash.replace(/^#/, '')
        return hashWithQueryParam.indexOf('?') !== -1 ? hashWithQueryParam.substring(hashWithQueryParam.indexOf('?') + 1, hashWithQueryParam.length) : undefined
    }
}

// Each store reads the address again when it is subscribed to: the hash may have changed
// while nobody listened, e.g. when the app itself opens a scanned invitation link.
export const hash = new readable(getHash(), set => {
    function setHash () {
        set(getHash())
    }

    setHash()
    window.addEventListener('hashchange', setHash)
    return () => window.removeEventListener('hashchange', setHash)
})

export const query = new readable(getQuery(), set => {
    function setQuery () {
        set(getQuery())
    }

    setQuery()
    window.addEventListener('hashchange', setQuery)
    return () => window.removeEventListener('hashchange', setQuery)
})

export const subpage = new readable(getSubpage(), set => {
    function setSubpage () {
        set(getSubpage())
    }

    setSubpage()
    window.addEventListener('hashchange', setSubpage)
    return () => window.removeEventListener('hashchange', setSubpage)
})

export const did = new readable(getDID(), set => {
    function setDID () {
        set(getDID())
    }

    setDID()
    window.addEventListener('hashchange', setDID)
    return () => window.removeEventListener('hashchange', setDID)
})

