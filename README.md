# tampermonkey-scripts

A collection of personal [Tampermonkey](https://www.tampermonkey.net/) userscripts. Each script is
a standalone `.js` file with no shared code, build step, or dependencies — install the ones you
want directly from source.

## Installation

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension.
2. Open the raw content of the script you want from this repo.
3. Tampermonkey will detect the userscript and prompt you to install it. Review the `@match` and
   `@grant` lines in the header before installing, since a couple of scripts talk to external
   endpoints (see below).

## Scripts

### `comicsrss-filter.user.js`
Enhances [comicsrss.com](https://www.comicsrss.com/): hides GoComics entries (whose feeds are
broken due to a copyright takedown), adds a button to filter out feeds that haven't posted in the
last 30 days, and syncs with a FreshRSS instance to mark/hide comics you're already subscribed to.
The FreshRSS base URL and API key are hardcoded for a specific home-network install — edit
`FRESHRSS_BASE`/`FRESHRSS_API_KEY` to point at your own instance.

### `flickr-albums-sort-filter.user.js`
On a Flickr user's albums list page, sorts albums alphabetically and adds a live text filter box
to the toolbar. Takes over the album grid's layout with CSS since Flickr positions tiles with
absolute coordinates that don't follow DOM order.

### `flickr-dismiss-upsell-modal.user.js`
Automatically closes the "Upgrade to Pro" modal Flickr shows at random, and logs a line to the
console each time it does. Clicks the modal's own close button — scoped to that modal, so a dialog
you opened yourself is never touched — falling back to Escape if the button can't be found.

### `flickr-group-my-photos.user.js`
Adds a "My Photos" tab next to the "Pool" tab on Flickr group pages, linking to just your own
photos in that group's pool. The target Flickr username is hardcoded (`sierrajulietcharlie`) —
change it to your own.

### `flickr-hide-get-pro.user.js`
Hides the "✨ Get Pro" item Flickr adds to the top navigation menu for free accounts. Injects a
single CSS rule at `document-start`, so the item never flashes up during page load and stays hidden
however Flickr re-renders the menu — no polling or DOM watching needed.

### `flickr-hide-nav-ad-banner.user.js`
Removes the advert banner ("Upgrade to Flickr Pro to hide these ads") that sometimes appears above
Flickr's navigation bar on a free account. Also resets the CSS variable Flickr uses to reserve the
banner's height, so the navigation bar sticks to the top of the window when scrolling instead of
floating below an empty gap. CSS only, injected at `document-start`.

### `flickr-no-photo-nav-ads.user.js`
Stops Flickr showing an advert in place of a photo (and locking navigation for a few seconds) when
you step between photos with the arrow keys or the `<` `>` buttons on a free account. Flickr shows
one once a per-photo-view counter reaches a threshold from its page config; the script sets every
threshold out of reach as the page loads, so the ad is never inserted. Matches the whole site
because Flickr is a single-page app.

### `flickr-photo-page-pro-layout.user.js`
Gives free accounts (and logged-out visitors) the Pro-style photo page: no side panel to the right
of the photo, the photo centred across the full width, and the details (title, description, stats,
camera info, map) beneath it above the comments. Flickr already renders that layout's elements and
switches to it itself below 1080px wide; the script applies the same switch at every width with
CSS, so no nodes are moved. It also sets Flickr's `sidebarWidth` config value to 0 so the photo is
sized for the freed width. It matches the whole site so that it's already loaded when you click
through to a photo, but its styles only apply on a photo page that has the side panel.

### `flickr-safety-level-indicator.user.js`
On a Flickr photo page, prefixes the photo title with a coloured square badge — `S` green, `M`
amber, `R` red — so you can see the photo's safety level without scrolling down to the metadata
below the image. Reads the level from Flickr's own `safety-value` span, which is rendered
client-side, and re-applies itself when you page between photos. Untitled photos get the badge
alongside a greyed "Untitled" placeholder, since Flickr renders no title element for them at all.

### `flickr-search-no-ad-rows.user.js`
Removes the wide blank gaps that appear every few rows in Flickr search results and tag pages
(`/photos/<user>/tags/<tag>/`) on a free account when an ad blocker hides the adverts. Flickr's
photo layout reserves full-width advert rows there, and the photos are positioned around them, so
hiding the advert leaves its row empty. The script makes Flickr's "can show a search-page ad"
check return false as the app starts, so the rows are never reserved and the photos flow together.

### `flickr-skip-download-interstitial.user.js`
Skips the "Preparing your download" popup that free accounts get after picking a size from a
photo's download menu. The popup holds an advert slot and a countdown before the download starts,
and stays open afterwards. Each size in the menu is already a plain download link; the script stops
Flickr's click handler from cancelling it, so the browser downloads the file immediately. Sizes
shown with a lock icon are left to Flickr.

### `flickr-tag-filter.user.js`
On a Flickr user's tags page, adds a toggle button that hides every tag except a chosen allow-list.
The allow-list can be edited in place (`PLACEHOLDER_TAGS`) or loaded from a remote JSON endpoint
(`REMOTE_TAG_LIST_URL`) if you want to share the list with other tooling.

### `flickr-tags-nav-link.user.js`
Adds a "Tags" link to the end of a Flickr profile's subnav menu (About | Photostream | Albums |
Faves | Galleries | Groups), linking to that profile's tags page — a page Flickr itself no longer
links to from the UI.

### `flickr-zoom-allow-right-click.user.js`
Lets you right-click the zoomed photo you get by clicking a photo on its page, so the browser's
own image menu ("Save image as…", "Copy image", …) is available without enabling a right-click
extension. Flickr blocks it two ways: it covers the image with a transparent
`facade-of-protection-zoom` span and makes the image ignore the mouse, and its newer viewer (the
one with the size picker) also cancels the `contextmenu` event. The script undoes the first with
CSS and the second with a capture-phase listener that keeps Flickr's handler from running for
right-clicks on the image. It also stops native image dragging, so click-and-drag still pans.

### `howtogeek-adblock-dismisser.js`
Automatically dismisses the adblock-detection banner on howtogeek.com and shows a brief toast
confirming it did so.

### `youtube-shorts-no-autoadvance.user.js`
Stops YouTube Shorts from jumping to another short when the current one finishes. By default the
short pauses on its last frame (press play to restart it); set `MODE = 'loop'` at the top of the
script to restore the old looping behaviour instead. Works through the Shorts player's own API
(`setShortsAutoAdvancedEnabled`, `setLoopVideo`, `pauseVideo`) — pausing the `<video>` element
directly isn't enough, as YouTube tracks playback itself and advances regardless.

## Development

There's no build, lint, or test tooling — these are plain userscripts loaded directly by
Tampermonkey. To make changes, edit a file directly, bump its `@version` header, and reload it in
Tampermonkey's dashboard, then verify the behavior by visiting the matching site.

See [CLAUDE.md](CLAUDE.md) for the conventions shared across scripts (SPA navigation handling,
async network helpers, UI injection patterns, etc.) if you're extending one of them.

A few scripts hardcode the author's own Flickr alias. If that alias ever changes, run
`Replace-FlickrAlias.ps1 <oldAlias> <newAlias>` from the repo root instead of hand-editing each
file — it finds every occurrence across all `.js` files, replaces it, and bumps the `@version` of
any file it changes, then lists what was updated so you know what to re-sync in Tampermonkey.

## License

Public domain, via [The Unlicense](LICENSE).
