// ==UserScript==
// @name         Flickr Zoom Allow Right-Click
// @namespace    https://example.local/flickr-zoom-allow-right-click
// @version      1.1
// @description  Lets you right-click the zoomed photo (opened by clicking a photo on its page) and use the browser's own image menu, e.g. "Save image as...".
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
    // How Flickr blocks it
    // ---------------------------------------------------------------
    // Two layers:
    //  1. The mouse is routed away from the image. The zoomed photo is a
    //     stack of <img>s (one per size) set to pointer-events: none,
    //     under a transparent <span class="facade-of-protection-zoom">.
    //     A right-click lands on that span, so the browser's menu would
    //     have no image options.
    //  2. The newer viewer also cancels the menu outright, with a
    //     "contextmenu" listener on .zoom-map-modal that calls
    //     preventDefault(), so a right-click shows no menu at all.
    //
    // There are two zoom viewers:
    //   .zoom-map-modal  the newer one, with drag to pan and a size
    //                    picker at the bottom. The size being shown is
    //                    img.selected. This is the one Flickr now uses.
    //   .zoom-modal      the classic one. Click to step through up to
    //                    three sizes (img.zoom-small, .zoom-large,
    //                    .zoom-xlarge); the container gets zoom-level-1
    //                    or zoom-level-2 as you go. Still in Flickr's code,
    //                    so it's covered too, but it may no longer be used.
    //
    // CSS undoes layer 1: the mouse passes through the facade and lands
    // on the visible image. Clicks, the wheel and drags still bubble up
    // to the viewer elements that Flickr's handlers sit on, so zooming
    // and panning work as usual. The zoom-map viewer ignores the right
    // mouse button for dragging, so a right-click doesn't fight the pan.
    // A capture-phase listener undoes layer 2 (see allowContextMenu).
    //
    // @match covers the whole site because Flickr is a single-page app:
    // the style has to be in place on whatever page the tab first loaded.
    // The viewers are appended to <body> only while open, so the rules
    // match nothing the rest of the time.
    const STYLE_ID = 'flickr-zoom-allow-right-click-style';

    const ZOOM_IMAGES = '.zoom-modal img, .zoom-map-modal img';

    // Flickr's styles are all in "@layer flickr", and unlayered rules
    // beat layered ones whatever their specificity, so no !important.
    //
    // In .zoom-modal, only the sizes Flickr currently shows (the ones it
    // gives opacity: 1) get the mouse. The images are stacked in DOM
    // order, small to xlarge, so the topmost visible one is the size on
    // screen. In .zoom-map-modal, Flickr raises img.selected (the size
    // being shown) above the rest, so it can let every image have the
    // mouse.
    const CSS = `
        .zoom-modal .zoom-photo-container .facade-of-protection-zoom,
        .zoom-map-modal .zoom-map-photo .facade-of-protection-zoom {
            pointer-events: none;
        }
        .zoom-modal .zoom-photo-container img.zoom-small,
        .zoom-modal .zoom-photo-container.zoom-level-1 img.zoom-large,
        .zoom-modal .zoom-photo-container.zoom-level-2 img.zoom-xlarge,
        .zoom-map-modal .zoom-map-photo img {
            pointer-events: auto;
            /* Once the image gets the mouse, pressing and moving would
               start a native image drag and steal the pan (Chromium and
               Safari; Firefox is handled by the dragstart listener). */
            -webkit-user-drag: none;
        }
    `;

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;

        // At document-start, document.head may not exist yet, but
        // documentElement does.
        (document.head || document.documentElement).appendChild(style);
    }

    // Firefox has no CSS way to stop an image being dragged, so cancel the
    // drag for zoom images. One capture-phase listener on document covers
    // every viewer whenever it opens, with no DOM watching needed.
    function blockImageDrag(event) {
        const target = event.target;
        if (target instanceof Element && target.matches(ZOOM_IMAGES)) {
            event.preventDefault();
        }
    }

    // Flickr's own listener sits on the .zoom-map-modal element, in the
    // bubbling phase. A capture-phase listener on window runs before it.
    // Stopping the event there means Flickr's listener never runs, so the
    // menu isn't cancelled. Nothing calls preventDefault, so the browser
    // shows its menu as normal. Only right-clicks on a zoom image are let
    // through. Elsewhere in the viewer (the backdrop, the controls)
    // Flickr's behaviour is left alone.
    function allowContextMenu(event) {
        const target = event.target;
        if (target instanceof Element && target.matches(ZOOM_IMAGES)) {
            event.stopImmediatePropagation();
        }
    }

    injectStyle();
    document.addEventListener('dragstart', blockImageDrag, true);
    window.addEventListener('contextmenu', allowContextMenu, true);
})();
