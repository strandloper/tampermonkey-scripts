// ==UserScript==
// @name         Flickr Search No Ad Rows
// @namespace    https://example.local/flickr-search-no-ad-rows
// @version      1.0
// @description  Stops Flickr reserving full-width advert rows in search results and tag pages, so no blank gaps are left where an ad blocker hides them.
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
    // Where the gaps come from
    // ---------------------------------------------------------------
    // Tag pages (/photos/<user-slug>/tags/<tag>/) are Flickr search
    // results (search-photos-everyone-view). For free accounts that view
    // turns on "static views" in its justified photo layout:
    //     staticViewsConfig = { includeStaticViews: true, isFullRow: true,
    //         staticViewsQueueLength: 5, fullRowMinHeight: 260,
    //         staticViewsName: "photo-list-revenue-item-view" }
    // That reserves up to five full-width advert rows among the photos.
    // The tiles are positioned absolutely from the computed layout, so
    // hiding the advert with CSS (as an ad blocker does) leaves its row
    // empty. A gap can only be avoided by not reserving the row at all.
    //
    // The view only turns this on when
    //     appContext.gettyHelper.canShowWidgetType("searchPage")
    // returns true, among other checks. Making that one call return false
    // means the layout never reserves the rows. Flickr's app stores its
    // context as window.appContext, and the Getty helper is created with
    // it, so catching that assignment lets the script patch the helper
    // before any search view is built. Other widget types (and every other
    // use of the helper) are passed through unchanged.
    //
    // @match covers the whole site because Flickr is a single-page app:
    // the patch has to be in place on whatever page the tab first loaded.
    const WIDGET_TYPE = 'searchPage';
    const PATCHED = '__tmSearchNoAdRows';

    function patchAppContext(appContext) {
        const helper = appContext && appContext.gettyHelper;
        if (!helper || typeof helper.canShowWidgetType !== 'function' || helper[PATCHED]) return;

        const original = helper.canShowWidgetType;
        helper.canShowWidgetType = function (type) {
            if (type === WIDGET_TYPE) return false;
            return original.apply(this, arguments);
        };
        helper[PATCHED] = true;
    }

    // Same trap pattern the other Flickr scripts here use for YUI_config:
    // catch the assignment, patch the value, then turn it back into a plain
    // property. If another script has already trapped window.appContext,
    // hand the value on to its trap rather than replacing it.
    function trapAppContext() {
        const previous = Object.getOwnPropertyDescriptor(window, 'appContext');

        if (previous && 'value' in previous) {
            // Already assigned (the script ran late). Search views built
            // from now on still see the patch.
            patchAppContext(previous.value);
            return;
        }

        Object.defineProperty(window, 'appContext', {
            configurable: true,
            enumerable: true,
            get() {
                return previous && previous.get ? previous.get.call(window) : undefined;
            },
            set(value) {
                patchAppContext(value);
                if (previous && previous.set) {
                    // Put the earlier trap back and let it take the value.
                    Object.defineProperty(window, 'appContext', previous);
                    window.appContext = value;
                } else {
                    Object.defineProperty(window, 'appContext', {
                        configurable: true,
                        enumerable: true,
                        writable: true,
                        value
                    });
                }
            }
        });
    }

    trapAppContext();
})();
