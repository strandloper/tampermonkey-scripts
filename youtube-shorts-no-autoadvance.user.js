// ==UserScript==
// @name         YouTube Shorts No Auto-Advance
// @namespace    https://example.local/youtube-shorts-no-autoadvance
// @version      1.1.1
// @description  Stops YouTube Shorts from auto-playing the next short when one ends. By default the short pauses on its last frame; set MODE to 'loop' to restore the old looping behaviour instead.
// @author       you
// @match        https://www.youtube.com/*
// @grant        none
// @sandbox      raw
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // 'pause' — stop at the end (press play to watch it again from the start).
    // 'loop'  — jump back to the start and keep playing, like Shorts used to.
    const MODE = 'pause';

    // Log what the script does to the console, prefixed [shorts-no-advance].
    const DEBUG = false;

    // Backstop for pause mode, in case YouTube ignores the auto-advance switch:
    // how close to the end (in seconds) we pause through the player's own API.
    // `timeupdate` fires roughly every 250 ms, so this must exceed that gap.
    const END_MARGIN_S = 0.4;

    const log = (...a) => { if (DEBUG) console.log('[shorts-no-advance]', ...a); };

    const isShortsPage = () => location.pathname.startsWith('/shorts/');

    // The Shorts <video> lives inside #shorts-player, which is also the element
    // carrying YouTube's player API methods (setLoopVideo, pauseVideo, ...).
    // Pausing the <video> directly isn't enough: YouTube tracks playback
    // itself and advances anyway, so everything goes through this API.
    const getPlayer = () => document.getElementById('shorts-player');

    const shortsVideo = (el) =>
        el instanceof HTMLVideoElement && isShortsPage() && el.closest('#shorts-player') ? el : null;

    function call(player, name, ...args) {
        if (typeof player?.[name] !== 'function') {
            log(`player has no ${name}()`);
            return undefined;
        }
        try {
            return player[name](...args);
        } catch (err) {
            log(`${name}() threw`, err);
            return undefined;
        }
    }

    // YouTube may reset these per short, so they're re-applied whenever a
    // short starts loading or playing rather than once at startup.
    function applySettings() {
        const p = getPlayer();
        if (!p) return;
        call(p, 'setShortsAutoAdvancedEnabled', false);
        call(p, 'setLoopVideo', MODE === 'loop');
        log('applied settings; getLoopVideo() =', call(p, 'getLoopVideo'));
    }

    const nearEnd = (v) =>
        Number.isFinite(v.duration) && v.duration > 0 &&
        v.currentTime >= v.duration - END_MARGIN_S;

    // Media events don't bubble, but they do pass through the capture phase, so
    // listening on `document` with capture=true sees the Shorts <video> however
    // often YouTube swaps its source, with no MutationObserver needed.
    for (const ev of ['loadeddata', 'play']) {
        document.addEventListener(ev, (e) => {
            if (shortsVideo(e.target)) applySettings();
        }, true);
    }

    if (MODE === 'pause') {
        document.addEventListener('timeupdate', (e) => {
            const v = shortsVideo(e.target);
            if (!v || v.paused || !nearEnd(v)) return;
            log('near end, pausing via player API');
            call(getPlayer(), 'pauseVideo');
        }, true);

        // Paused just short of the end: pressing play restarts from the top
        // instead of immediately re-pausing.
        document.addEventListener('play', (e) => {
            const v = shortsVideo(e.target);
            if (v && nearEnd(v)) v.currentTime = 0;
        }, true);
    }
})();
