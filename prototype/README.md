# Glide prototype: navigation, grid and Asset detail

Throwaway code that answers [Navigation, grid and Asset detail](https://github.com/papito/altitude-glide/issues/14). It is not the start of the real app. It runs in Expo Go on SDK 59, and never talks to an Altitude server.

SDK 59 is in beta, and until early January 2027 the Expo Go in the stores opens only SDK 58. For the Android phone, connect it by USB and press `a` in the dev server. That replaces the phone's Expo Go with the one for SDK 59, which no longer opens SDK 58. An iPad has to wait for the App Store's version.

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

## Phone tests

For [Phone tests before the specs are final](https://github.com/papito/altitude-glide/issues/24): the tests of the network, media and errors that need a real phone. A few tools on the Mac stand in for Altitude. In the app, the account screen opens "Phone tests (prototype)", which shows every result as text and shares all of them with one button.

| Command | What it does |
|---|---|
| `npm run test-media` | Makes the test images and videos. It needs `ffmpeg` from Homebrew. |
| `npm run ca` | Makes a private CA, a server certificate that the CA signed, and a self-signed certificate. Run it again when the Mac's addresses change. |
| `npm run stand-in` | Starts the stand-in server: plain HTTP on port 9010, HTTPS with the CA's certificate on 9443, and HTTPS with the self-signed one on 9444. It prints every address of the Mac, a QR code that opens Phone tests with those addresses filled in, and then each request. |
| `npm run hosts-proxy` | Starts a proxy on port 9020 that prints each host and port that a phone contacts. Set it as the proxy of the phone's Wi-Fi. Ctrl-C prints a summary. |

- **Generated files** go to `phone-tests/`, which git ignores. It is inside this folder, so Expo's dev server also gives out its images and videos, without asking for a login header. They are only test patterns, and the keys beside them work only for this Mac's addresses.
- **The private CA:** open `http://<the Mac's address>:9010/ca.crt` in the phone's browser to install it. iOS also needs [full trust](https://support.apple.com/en-us/102390) turned on for it. The CA's own key is deleted as soon as it has signed, and everything expires after 90 days. Remove the CA from the phone after the tests.
- **The proxy** sees only what honors the Wi-Fi proxy setting, and it sees every app on the phone that does. While it runs, anyone on the network can use it.
- **Errors that nothing catches** reach the file only once the app calls `installCrashLog()` from `src/tests/crash-log.ts` at its start.

## Release build

For [Phone tests before the specs are final](https://github.com/papito/altitude-glide/issues/24): the Android tests that need a release APK. [Expo Build](https://docs.expo.dev/build/introduction/) makes the APK on its free plan, and nothing is built on the Mac. The app is "Glide PROTOTYPE", with the ID `com.altitudedam.glide.prototype`. Expo Update isn't installed.

| Command | What it does |
|---|---|
| `npx eas-cli@latest whoami` | Says who is logged in to Expo on this Mac. If nobody is, run `npx eas-cli@latest login`. |
| `npx eas-cli@latest init` | Run it once. It asks "Would you like to create a project for @<account>/glide-prototype?": answer yes. It writes the project's ID and owner to `app.json`. |
| `npx eas-cli@latest build --platform android --profile release-apk` | Uploads this repo to Expo, without the files that git ignores, and builds the APK there. The first time, it asks "Generate a new Android Keystore?": answer yes. When the build is done, it asks whether to run it on an emulator: answer no. |
| `adb install <file>.apk` | Installs an APK that was downloaded from the build's page. |

- **Without `adb`:** the build prints a link to its page, and a QR code for the link. Open the page on the phone and tap Install. Anyone who has the link can download the APK.
- **The settings under test** are in `app.json` and `plugins/with-network-security.js`: plain HTTP to any host, trust in certificates that the user added, and Android 17's local network permission, as [Server setup and connection](https://github.com/papito/altitude-glide/issues/7) decided.
- **The photos** still come from the dev server on the Mac, over plain HTTP, so keep `npm run prototype` running. The gear's "Photo server" holds that server's address. On Android 17, the photos show only once the local network is allowed: allow it, then open the app again.
- **Phone tests with the addresses filled in:** scan `phone-tests/qr-own-build.png`, or pass the link that `npm run stand-in` prints to `adb shell am start -a android.intent.action.VIEW -d '<link>'`. If "Photo server" is empty, this fills it in too.
- **To read a crash:** `adb logcat -b crash -d`. What the app logs, such as the result of "Test the big grid", is in `adb logcat -s ReactNativeJS`.
- **To see the local network prompt again,** uninstall the app and install it again.

Run the tests in this order. The first one ends with the local network allowed, which the others need.

| Test | Do this | It works if |
|---|---|---|
| Local network prompt | On a fresh install, open Phone tests and check the Mac's private address. Under "Local network permission", tap "Ask" and refuse, then check the address again. Tap "Ask" again and allow, or allow it in the app's settings, and check once more. Before allowing, also check each other kind of address. | No prompt appears before "Ask". Until the local network is allowed, each row shows what the phone reports for that kind of address. After that, the row shows `HTTP 200`. |
| Plain HTTP | Under "Server address", check the Mac's private address with "Plain HTTP". | "Device" says that plain HTTP is allowed, and the row shows `HTTP 200`. |
| Private CA | Open `http://<the Mac's address>:9010/ca.crt` in the phone's browser. Android only downloads the file: install it in the phone's settings as a CA certificate. Then check "HTTPS, private CA" and "HTTPS, self-signed". | The first row shows `HTTP 200`. The second shows a certificate error, because Glide doesn't support self-signed certificates. |
| Grid speed | Tap the gear, then "Test the big grid". | The photos show, and the panel ends with "Done." and a line for each list component that says "0 of 20 never came". Compare the times with Expo Go's. |
| What the app contacts | Start `npm run hosts-proxy` and set it as the proxy of the phone's Wi-Fi. Close the app and open it from its icon. Scroll Photos, open a photo, play a video and wait a minute. Then press Ctrl-C. Stay out of Phone tests, because its checks contact addresses of their own. | The summary lists the Mac's address with port 8081. Any other line also appears when the proxy runs with the app closed. |
| Errors that nothing catches | In Phone tests, tap "Throw an error that nothing catches". Open the app again and go back to that section. Do the same with "Throw one from a timer". | The app closes. After the next start, the file holds the error with its stack, and the error's time is before "This start of the app". |
| The phone's error message | Under "Server address", check port 9 of the Mac's address, where nothing listens, and a name that doesn't exist. | Each row shows the phone's own words after "The phone reported", and the two rows differ. |

## Screen reader tests

For [Phone tests before the specs are final](https://github.com/papito/altitude-glide/issues/24): the tests of screens shared between tabs, and of what [Accessibility, text size and languages](https://github.com/papito/altitude-glide/issues/21) decided. The gear has three more options:

| Option | Variants | Default |
|---|---|---|
| Results open | Inside the tab, Over the tabs | Inside the tab |
| Stepping with a screen reader | Swipe up or down, Previous and Next | Swipe up or down |
| Motion | Phone, Reduced | Phone |

Run each test with VoiceOver on the iPad and with TalkBack on the Android phone, unless it names another setting.

| Test | Do this | It works if |
|---|---|---|
| Screens shared between tabs | Screen reader off. In each tab, open a folder, album, Person or Location: from Explore directly, and from Photos and Search through a photo's details. Switch to another tab and return, then go back. | The tab bar stays visible, each tab still shows the screen you left it on, and Back ends on that tab's first screen. Set "Results open" to "Over the tabs" to see the fallback. |
| Moving through the grid | In Photos, swipe right from cell to cell, past the bottom of the screen. Then move by headings: with the rotor on the iPad, with reading controls in TalkBack. | Each cell says its kind, date and time, the grid scrolls by itself, and each heading is the next day. |
| Jumping to a date | Open "Jump to a date" and pick a month. | Each month says its name, year and count. After the pick, the screen reader is on the header of the day that the grid jumped to. |
| Behind Asset detail | Open a photo. Swipe right until the screen reader reaches the end, then move a finger over the whole screen. | Only the photo and Asset detail's own text and buttons are reached: no cell, no tab, and not the dark bar. |
| Stepping between photos | With the screen reader on the photo, swipe up, then down. In TalkBack, also try the volume keys. | The next photo shows, then the previous one, and each is read out. |
| Previous and Next | Set "Stepping with a screen reader" to "Previous and Next", and open a photo. | A button at each side of the photo steps to the next or previous photo, which is read out. The buttons show only while a screen reader is on. |
| Closing Asset detail | Step forward a few photos, then close Asset detail: with the Close button, with a two-finger scrub on the iPad, and with Back on Android. | The screen reader is on the cell of the photo that was open. |
| Largest text | Screen reader off. Set the phone's text size to the largest, open Photos, and jump to a few dates. | Day headers are taller and show their whole text, no photo overlaps a header, and after each jump the day's first row is right under its header. |
| Reduced motion | Screen reader off. Turn on Reduce Motion on the iPad, or Remove animations on Android. Open a photo, drag it a little and let go, then drag it down to close it. | The photo fades in and out in place and never grows out of its cell, and it still follows the finger. |
| Smart Invert | On the iPad only, screen reader off. Turn on Smart Invert. | Photos, faces and videos keep their colors on every screen, and everything else is inverted. |

"Motion: Reduced" imitates the phone's setting, so that the fade can be seen on a Mac. On a phone, test with the phone's own setting, because Reanimated reacts only to that one.
