// ==UserScript==
// @name         Flickr No Photo Nav Ads
// @namespace    https://example.local/flickr-no-photo-nav-ads
// @version      1.0
// @description  Stops Flickr inserting an advert "photo" between photos when you step through them with the arrow keys or the < > buttons.
// @author       you
// @match        https://www.flickr.com/*
// @match        https://flickr.com/*
// @grant        none
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
    'use strict';

    // ---------------------------------------------------------------
    // How Flickr decides to show the ad
    // ---------------------------------------------------------------
    // The ad isn't a separate page. When you step to the next or previous
    // photo, Flickr's ad manager (the "moola-manager" module) may show an
    // advert in the photo well instead. It then locks the arrow keys and
    // the < > buttons for a few seconds. It does this once an "adCounter"
    // cookie, which goes up by one per photo viewed, reaches
    //     YUI_config.flickr.moola.threshold[<referrer>].initial
    // (for the first ad) or .subsequent (after that). <referrer> is
    // "default", "seo" or "facebook" (the defaults are 3, then every 5).
    // Flickr reads that value again on every step, so setting every
    // threshold out of reach means the ad is never inserted. That is
    // better than detecting the ad and moving on: you never land on it,
    // and the key lock never starts.
    //
    // @match has to cover the whole site: Flickr is a single-page app, so
    // the config has to be patched on whatever page the tab first loaded.
    const NEVER = Number.MAX_SAFE_INTEGER;

    // A Proxy rather than editing each key, so a referrer missing from
    // the config is covered too. Without a matching key, Flickr would
    // fall back to a threshold of 100 rather than never.
    function patchThresholds(config) {
        const moola = config && config.flickr && config.flickr.moola;
        if (!moola || !moola.threshold || moola.threshold.__tmNoNavAds) return;

        moola.threshold = new Proxy(moola.threshold, {
            get(target, key) {
                if (key === '__tmNoNavAds') return true;
                if (typeof key !== 'string') return Reflect.get(target, key);
                return { initial: NEVER, subsequent: NEVER };
            }
        });
    }

    // An inline script assigns window.YUI_config during parsing, before
    // Flickr's app reads it. Catch that assignment and patch the value.
    //
    // Other scripts here (flickr-photo-page-pro-layout) set the same kind
    // of trap. Whichever runs second must hand the value on to the
    // first's trap rather than replace it, or the first one's patch is
    // silently lost.
    function patchConfig() {
        const previous = Object.getOwnPropertyDescriptor(window, 'YUI_config');

        if (previous && 'value' in previous) {
            // Already assigned (the script ran late). YUI may not have
            // read it yet, so patching it now is still worth doing.
            patchThresholds(previous.value);
            return;
        }

        Object.defineProperty(window, 'YUI_config', {
            configurable: true,
            enumerable: true,
            get() {
                return previous && previous.get ? previous.get.call(window) : undefined;
            },
            set(value) {
                patchThresholds(value);
                if (previous && previous.set) {
                    // Put the earlier trap back and let it take the value.
                    Object.defineProperty(window, 'YUI_config', previous);
                    window.YUI_config = value;
                } else {
                    Object.defineProperty(window, 'YUI_config', {
                        configurable: true,
                        enumerable: true,
                        writable: true,
                        value
                    });
                }
            }
        });
    }

    patchConfig();
})();
