// ==UserScript==
// @name         Flickr Hide Nav Ad Banner
// @namespace    https://example.local/flickr-hide-nav-ad-banner
// @version      1.0
// @description  Removes the advert banner ("Upgrade to Flickr Pro to hide these ads") Flickr shows above the navigation bar for free accounts, and the space reserved for it.
// @author       you
// @match        https://www.flickr.com/*
// @match        https://flickr.com/*
// @grant        none
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
    'use strict';

    const STYLE_ID = 'flickr-hide-nav-ad-banner-style';

    // Hiding the banner is only half the job. While a [data-skybox] element
    // is in the DOM, hidden or not, Flickr's CSS sets --global-nav-ad-height
    // to 110px (70px on mobile). The sticky navigation bar uses that as its
    // "top", and other page offsets are calculated from it, so the bar would
    // still float 110px down the window when scrolling. Flickr sets the
    // variable both on :root and on every sibling after the banner, so both
    // are reset to 0px, the value it has when there is no banner.
    // !important beats Flickr's very high-specificity selectors.
    const CSS = `
        .nav-ad-container { display: none !important; }
        :root, [data-skybox], [data-skybox] ~ * { --global-nav-ad-height: 0px !important; }
    `;

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;

        // Runs at document-start so the rules are in place before the page
        // paints. That early, document.head may not exist yet, but
        // documentElement does.
        (document.head || document.documentElement).appendChild(style);
    }

    injectStyle();
})();
