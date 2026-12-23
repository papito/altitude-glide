# Practices from existing Expo apps

Research for [Best practices from existing Expo apps](https://github.com/papito/altitude-glide/issues/16). It feeds [App architecture](https://github.com/papito/altitude-glide/issues/15). It lists findings and trade-offs, not decisions.

Checked on 2026-12-23. The current Expo release is SDK 58. SDK 59 is in beta, with a stable release [planned for early January](https://expo.dev/changelog/sdk-59-beta). Bluesky's code was read at commit [`b44da39`](https://github.com/bluesky-social/social-app/tree/b44da3983c3ed7a9010300a44335a87bb0e50fc7), and all links to it point there. None of the code was run.

Some of Expo's advice is published as [skills](https://github.com/expo/skills), files written for coding agents. They are Expo's own, so they count as its guidance here. Older sources say EAS Build and EAS Update for what is now Expo Build and Expo Update.

**Name clash:** Expo's image component uses an Android library that is also called Glide. This note calls it "the Android library Glide". "Glide" alone is our app.

How sure each claim is:

- A link with no label means that the code, the documentation or the store listing shows it.
- **Makers say** means that the people behind the app, or a vendor, said so. We could not check it.
- **My reading** is an inference.
- **Unconfirmed** means that no good source was found.

## What it means for App architecture

1. **Expo Router is the default, and Bluesky isn't evidence against it.** Expo calls it [the recommended router for all Expo projects](https://docs.expo.dev/llms.txt), and Partiful uses it. Bluesky uses React Navigation, but it was started in 2022 and [added Expo in March 2023](https://newsletter.pragmaticengineer.com/p/bluesky-engineering-culture) (makers say). Changing later is costly: since SDK 56, Expo Router apps [can't import `@react-navigation/*` themselves](https://docs.expo.dev/router/migrate/sdk-55-to-56/).
2. **TanStack Query is the one library that Bluesky, Partiful and Expo's guidance share.** Bluesky keeps everything else in React Context and small stores on the phone, with no state library. For an app that only views, that leaves little else to manage (my reading).
3. **The usual way to detect "offline" is wrong for a home server.** Expo's and TanStack Query's examples ask the phone whether it has a network. A phone on mobile data has one, and still can't reach `http://nas:8080`. Bluesky goes by whether its own requests get an answer, then asks its server's health route until it does.
4. **Saving query results to the phone has defaults that break the offline promise.** TanStack Query drops the saved copy [after 24 hours](https://github.com/TanStack/query/blob/main/docs/framework/react/plugins/persistQueryClient.md). Bluesky's set-up also drops it at every app update: it saves data only to start faster.
5. **None of the three apps shows a working rule for what may import what.** In Bluesky, shared components import screens, and utilities import state. The code generated from its API description is imported directly by about 600 files. If Glide wants such rules, a lint check has to enforce them from the start (my reading).
6. **Native tabs and the photo grid may not fit together.** Expo's native tabs have [limited support for `FlatList`](https://docs.expo.dev/router/advanced/native-tabs/): tapping the tab to scroll to the top doesn't work. The prototype should test this.
7. **No app here proves a grid of tens of thousands of photos.** Bluesky's lists are feeds, and its photo viewer creates a page for every image at once, which can't work for a whole Library.
8. **End-to-end tests cost more upkeep than they look.** Bluesky's nightly run was broken for weeks at a time, TrainTime's team tests by hand, and Partiful adds people to its automated tests. None is known to run them on pull requests.

### Practices by fit

| Practice | Fit | Why |
|---|---|---|
| Only routes in `src/app`, everything else beside it | Suits Glide | Expo's layout and its default template. Costs nothing now |
| Expo's own library first, others only when it has none | Suits Glide | TrainTime's rule. Each extra native library is another thing to fix at every upgrade |
| TanStack Query for server data, React Context for the rest | Suits Glide | See 2 above |
| One function that builds query keys, and one file per kind of data | Suits Glide | Keeps cached data findable. Bluesky does both |
| "Online" means that the server answered | Suits Glide | See 3 above |
| Save chosen queries only, in one store per account, cleared at logout | Suits Glide | Bluesky once kept a removed account's data on the phone, and had to fix it |
| The platform's own tabs, headers, menus and date pickers | Suits Glide | Already decided for Glide. Bluesky built its own and is moving back |
| One small theme file | Suits Glide | Altitude's colors are all it has to hold |
| Tests with Jest, next to the code they test | Suits Glide | Expo's guidance. Bluesky keeps most of its tests this way |
| Lint, types, formatting and tests on every pull request | Suits Glide | Cheap, and runs on Linux |
| Accessibility lint rules from the first screen | Suits Glide | Easy to start with, hard to add later (my reading) |
| All logging and crash reporting behind one module | Suits Glide | The choice of a crash service, or of none, stays open |
| A log that the user can read in the app | Suits Glide | Works with no crash service, and suits self-hosted servers |
| Own design system | Larger apps only | Bluesky's exists for a brand look on three platforms, web included |
| Own native modules, forks and patches | Larger apps only | Bluesky patches 15 packages, and [redid 11 patches](https://github.com/bluesky-social/social-app/pull/12731) for SDK 59 |
| Own server for updates sent outside the stores | Larger apps only | Bluesky built it because Expo's price grows with the number of users |
| An installable preview of every pull request | Larger apps only | Made for many testers |
| Nightly end-to-end run on both platforms | Larger apps only | Needs large machines and steady repair |
| Feature flags and sampled error reports | Larger apps only | They solve problems of millions of users |
| Web bundle size check, a separate type check for the web | Larger apps only | Exist only for Bluesky's web version |
| Weekly releases that people take turns to run | Larger apps only | Partiful's answer to having a team |
| Login tokens in plain storage | Avoid | Bluesky does this, against Expo's advice, and is trying to leave |
| All saved state checked as one object | Avoid | In Bluesky one bad field discards every account and setting |
| A bottom sheet or tab bar written in JavaScript | Avoid | Bluesky's sheet broke accessibility on Android |
| One large React Context for the app's data | Avoid | Made Partiful slow |
| Moving to an SDK while it is in beta | Avoid | Bluesky [did so today](https://github.com/bluesky-social/social-app/pull/12731), but it has the people to patch what breaks |
| End-to-end tests that block a merge | Avoid | They would have blocked Bluesky for weeks. See 8 above |

## How much is known about each app

| | Built with Expo? | What is public |
|---|---|---|
| **Bluesky** | Yes, [in its code](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/package.json) | Everything: code, pull requests, contributor guide, developers' posts |
| **Partiful** | Yes, by its own [job post](https://jobs.ashbyhq.com/partiful/0a8ff10d-0adb-4978-830b-f2901321302c) (November 2025) and [talk listing](https://appjs.swmansion.com/editions/2026) | An undated [Expo case study](https://expo.dev/customers/partiful), an agency's [case study](https://swmansion.com/case-studies/partiful/), one [2026 talk](https://www.youtube.com/watch?v=swFMxsOWkpk) on releases, store listings |
| **MTA TrainTime** | Yes, but only Expo says so, quoting the MTA's Will Fisher ([blog](https://expo.dev/blog/how-mta-uses-expo-to-keep-new-york-city-moving), [case study](https://expo.dev/customers/mta)) | Those two pages, one [interview](https://www.vitalcitynyc.org/mta-new-app-subway-omny) and the store listings. The MTA's own site refused our requests |

- Bluesky has about 380,000 lines in 2,400 TypeScript files under `src`, a web version from the same code, and 217 direct dependencies, development tools included. One developer [built the first version in about a year](https://newsletter.pragmaticengineer.com/p/bluesky-engineering-culture) (makers say).
- We could not read the captions of Partiful's talk. What is cited from it comes from [an attendee's notes](https://zenn.dev/kazutoyo/scraps/05a1faff93abce), in Japanese, and is marked **attendee's notes**.
- The page with the Bluesky developer's post on native feel was failing when we checked, so we read the post's [original public record](https://amanita.us-east.host.bsky.network/xrpc/com.atproto.repo.getRecord?repo=did:plc:p2cp5gopk7mgjegy6wadk3ep&collection=com.whtwnd.blog.entry&rkey=3l777nhz4h32w) instead.
- Nothing public shows the folder structure or the lists of Partiful or TrainTime. For TrainTime, navigation, data loading and state are unknown too.

### Side by side

Unless a cell says otherwise, Partiful's column comes from its job post and TrainTime's from Expo's two pages.

| | Expo's guidance | Bluesky | Partiful | TrainTime |
|---|---|---|---|---|
| Platforms | | iOS, Android, web | iOS, Android, web | iOS, Android |
| Navigation | Expo Router | React Navigation 7 | Expo Router | Unknown |
| Server data | TanStack Query | TanStack Query | TanStack Query | Unknown |
| Long lists | `FlatList` or FlashList | `FlatList` | Unknown | Unknown |
| Crash reports | [Sentry, BugSnag and others, or Expo Observe](https://docs.expo.dev/monitoring/services/) | Sentry | Sentry | Sentry |
| Builds | Expo Build | [Expo's build tool on GitHub's machines](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.github/actions/eas-local-build/action.yml) | Expo Build (attendee's notes) | Expo Build |
| Updates outside the stores | Expo Update | Own server | Expo Update in the undated case study; hotfixes now go through the stores (attendee's notes) | Expo Update, for urgent fixes only |
| Core flows tested | Maestro | Maestro, nightly | AI-run tests plus people (attendee's notes) | By hand |
| Store releases | | [Every one to three weeks](https://apps.apple.com/us/app/bluesky-social/id6444370199) | Weekly | Every three weeks (makers say); about weekly on [the App Store](https://apps.apple.com/us/app/mta-traintime/id1104885987) |
| Languages | `expo-localization` and a library | [44](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/lingui.config.ts) | [English](https://apps.apple.com/us/app/partiful/id1662982304) | [English](https://apps.apple.com/us/app/mta-traintime/id1104885987) |

## Folder structure and imports

**Expo** publishes [one layout](https://expo.dev/blog/expo-app-folder-structure-best-practices):

- `src/app` holds routes and layouts only. [Any other file there is treated as a route](https://docs.expo.dev/router/basics/core-concepts/).
- `src/components`, `src/hooks` and `src/utils` sit beside it.
- `src/screens` is optional: it holds screens too big for their route file. Expo says small apps usually don't need it.
- Tests and styles live with the code they belong to.
- It says nothing about where data loading or generated API code goes.

**Bluesky** describes its structure in a [guide for contributors](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/AGENTS.md):

- `components` for shared parts, `screens` for full pages, `features` for things that span several screens, `state` for data, `lib` for helpers.
- An older `view` folder is closed to new files, because it became "a bit disorganized over time".
- All data loading used to go in `state`. For new work the guide prefers to keep it next to the screen or feature that uses it.
- Imports use an alias for `src`, which a [lint rule](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.oxlintrc.json) enforces.

**What may import what.** Bluesky has no such rule. Its lint configuration bans a few single packages, such as Sentry's, but not one folder importing another. In the code, `components` import from `screens` and `view`, and `lib` imports from `state` and `components`.

**Generated API code.** Bluesky generates typed calls from its API description into `src/lexicons`. The output is [not committed](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.gitignore): it is made after each install, and a [pull request check](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.github/workflows/lint.yml) verifies the descriptions it comes from. 626 files import it directly. That works because Bluesky controls its API; Glide must cope with servers of different versions, so it has more reason to keep a layer in between (my reading).

## Navigation, data and state

**Navigation**

- Each of Bluesky's tabs has [its own stack, and every stack registers the same shared screens](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/Navigation.tsx), so a profile opens inside the tab you are in. Glide needs the same for Asset detail and for a person's or album's photos. Expo Router calls this [shared routes](https://docs.expo.dev/router/advanced/shared-routes/).
- Expo's native tabs became stable in SDK 58: the import [lost its `unstable` prefix](https://docs.expo.dev/router/advanced/native-tabs/). They allow at most five tabs on Android, and tabs can't be added or removed while the app runs.
- Partiful chose Expo Router [for its web links](https://expo.dev/customers/partiful) (makers say). Glide has no web version, so that reason doesn't carry over.

**Loading and caching data.** Bluesky's [set-up](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/lib/react-query.tsx) differs from TanStack Query's defaults and from Expo's advice:

| Setting | Bluesky | Reason |
|---|---|---|
| Retry a failed request | Off | Fail early and let the user retry. Expo's example retries twice |
| Refresh when the app returns to the front | Off, except where chosen | "breaks some UIs (like feeds)" |
| How long data stays fresh | [A short list of named times](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/state/queries/index.ts) | |
| One cache per account | Yes | Data is never reused between users |
| Saved to the phone | Only queries that carry a version number | Raising the number [discards the old format](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/state/queries/util.ts) |

One of Expo's own rules suits Glide unchanged: [every screen that loads data has four states](https://github.com/expo/skills/blob/759923e0f388dbdab41d014a47fbf87a74bf6621/plugins/expo/skills/expo-data-fetching/SKILL.md), loading, error, empty and content, and a failed refresh keeps showing the old content.

**Offline**

- Expo [suggests NetInfo](https://github.com/expo/skills/blob/759923e0f388dbdab41d014a47fbf87a74bf6621/plugins/expo/skills/expo-data-fetching/references/offline-and-cancellation.md) to tell TanStack Query whether the phone is online. Bluesky doesn't use it.
- Bluesky wraps `fetch`: [any answer, even an error, means online, and a failed request means offline](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/state/session/network.ts). While offline, and only when the app is in front, it asks its health route again every two seconds.
- Altitude already has `/api/health`, so Glide could do the same (my reading).
- Bluesky saves a handful of queries, [to start faster](https://github.com/bluesky-social/social-app/pull/9594). It is not an offline mode. For Glide's promise to show what the phone has cached, the 24-hour limit must be raised, together with the time that unused data stays in memory.
- Two faults that Bluesky had to fix are easy to avoid from the start: [failed queries were saved too](https://github.com/bluesky-social/social-app/pull/11484), and [removing an account left its data behind](https://github.com/bluesky-social/social-app/pull/11982).

**State that isn't server data**

- Bluesky has one small React Context for each setting, and [typed key-value stores](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/storage/README.md) with separate scopes for the phone and the account. Glide has two or three settings, so one of each is enough (my reading).
- Expo advises [its SQLite-based `localStorage`](https://github.com/expo/skills/blob/759923e0f388dbdab41d014a47fbf87a74bf6621/plugins/expo/skills/expo-native-ui/references/storage.md) for settings and `expo-secure-store` for tokens, and says never to use AsyncStorage. Bluesky uses AsyncStorage for its session and MMKV, a faster native store, for the rest.
- Bluesky's login tokens sit in [one plain saved object](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/state/persisted/schema.ts) with all its settings. A comment there warns that one invalid field discards the whole object and logs every account out.

## Lists, images and video

**Lists**

- Bluesky wraps React Native's `FlatList` in [one component](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/view/com/util/List.tsx) that every screen uses, and tunes it by hand per screen. It uses neither FlashList nor Legend List.
- Expo names [`FlatList` or FlashList](https://github.com/expo/skills/blob/759923e0f388dbdab41d014a47fbf87a74bf6621/plugins/expo/skills/expo-native-ui/SKILL.md) for long lists and includes [FlashList](https://docs.expo.dev/versions/latest/sdk/flash-list/) in its documentation.
- Expo's sources disagree on `@expo/ui`'s own `List`: the [documentation](https://docs.expo.dev/versions/latest/sdk/ui/universal/list/) calls it virtualized, the skill above says it isn't.

**Images**

- Bluesky uses `expo-image`, and so does TrainTime (makers say). Partiful: unknown.
- Bluesky shows the small image as a [placeholder](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/components/Lightbox/pager/ImageItem/ImageItem.ios.tsx) until the full-screen one arrives, and frees the memory cache when the viewer closes.
- It preloads full-screen images on iOS only. Its code says that on Android the image library [can't reuse what was preloaded and would download it twice](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/components/Post/Embed/ImageEmbed.tsx). Glide should test this before it preloads the next photo.
- An image much larger than its view cost Bluesky [50 to 140 ms of blocked scrolling on iOS](https://github.com/bluesky-social/social-app/pull/12055). The fix is [now in Expo](https://github.com/expo/expo/pull/53133), and Bluesky dropped its patch with SDK 59. Images made close to the grid's size avoid the problem.

**Photo viewer.** Bluesky's [viewer](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/components/Lightbox/pager/ImagePager.tsx) opens from the tapped image, zooms, and closes with a swipe.

- It is an overlay, not a route. An [open pull request](https://github.com/bluesky-social/social-app/pull/10299) would make it a screen.
- Zooming is written twice: the platform's scroll view on iOS, and gesture code on Android.
- It creates a page for each image. That works for one post, but not for a Library: Glide needs a pager that keeps only a few photos loaded.
- Expo Router has a ready-made [zoom transition](https://docs.expo.dev/router/advanced/zoom-transition/), but it is alpha and iOS only.

**Video.** Bluesky replaced `expo-video` with [its own player](https://github.com/bluesky-social/social-app/pull/5282) for videos that play by themselves in the feed, and still uses `expo-video` for its [full-screen feed](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/screens/VideoFeed/index.tsx). Glide's videos play on tap with the phone's controls, so nothing here argues against `expo-video` (my reading).

## Look and feel

- **Expo** now advises checking [`@expo/ui`](https://docs.expo.dev/versions/latest/sdk/ui/universal/) before any other component. It draws real SwiftUI and Jetpack Compose controls. For colors it advises the platform's own, through [`Color`](https://docs.expo.dev/router/reference/color/).
- **Bluesky** has [its own design system](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/alf/README.md), its own tab bar and its own headers. A developer's 2024 post on [making the app feel native](https://whtwnd.com/samuel.bsky.team/3l777nhz4h32w) advises the opposite: "resist the temptation to roll your own headers", and use the platform's tab bar.
- It is now moving that way: [date pickers](https://github.com/bluesky-social/social-app/pull/11492) in September 2026 and [menus](https://github.com/bluesky-social/social-app/pull/12664) in December, both with `@expo/ui`. Native tabs are in an [open pull request](https://github.com/bluesky-social/social-app/pull/12352), for iPhones on iOS 26 or later only.
- What native controls cost Bluesky: menus take only plain text, a long press on a tab no longer works, and the look of tab badges needed patches.
- To keep its colors on Android's native controls, Bluesky [maps its theme onto Material's color roles](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/alf/material.ts). Glide could do that with Altitude's colors.
- **Partiful** used blur widely on iOS. On Android it was unstable and slow, and gradients replaced it ([vendor](https://swmansion.com/case-studies/partiful/)). An effect should be tried on Android before the design depends on it.

## Accessibility, text size and languages

- **Expo's documentation index lists no accessibility guide.** It has one for [languages](https://docs.expo.dev/guides/localization/), and says the phone's own per-app language setting usually makes a language screen unnecessary.
- **Bluesky** turns on [14 accessibility lint rules](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.oxlintrc.json) as errors, and its guide asks for a label on every control. The rules come from [`eslint-plugin-react-native-a11y`](https://www.npmjs.com/package/eslint-plugin-react-native-a11y), last released in November 2024.
- It [follows the phone's text size](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/components/Typography.tsx), with a [small extra setting](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/alf/fonts.ts) of its own, and caps the growth in a few tight places. It also reads the phone's [reduced motion and screen reader](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/state/a11y.tsx) settings.
- It has 44 languages, translated by volunteers through [Crowdin](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/docs/localization.md). Every string is wrapped with Lingui, and a nightly job collects new ones. Volunteers and nightly jobs suit a large app; wrapping strings from the start is the part that is hard to add later (my reading).
- [Bluesky](https://apps.apple.com/us/app/bluesky-social/id6444370199), [Partiful](https://apps.apple.com/us/app/partiful/id1662982304) and [TrainTime](https://apps.apple.com/us/app/mta-traintime/id1104885987) have not declared any accessibility features on the App Store. The MTA's newer [subway and bus app](https://apps.apple.com/us/app/the-official-mta-app/id1297605670), also built with Expo (makers say), declares VoiceOver, larger text and dark mode.

## Tests, checks, builds and releases

**Tests**

- Expo advises [Jest with `jest-expo` and React Native Testing Library](https://docs.expo.dev/develop/unit-testing/), and end-to-end tests with Maestro rather than snapshots. Expo Router adds [helpers for testing navigation](https://docs.expo.dev/router/reference/testing/).
- Bluesky has close to 300 Jest test files and 22 Maestro flows. The flows run the app against [real server code started for the test](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/docs/testing.md), including typing a server address at login. That is close to what Glide and Altitude would need.
- Those flows run nightly, not on pull requests. They failed every night [from late September to 12 October](https://github.com/bluesky-social/social-app/pull/11954), and again [from 11 November to 3 December](https://github.com/bluesky-social/social-app/pull/12584). Many causes were outside the app, such as a retired Homebrew package and an iOS password prompt. At least one was a crash in the app.
- TrainTime's team tests core flows by hand and finds automated visual tests [too brittle](https://expo.dev/blog/how-mta-uses-expo-to-keep-new-york-city-moving) (makers say).

**Checks on Bluesky's pull requests**

- [Lint, formatting, types for each platform, translations, API descriptions and Jest](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.github/workflows/lint.yml).
- [Whether native code changed](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.github/workflows/pull-request-commit.yml), using Expo's fingerprint tool. If not, testers can install the change as an update.
- The web bundle's size.

The first group suits Glide. Expo's lint set-up is [ESLint with its own rules](https://docs.expo.dev/guides/using-eslint/); Bluesky moved to the faster Oxlint in July 2026.

**Releases**

- Partiful's build starts from a timer every Friday, is tested by people that day and over the weekend, and goes to the stores on Monday. Versions are dates: 3.12.18 is 18 December (attendee's notes; the [App Store history](https://apps.apple.com/us/app/partiful/id1662982304) fits).
- Before that, one person ran every release, and a release was skipped when they were away (attendee's notes).

**Updates sent outside the stores**

- TrainTime's team keeps them for urgent fixes to core flows, and its head calls them [the main reason to use Expo](https://expo.dev/blog/how-mta-uses-expo-to-keep-new-york-city-moving) (makers say).
- Bluesky does more: its 1.139.1 release got [five such updates in 12 days](https://github.com/bluesky-social/social-app/pull/12827). It doesn't ask store users to restart. The update is applied when they return [after 15 minutes away](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/lib/hooks/useOTAUpdates.ts).
- It runs its own update server [because of the cost with hundreds of thousands of users](https://hailey.at/posts/3kvl7ydcadk2i), and the author still calls Expo's service the best choice otherwise (makers say).

## Error and crash reporting

- All three use Sentry (Partiful and TrainTime: makers say). [Partiful](https://apps.apple.com/us/app/partiful/id1662982304) and [TrainTime](https://apps.apple.com/us/app/mta-traintime/id1104885987) both declare crash data linked to the user on the App Store.
- Bluesky lets only [one module](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.oxlintrc.json) import Sentry, sends [10% of errors](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/logger/sentry/setup/index.ts), and [drops expected network failures](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/logger/sentry/network-errors.ts). The key comes from the [environment](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/.env.example), so a build by someone else reports nothing.
- It keeps the [last 500 log entries in memory](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/logger/logDump.ts), shows them on a [log screen](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/src/screens/Log.tsx), and can attach them to a report that the user sends.
- **Expo Observe** is Expo's own service for [errors and crashes](https://docs.expo.dev/eas/observe/errors/). It can [wait for the user's consent or send to an address of your own](https://docs.expo.dev/eas/observe/configuration/). Otherwise Expo stores the reports with the phone's IP address, and Google's form must [declare crash logs, a device ID and approximate location](https://docs.expo.dev/eas/observe/reference/store-privacy-declarations/).
- For an app that talks to private servers, an error message can contain a server's address or a photo's name (my reading). That favors starting with the in-app log.

## What they changed their minds about

| Who | From | To | Why |
|---|---|---|---|
| Bluesky | MobX | TanStack Query and React Context, [2023](https://github.com/bluesky-social/social-app/pull/1934) to [2024](https://github.com/bluesky-social/social-app/pull/5381) | Not stated |
| Bluesky | Detox tests | Maestro, [May 2024](https://github.com/bluesky-social/social-app/pull/3983) | Faster, easier, and "Detox had completely broken" |
| Bluesky | A JavaScript bottom sheet | Its own native one, [2024](https://whtwnd.com/samuel.bsky.team/3l777nhz4h32w) | Broken accessibility on Android, and months spent on one back-button bug |
| Bluesky | Native menus | [Bottom sheets](https://github.com/bluesky-social/social-app/pull/3097) in March 2024, [native menus again](https://github.com/bluesky-social/social-app/pull/12663) in December 2026 | Not stated. The new ones are still behind a flag |
| Bluesky | React Native's old architecture | The new one [in June 2025](https://github.com/bluesky-social/social-app/pull/8295), [off again 11 days later](https://github.com/bluesky-social/social-app/pull/8561), and [back in July 2026](https://github.com/bluesky-social/social-app/pull/10980) | Not stated. A new app starts on it and skips all this |
| Bluesky | Tokens in plain storage | `expo-secure-store`, in an [open pull request](https://github.com/bluesky-social/social-app/pull/11483) | Partly because users were [logged out for no reason](https://github.com/bluesky-social/social-app/issues/8770) |
| Bluesky | One folder for all data loading | Data loading next to what uses it | [To avoid "god files"](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/AGENTS.md) |
| Partiful | One large React Context | Several small ones | [Every change redrew too much](https://swmansion.com/case-studies/partiful/) (vendor) |
| Partiful | One person in charge of releases | A timer, and people taking turns | A skipped release (attendee's notes) |

## Licenses

- **Bluesky's code is [MIT](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/LICENSE).** Code copied into Glide, which is under Apache 2.0, must keep Bluesky's copyright and permission notice. An idea carries no such duty.
- **Not everything in its repo is MIT.** Icons, illustrations, logos and most images are [excluded](https://github.com/bluesky-social/social-app/blob/b44da3983c3ed7a9010300a44335a87bb0e50fc7/ASSETS.md), a carve-out written down only in August 2026. The icon set may not be reused without its own license.
- **Some files have a second owner.** The photo viewer began as a copy of [react-native-image-viewing](https://github.com/jobtoday/react-native-image-viewing), also MIT, so a copy needs both notices.
- Expo's code and [its skills](https://github.com/expo/skills) are MIT too.

## Findings for other tickets

- **[Login and sessions](https://github.com/papito/altitude-glide/issues/8).** Bluesky's [plan for secure storage](https://github.com/bluesky-social/social-app/pull/11483), not yet reviewed or merged, covers two traps. iOS keeps saved tokens after the app is deleted, so the plan marks each install and erases tokens from an older one. And the store can be locked or fail, so the app must start without it: an earlier version could show a blank screen for good.
- **[Offline behavior](https://github.com/papito/altitude-glide/issues/12).** Items 3 and 4 at the top, and the four states of a screen.
- **[Phone-size images and video](https://github.com/papito/altitude-glide/issues/11).** The grid image as placeholder, the Android preload question, and the cost of oversized images.
- **[Release route](https://github.com/papito/altitude-glide/issues/13).** How each app uses updates outside the stores. Partiful's hotfixes go through the normal store route.
- **[Navigation, grid and Asset detail](https://github.com/papito/altitude-glide/issues/14).** Native tabs with a long grid, a pager for a whole Library, blur on Android.
- **Not yet specified on the map:** accessibility and languages, crash data, and testing the app against a real Altitude, as Bluesky does with its own server code.

## Unconfirmed

- Whether FlashList or Legend List avoids the limits of native tabs with `FlatList`.
- How FlashList copes with a photo grid the size of a Library, with day headers. It needs a test on a phone.
- Whether preloading downloads twice on Android in Glide's case. Bluesky's comment is about its own use.
- Whether Partiful still sends updates outside the stores.
- Whether TrainTime's team still builds every three weeks. The App Store shows six releases between 4 November and 16 December 2026.
- Whether Bluesky's accessibility lint plugin works with Expo's current ESLint set-up.
- Why Bluesky dropped MobX, turned the new architecture off, and left `expo-video`: its pull requests don't say.
