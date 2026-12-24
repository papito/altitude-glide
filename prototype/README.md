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

## First run

For [Server setup and connection](https://github.com/papito/altitude-glide/issues/7) and [Login and sessions](https://github.com/papito/altitude-glide/issues/8): the address screen, the plain HTTP warning, the login screen, "Can't reach this server" and the account screen, as those tickets decide them. They talk to the stand-in server, so start `npm run stand-in` first. Everything after the login is still made up.

- **Turn it on:** set "First run" to "Show" in the gear. With "Skip", the default, the app starts on the tabs as before. The login is kept in memory only, so a reload starts over.
- **Logging out** always leads to the login screen, and sets "First run" to "Show". Set it back to "Skip" to return to the tabs without a login.
- **Log in** with the username `anna` and the password `glide`.
- **`<Mac>`** below stands for the Mac's name or address, as `npm run stand-in` prints it. Each case names the port to type, because the stand-in doesn't listen on Altitude's ports.
- **"Connect to"** means: type it on the address screen and tap "Connect".
- **The control page**, `http://<Mac>:9010/control`, has a link for each state of the stand-in. Open it in a browser on the Mac or on the phone. Set it back to "an Altitude server that works" after each case.
- **Port 9011** redirects every request to port 9010.

| Case | Do this | You should see |
|---|---|---|
| A name without a port | Connect to `<Mac>`. | "Can't reach this server". "Details" lists what Glide tried, in order: `https://<Mac>`, `http://<Mac>:8080` and `http://<Mac>`. |
| A name with a port | Connect to `<Mac>:9999`, where nothing listens, then to `<Mac>:9010`. | For port 9999, "Details" lists `https://<Mac>:9999`, then `http://<Mac>:9999`. For port 9010, the plain HTTP warning for `http://<Mac>:9010`. |
| HTTPS is preferred | Install the private CA as "Phone tests" describes, then connect to `<Mac>:9443`. | The login screen with `https://<Mac>:9443`, and no warning. After the login, the account screen has no "Not encrypted". |
| `https://` never falls back | Connect to `https://<Mac>:9010`. | "Can't reach this server". "Details" lists only the HTTPS address. |
| A pasted address | Connect to `http://<Mac>:9010/browse?sort=name`. | The warning and the login screen show `http://<Mac>:9010`, without the rest. |
| A redirect | Connect to `<Mac>:9011`. | The warning and the login screen show port 9010. |
| The warning, once per address | At the warning, tap "Go back", then connect again and tap "Continue". On the login screen, tap "Change" and connect to the same address. | "Go back" returns to the address. The second time, the login screen opens without the warning. |
| A self-signed certificate | Connect to `https://<Mac>:9444`. | "Can't reach this server", with the cause about the certificate. |
| Nothing answers | Set the control page to "a server that never answers", then connect to `<Mac>:9010`. | "Connecting…" for 10 seconds, then "Can't reach this server". "Details" says that there was no answer in 10 seconds. |
| Something else answers | Set the control page to "something that isn't Altitude", then connect. Or connect to `<Mac>:8081`, the dev server. | "This isn't an Altitude server, or its version is too old for Glide", and the line about login pages. |
| The API level is too low | Set the control page to "an Altitude server whose API level is too low", then connect. | The message to update Altitude. |
| The server isn't set up | Set the control page to "an Altitude server that isn't set up", then connect. Set it back and tap "Try again". | The message about the Admin, with "Open in browser" and "Try again". The stand-in has no Setup page, so the browser shows an error. "Try again" then continues. |
| The local network cause | Connect to `<the Mac's private address>:9999`, then to `8.8.8.8:9999`, which takes 10 seconds. | The private address gets the cause about the local network, with "Open Settings". The public address doesn't. |
| `localhost` | Connect to `localhost:9010`. | "Can't reach this server" at once, with the cause about `localhost` and no "Details". |
| A wrong password | Log in as `anna` with a wrong password. | "Wrong email, username or password", and an empty password field. |
| The growing wait | Type a wrong password 5 times, then the right one. Wait, then type a wrong one, and try once more. | The sixth try is refused even with the right password. A countdown shows what is left of 30 seconds, and "Log in" is turned off. The next wait is 60 seconds. Another username has no wait. |
| Logging in | Log in as `anna` with `glide`. Also try a password manager. | Photos. The account screen shows "Anna", the address, "Not encrypted" for plain HTTP, and Altitude's version. |
| Logging out | On the account screen, tap "Log out". | The login screen, with the address and the username filled in. |
| The server ends the login | Log in. On the control page, tap "End every login". Open the account screen. | The login screen, with the address and the username filled in, and no reason. |
| Logging out while the server is away | Log in, stop the stand-in with Ctrl-C, then log out. | The login screen says that Altitude still lists this device. |
| Clearing cached photos while the server is away | Log in, stop the stand-in, open the account screen and tap "Clear cached photos". | A warning that nothing will show until the server is back. |
| Changing the address, login kept | On the account screen, tap "Change the server address" and connect to another address of the Mac, such as its `.local` name with `:9010`. | The warning for the new address, then the account screen with the new address. You are still logged in. |
| Changing the address, login refused | Start a second stand-in with `STAND_IN_PORTS=9110,9543,9544,9111 npm run stand-in`. Change the address to `<Mac>:9110`, and go back from the login screen to the account screen. Then change the address again and log in. | Glide asks for a login at the new address. After going back, the account screen still shows the old address and account. After the login, it shows the new address. |
| Report a problem | Tap "Report a problem" on the address screen, the login screen, "Can't reach this server" and the account screen. | A placeholder each time. |

Not built, because Expo Go on SDK 58 can't show them: trying again once the local network prompt of iOS closes, and asking for the local network permission on Android 17.
