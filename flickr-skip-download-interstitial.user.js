// ==UserScript==
// @name         Flickr Skip Download Interstitial
// @namespace    https://example.local/flickr-skip-download-interstitial
// @version      1.0
// @description  Skips the "Preparing your download" advert popup on Flickr photo pages, so picking a size from the download menu downloads it straight away.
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
    // How Flickr shows the popup
    // ---------------------------------------------------------------
    // Each size in the photo page's download menu is an ordinary link:
    //     <a class="download-image-size" href="<image url>" download>
    // so clicking one would download it straight away by itself. Flickr's
    // photo-engagement-view has a delegated click handler on <body> for
    // ".sizes li a.download-image-size". When canShowDownloadInterstitial()
    // allows it (not your own photo, the window is wider than 700px, ads
    // are allowed on the photo), the handler cancels the link and opens
    // the "Preparing your download" popup (an advert slot plus a
    // countdown). When the countdown ends it calls
    // downloadItem(url), which is just
    //     document.location = url
    // and the popup stays open until you close it.
    //
    // A capture-phase click listener on window runs before that body
    // handler. Stopping the event there means Flickr's handler never runs,
    // and with nothing cancelling the link, the browser follows it straight
    // away, just as Flickr would after the countdown. No popup, no wait.
    //
    // Only links with the "download" attribute are touched. Sizes you
    // can't download (shown with a lock icon) are rendered without it, and
    // their clicks are left to Flickr. Signed-out viewers get a separate
    // sign-up prompt for large sizes from the same handler, and this skips
    // that too.
    //
    // @match covers the whole site because Flickr is a single-page app:
    // the listener has to be in place on whatever page the tab first
    // loaded.
    const SIZE_LINK = '.sizes li a.download-image-size[download]';

    function skipInterstitial(event) {
        // Primary button only: that's the only click Flickr's handler
        // acts on, since a middle-click fires "auxclick", not "click".
        if (event.button !== 0) return;

        const target = event.target;
        const link = target instanceof Element ? target.closest(SIZE_LINK) : null;
        if (!link || !link.getAttribute('href')) return;

        event.stopImmediatePropagation();
    }

    window.addEventListener('click', skipInterstitial, true);
})();
