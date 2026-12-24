# Glide prototype: navigation, grid and Asset detail

Throwaway code that answers [Navigation, grid and Asset detail](https://github.com/papito/altitude-glide/issues/14). It is not the start of the real app. It runs in Expo Go on SDK 58, and never talks to an Altitude server.

## Run it

| Command | What it does |
|---|---|
| `npm install`, then `npm run samples` | Sets up the prototype. The sample photos come from `~/projects/altitude-doc-images`. |
| `npm run prototype` | Starts the dev server on port 8081. Open `exp://<this Mac's address>:8081` in Expo Go, on the same Wi-Fi. |
| `npm run mine` | Copies a Library out of the dev Altitude on this Mac and makes a QR code that opens it. Run it again after importing more. |

## The two Libraries

Tap the Library's name at the top of Photos to switch.

- **Family Library** is made up: 50,000 photos and videos that reuse 201 stock photos, over about 3,700 days.
- **Your own** comes from `npm run mine`, which only reads from Altitude. It needs the dev database's container to be running. The copies go to `../my-library`, which git ignores.

Expo's dev server gives any file in this folder to the whole network, so your own photos are kept outside it. They are served only with the code in the QR code, over plain HTTP. Delete `../my-library` when the prototype is no longer needed.

## Decided

| Question | Answer |
|---|---|
| Photo shape | Whole photos inside squares, as in the web app. The Day list's counts are enough to lay out the grid. |
| How Explore is arranged | Shelves: a row each for People, albums and Locations, then the folders as a list. |
| Jumping to a date | Calendar: a button opens every month with its count of photos. |
| Where details and people go | Under the photo, which moves up and stays visible. |

## Still open

The dark bar with the yellow edge switches between variants of the current screen. Its gear opens every option.

| Question | Variants | Default |
|---|---|---|
| Columns | 2, 3, 4, 5 or 7, also by pinching | 4 |
| Spacing | 1, 2 or 4 points | 2 |
| Date headers | Sticky, Scroll away, Floating pill | Sticky |
| Triaged mark | None, Dot, Label | Dot |
| Background | Altitude gray, System | Altitude gray |
| List component | FlatList, Legend List, FlashList | FlatList |

The app icon ideas are on the account screen.

## How it works

- **Grid** (`src/grid`): `layout.ts` works out the position of every row from the Day list before any photo loads. Only the days near the screen are then loaded, at most 500 photos at a time, after a made-up server delay.
- **Viewer** (`src/viewer`): an overlay above every screen, so the grid shows behind a photo while you drag it closed. It renders three photos at a time, because 50,000 side by side in one scroll view would be too wide to position exactly.
- **Photos** (`metro.config.js`): served by the dev server, which refuses requests without a login header.
- **Libraries** (`src/data/library.ts`): the made-up one, and the one that `tools/export-mine.mjs` exported.

## What has been learned

- **FlashList is out.** It can't be told row heights in advance, and left 15 of 20 far jumps blank.
- **FlatList and Legend List work, in a desktop browser.** Far jumps showed photos in about 0.3 seconds, 0.2 of which is the made-up delay. "Test the big grid" in the gear menu measures this on a phone. That hasn't been done yet.
- **Keeping each photo's own shape would need more from the server.** The Day list would have to carry the shape of every photo. The prototype cheats to show it.
- **Zooming needs `allowDownscaling={false}`** on the original. By default, `expo-image` shrinks an image to the size of its view, so a zoomed photo would look soft.
- **`expo-linking` doesn't see the link that opened the app** in Expo Go on Android. React Native's own `Linking` does.
