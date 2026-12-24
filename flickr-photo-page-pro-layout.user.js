// ==UserScript==
// @name         Flickr Photo Page Pro Layout
// @namespace    https://example.local/flickr-photo-page-pro-layout
// @version      1.1
// @description  Restores the Pro-style photo page layout for free accounts: no side panel, photo centred across the full width, details and then comments beneath it.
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
    // How Flickr builds the free-account photo page
    // ---------------------------------------------------------------
    // The Pro-style layout is already in the DOM. Below the photo, Flickr
    // renders a second, fully live copy of the attribution, title and
    // description, stats, date and EXIF/map views, each tagged
    // ".photopage-sidebar". With the side panel on, its CSS hides those
    // copies and shows the ".photo-page-sidebar-view" panel instead. Below
    // 1080px wide Flickr reverses this itself with a media query. So this
    // script only has to apply that same switch at every width, with CSS
    // alone. No nodes are moved, so Flickr's own handlers (notes, zoom,
    // fave, comments, editing, albums/groups) work as usual.
    //
    // Pro viewers get no side panel at all, so every rule is scoped to a
    // photo page that has one. Everywhere else the style matches nothing.
    // @match has to cover the whole site, not just photo pages: Flickr
    // is a single-page app, so the script must already be loaded on the
    // photostream, album, group or search page you click through from.
    const STYLE_ID = 'flickr-photo-page-pro-layout-style';

    const PAGE = '.photo-page-scrappy-view:has(> .photo-content-upper-container > .photo-page-sidebar-view)';

    // Flickr's stylesheets are all inside "@layer flickr", and unlayered
    // rules beat layered ones whatever their specificity, so none of
    // these need !important. Each one mirrors a rule Flickr applies
    // itself in its "max-width: 1080px" media query.
    const CSS = `
        ${PAGE} .photo-page-sidebar-view {
            display: none;
        }
        ${PAGE} .sub-photo-left-view > .attribution-view.photopage-sidebar {
            display: flex;
        }
        ${PAGE} .sub-photo-title-desc-view.photopage-sidebar,
        ${PAGE} .sub-photo-right-view .sub-photo-right-row1.photopage-sidebar,
        ${PAGE} .sub-photo-right-view .photo-charm-exif-scrappy-view.photopage-sidebar {
            display: block;
        }
    `;

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;

        // Runs at document-start so the panel never flashes up. That
        // early, document.head may not exist yet, but documentElement does.
        (document.head || document.documentElement).appendChild(style);
    }

    // ---------------------------------------------------------------
    // Photo sizing
    // ---------------------------------------------------------------
    // CSS alone centres the photo but leaves it too small. Flickr doesn't
    // measure the photo well: it sizes the image as the viewport width
    // minus a fixed sidebar width (YUI_config.flickr.photopage.sidebarWidth,
    // 336px) whenever the viewer is shown the panel. Setting that value
    // to 0 before Flickr's app starts lets the photo use the freed width.
    // This changes a number, not the DOM. Pro viewers never use the value,
    // so it makes no difference to them.
    function zeroSidebarWidth(config) {
        const photopage = config && config.flickr && config.flickr.photopage;
        if (photopage && typeof photopage.sidebarWidth === 'number') {
            photopage.sidebarWidth = 0;
        }
    }

    // An inline script assigns window.YUI_config during parsing, before
    // Flickr's app reads it. Catch that assignment and patch the value.
    //
    // Other scripts here (flickr-no-photo-nav-ads) set the same kind of
    // trap. Whichever runs second must hand the value on to the first's
    // trap rather than replace it, or the first one's patch is silently
    // lost.
    function patchConfig() {
        const previous = Object.getOwnPropertyDescriptor(window, 'YUI_config');

        if (previous && 'value' in previous) {
            // Already assigned (the script ran late). YUI may not have
            // copied it yet, so patching it now is still worth doing.
            zeroSidebarWidth(previous.value);
            return;
        }

        Object.defineProperty(window, 'YUI_config', {
            configurable: true,
            enumerable: true,
            get() {
                return previous && previous.get ? previous.get.call(window) : undefined;
            },
            set(value) {
                zeroSidebarWidth(value);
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

    // On a full page load, an inline script sizes the photo before the
    // app starts, with "width - 336" hard-coded in it. Flickr only
    // re-sizes the photo on a window resize (SPA navigation renders it
    // afresh from the patched config), so send it a few resize events
    // once the page has loaded. The later ones cover the app finishing
    // its setup after the load event. Each one does what an actual
    // window resize does.
    const RESIZE_NUDGE_DELAYS_MS = [0, 1000, 3000];

    function nudgeResize() {
        if (!document.querySelector(PAGE)) return;
        window.dispatchEvent(new Event('resize'));
    }

    function scheduleResizeNudges() {
        window.addEventListener('load', () => {
            for (const delay of RESIZE_NUDGE_DELAYS_MS) {
                setTimeout(nudgeResize, delay);
            }
        }, { once: true });
    }

    patchConfig();
    injectStyle();
    scheduleResizeNudges();
})();
