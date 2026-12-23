# Store rules and building without Xcode

Research for [issue 4](https://github.com/papito/altitude-glide/issues/4), feeding [Release route](https://github.com/papito/altitude-glide/issues/13). All pages were read on 23 December 2026. Prices and policies change, so check them again before paying or submitting. Nothing here is legal advice.

"My reading" marks an inference. [Unconfirmed](#unconfirmed) lists what no primary source settled.

## What this means for the release decision

- **No Xcode or Android Studio is needed to ship.** [Expo Build](https://docs.expo.dev/build/introduction/), [formerly EAS Build](https://docs.expo.dev/eas-to-expo/), builds and signs both apps in the cloud, and Expo Submit uploads them. The free plan allows 15 Android and 15 iOS builds a month.
- **The first Apple payment comes early.** Without Xcode, Glide's own build can't run on an iPhone until the $99 a year is paid. Before that, an iPhone can run Glide only inside Expo Go. Android has no such limit.
- **Google is the slow store.** A new personal account must keep at least 12 testers in a closed test for 14 days in a row, then apply for production access. Organization accounts are not subject to this, but need a D-U-N-S number. Launching both stores together means starting Google first.
- **A public demo server is a standing cost.** Both stores require a working login. Google wants it to work at all times and from anywhere, not only during a review.
- **The account type decides what becomes public.** A personal account shows the owner's legal name in both stores. An organization account shows the organization's name, and on Google Play also its address and phone number.
- **Plain HTTP is allowed but must be justified to Apple.** Immich, Jellyfin and Home Assistant all ship with Apple's HTTP protection turned off.
- **An APK outside Google Play will need a verified developer from 2027**, or users face a one-day wait to install it. A Play Console account covers this. If the Play version and the APK are to update each other, their shared signing key must be settled before the first open or production release.
- **The name "Glide" alone is probably not available on the App Store.** Two apps in the US store already have exactly that name.

### Costs

| Item | Cost |
| --- | --- |
| Apple Developer Program | [$99 a year](https://developer.apple.com/programs/enroll/) |
| Google Play Console | [$25 once](https://support.google.com/googleplay/android-developer/answer/6112435) |
| Expo Build, free plan | [$0: 15 Android and 15 iOS builds a month](https://expo.dev/pricing.md) |
| Expo Build, Starter plan | [$19 a month with $45 of build credit](https://expo.dev/pricing.md); then $1 per Android and $2 per iOS build on medium workers |
| GitHub Actions, including macOS | [Free for public repos on standard runners](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| GitHub Releases, F-Droid | $0 |
| Demo server | Hosting and upkeep; not priced here |

## Reviewing an app that needs a server

**Apple**

- Apps with accounts must come with [an active demo account or a fully featured demo mode](https://developer.apple.com/app-store/review/guidelines/), and the backend must be live during review.
- Guideline 2.1(a) is narrower: a demo mode can replace the account only when legal or security obligations prevent one, and [only with Apple's prior approval](https://developer.apple.com/app-store/review/guidelines/). A demo server is the safer route.
- The demo login goes in App Store Connect and [must not expire](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information). A Notes field holds setup steps, such as which server address to enter.
- Over 40% of unresolved review issues fall under 2.1, App Completeness. Apple says it reviews [at least 50% of submissions within 24 hours and 90% within 48](https://developer.apple.com/distribute/app-review/).

**Google**

- An [active demo account](https://support.google.com/googleplay/android-developer/answer/10788890) and everything else needed to review the app must be supplied before submitting.
- The login must be [accessible at all times, reusable, valid from any location, free of one-time codes, and described in English](https://support.google.com/googleplay/android-developer/answer/15748846).
- Reviews can take [up to seven days, or longer in exceptional cases](https://support.google.com/googleplay/android-developer/answer/9859751).

**Comparable apps**

| App | Public demo server | Seller on the App Store |
| --- | --- | --- |
| Immich | Yes. The [README](https://github.com/immich-app/immich#demo) gives the address to type into the mobile app, with an email and password | [A company](https://apps.apple.com/us/app/immich/id1613945652) |
| Jellyfin | Yes, [the only server the project offers](https://github.com/jellyfin/jellyfin.org/blob/master/docs/general/community-standards/servers.md). Its Swiftfin app also uses it for [store screenshots](https://github.com/jellyfin/Swiftfin/blob/main/Tools/Screenshots/Tests/ScreenshotTests.swift) | [An individual, by name](https://apps.apple.com/us/app/jellyfin-mobile/id1480192618) |
| Home Assistant | A [browser demo](https://demo.home-assistant.io). No public login for the mobile app was found | [A company](https://apps.apple.com/us/app/home-assistant/id1099568401) |

Immich and Jellyfin both say in their store descriptions that users must run their own server. No published review notes were found for any of the three.

Jellyfin for iOS is the closest match: it is [built with Expo](https://github.com/jellyfin/jellyfin-ios).

For Glide, the demo server needs (my reading):

- a public HTTPS address, given as a hostname, because apps must work on [IPv6-only networks](https://developer.apple.com/app-store/review/guidelines/) (2.5.5);
- an account that can't damage the demo Library and that several people can use at once;
- photos and videos that Glide has the right to show publicly;
- an Altitude version that matches the Glide build under review.

## App Review rules that could block Glide

| Rule | Risk for Glide |
| --- | --- |
| [4.2 Minimum functionality](https://developer.apple.com/app-store/review/guidelines/) | Low for native screens. The rule targets repackaged websites. Apple also warns that an app that [applies only to a small niche market may not be approved](https://developer.apple.com/distribute/app-review/) |
| [4.2.3](https://developer.apple.com/app-store/review/guidelines/): the app should work without installing another app | Low. The comparable apps all need a server and are in the store |
| [2.1 Completeness](https://developer.apple.com/app-store/review/guidelines/) | The likeliest rejection: demo server down, or reviewer unable to log in |
| [5.1.1(v)](https://developer.apple.com/app-store/review/guidelines/) and [Google's account rule](https://support.google.com/googleplay/android-developer/answer/13327111): apps that let users create an account must let them delete it | Not triggered by login alone. For Google, a link from the app to a sign-up page elsewhere also counts as account creation |
| [2.4.1](https://developer.apple.com/app-store/review/guidelines/): iPhone apps should run on iPad | Expo says Apple [may reject apps that render badly on an iPad](https://docs.expo.dev/distribution/app-stores/), even if they don't target it |
| [Google's photo permission policy](https://support.google.com/googleplay/android-developer/answer/16935362) | Reading all of a phone's photos is allowed only for apps built around that, and must be declared. Glide only saves photos, but `expo-media-library` [asks for every permission by default](https://docs.expo.dev/versions/latest/sdk/media-library/), so the build must leave the read permissions out |

### Plain HTTP

**iOS.** App Transport Security (ATS) blocks plain HTTP by default. There are two ways to allow it:

| Setting | Covers | Justify to Apple? |
| --- | --- | --- |
| [`NSAllowsLocalNetworking`](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowslocalnetworking) | Bare names such as `nas`, `.local` names, and IP addresses. From iOS 17, IP addresses are no longer allowed by default and Apple says to list them or their ranges | No |
| [`NSAllowsArbitraryLoads`](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowsarbitraryloads) | Everything, including full names such as `http://photos.example.com` | [Yes, and it may trigger extra review](https://developer.apple.com/documentation/security/preventing-insecure-network-connections) |

- If both are set, iOS ignores `NSAllowsArbitraryLoads`. Expo's template [sets the local one](https://github.com/expo/expo/blob/main/templates/expo-template-bare-minimum/ios/HelloWorld/Info.plist), so turning on the broad one also means removing the local one.
- Apple's list of acceptable reasons includes connecting to [a server managed by someone else that doesn't support secure connections](https://developer.apple.com/documentation/security/preventing-insecure-network-connections). That fits Glide.
- [Immich](https://github.com/immich-app/immich/blob/main/mobile/ios/Runner/Info.plist), [Jellyfin](https://github.com/jellyfin/jellyfin-ios/blob/master/ios/Jellyfin/Info.plist) and [Home Assistant](https://github.com/home-assistant/iOS/blob/main/Sources/App/Resources/Info.plist) all use the broad setting.
- iOS also asks the user before an app reaches the local network, and Glide must [explain why](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy). The first request may fail before the user answers.

**Android.** Plain HTTP is [off by default from Android 9](https://developer.android.com/privacy-and-security/security-config). Expo turns it on with [`usesCleartextTraffic`](https://docs.expo.dev/versions/latest/sdk/build-properties/). No Google Play rule against it was found. Apps that target Android 17 must also [ask permission to use the local network](https://developer.android.com/privacy-and-security/local-network-permission). Expo SDK 58 [targets Android 16](https://docs.expo.dev/versions/latest/), so this comes later.

### Updates sent outside the stores

- Apple lets an app download interpreted code, such as JavaScript, if it [doesn't change the app's primary purpose](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) (license agreement, 3.3.1 B). Guideline 2.5.2 still bans downloading code that adds or changes features.
- Google bans self-updating but [exempts interpreted code](https://support.google.com/googleplay/android-developer/answer/16559646) that otherwise follows its policies.
- Expo Update is free for [1,000 monthly users](https://expo.dev/pricing.md). Expo says apps that include it must [declare crash data to Apple](https://docs.expo.dev/distribution/app-stores/).
- Jellyfin for iOS [has these updates turned off](https://github.com/jellyfin/jellyfin-ios/blob/master/app.json).

## Privacy forms

Both stores require the form, and a privacy policy linked [from the listing and inside the app](https://support.google.com/googleplay/android-developer/answer/9859455), even when nothing is collected ([Apple's rule](https://developer.apple.com/app-store/review/guidelines/), 5.1.1(i)).

The two stores define "collect" differently:

- **Apple:** sending data off the device in a way that lets [you or your third-party partners](https://developer.apple.com/app-store/app-privacy-details/) access it beyond the request. Data that goes only to the user's own server fits "Data Not Collected" (my reading).
- **Google:** [transmitting data from the app off the user's device](https://support.google.com/googleplay/android-developer/answer/10787469). No exception for a server the user runs was found. Data used only in memory to answer a request must be entered in the form but isn't shown publicly.

Comparable apps answer differently, so there is no settled practice:

| App | Apple label | Google Data safety |
| --- | --- | --- |
| Immich | [Data Not Collected](https://apps.apple.com/us/app/immich/id1613945652) | [Photos and videos, device IDs; encrypted in transit](https://play.google.com/store/apps/details?id=app.alextran.immich) |
| Jellyfin | [Identifiers, not linked to the user](https://apps.apple.com/us/app/jellyfin-mobile/id1480192618) | [No data collected; not encrypted](https://play.google.com/store/apps/details?id=org.jellyfin.mobile) |
| Home Assistant | [Usage data, not linked to the user](https://apps.apple.com/us/app/home-assistant/id1099568401) | [Device IDs; encrypted in transit](https://play.google.com/store/apps/details?id=io.homeassistant.companion.android) |

- Google asks whether **all** collected data is encrypted in transit. An app that supports plain HTTP can't say yes (my reading).
- Data collected by a crash reporter or analytics library must be declared as well ([Apple](https://developer.apple.com/app-store/app-privacy-details/), [Google](https://support.google.com/googleplay/android-developer/answer/10787469)).
- Both stores also ask for a content or age rating. Apple asks about encryption too, and Expo can [fill in the usual answer](https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/).

## Developer accounts

| | Apple individual | Apple organization | Google personal | Google organization |
| --- | --- | --- | --- | --- |
| Cost | $99 a year | $99 a year; [some nonprofits can get a waiver](https://developer.apple.com/programs/enroll/) | $25 once | $25 once |
| Needs | Legal name, two-factor login | [Legal entity, D-U-N-S number, website, work email on its domain](https://developer.apple.com/programs/enroll/). No trade names | Possibly a [government ID](https://support.google.com/googleplay/android-developer/answer/6112435), and [a real Android phone](https://support.google.com/googleplay/android-developer/answer/14316361) with Android 10 or later | [D-U-N-S number](https://support.google.com/googleplay/android-developer/answer/13628312), website, phone |
| Shown publicly | [Legal name, as the seller](https://developer.apple.com/programs/enroll/) | Organization name | [Legal name, country, developer email](https://support.google.com/googleplay/android-developer/answer/13628312). Full address if the app earns money | [Legal name, D-U-N-S number, address, email, phone](https://support.google.com/googleplay/android-developer/answer/13628312) |
| Testing before release | None | None | [12 testers for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) | None |

- A D-U-N-S number is free and can take [up to 30 days](https://support.google.com/googleplay/android-developer/answer/13628312).
- In the EU, a "trader" must also show an address, phone number and email on the App Store. Apple says a hobbyist with [no intention of making money from the app may not be a trader](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements). Each developer must decide and declare this.
- Google's developer name can differ from the legal name, but the legal name is shown as well.
- An app can move to another account later in [both](https://developer.apple.com/help/app-store-connect/transfer-an-app/app-transfer-criteria) [stores](https://support.google.com/googleplay/android-developer/answer/6230247), so starting as an individual isn't final.

**Google's closed test** applies to personal accounts created after 13 November 2023. The testers must stay opted in for 14 days in a row. The application for production access then [usually takes seven days or less](https://support.google.com/googleplay/android-developer/answer/14151465) and asks about tester recruitment, feedback and changes made. With reviews, expect three to five weeks from the first closed build (my sum).

## Test tracks

| Track | Testers | Expiry | Review |
| --- | --- | --- | --- |
| [TestFlight internal](https://developer.apple.com/testflight/) | 100, all users of your App Store Connect team | [90 days per build](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview) | No |
| [TestFlight external](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers) | 10,000, by email or public link | 90 days per build | Yes: full for the first build of a version, often lighter after that. Needs the demo login |
| [Play internal](https://support.google.com/googleplay/android-developer/answer/9845334) | 100, by email | None stated | May skip review. No Data safety form |
| [Play closed](https://support.google.com/googleplay/android-developer/answer/9845334) | Email lists of 2,000 each, or Google Groups of any size | None stated | Assume yes: the exemption is given only for internal tests |
| [Play open](https://support.google.com/googleplay/android-developer/answer/9845334) | Anyone | None stated | As above. A new personal account gets it only [after production access](https://support.google.com/googleplay/android-developer/answer/14151465) |

TestFlight needs the paid Apple account.

## Building with neither Xcode nor Android Studio

**What Expo Build covers**

- It compiles in the cloud with [no native build tools on the Mac](https://docs.expo.dev/develop/development-builds/introduction/), creates and stores the signing keys, and [submits to both stores](https://docs.expo.dev/submit/ios/).
- Its servers already have [Xcode 27](https://docs.expo.dev/build-reference/infrastructure/). Apple requires [Xcode 26 or later](https://developer.apple.com/support/upcoming-requirements/).
- Free plan limits: [45 minutes per build, one macOS job at a time, and a low-priority queue that can exceed 90 minutes at peak times](https://expo.dev/pricing.md). When the quota runs out, builds [stop until the first of the next month](https://docs.expo.dev/billing/faq/); the free plan never charges extra.
- During development, JavaScript changes [don't need a new build](https://docs.expo.dev/develop/development-builds/introduction/), so the quota goes mainly on native changes and releases.

**What runs on a real phone before paying Apple**

| Way | Phone | Limits |
| --- | --- | --- |
| [Expo Build APK](https://docs.expo.dev/build-reference/apk/) | Android | None found. Installs from a link, with no paid account |
| [Expo Go](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) | Android, iPhone | Only the native libraries built into Expo Go, and only the latest SDK on an iPhone. It [allows plain HTTP](https://github.com/expo/expo/blob/main/apps/expo-go/ios/Exponent/Supporting/Info.plist). Expo calls it a learning tool, not one for production apps |
| [Xcode with a free Apple account](https://developer.apple.com/help/account/basics/about-your-developer-account) | iPhone | Needs Xcode. Three devices, three apps per device, and a rebuild every 7 days |

- Expo Build [can't make an iPhone build without the paid account](https://docs.expo.dev/develop/development-builds/introduction/).
- The App Store version of Expo Go can fall behind. In May 2026 it was [stuck on SDK 54 while SDK 55 waited for Apple's approval](https://expo.dev/changelog/expo-go-and-app-store-may-2026). It is [now on SDK 58](https://apps.apple.com/us/app/expo-go/id982107779), the latest.
- [Expo Simulators](https://docs.expo.dev/eas/simulators/how-to/work-without-a-mac/) runs an iPhone simulator in the browser without Xcode. It needs a paid plan: [$0.10 a minute, with 60 minutes a month included until 2027](https://expo.dev/pricing.md).

**Alternatives to Expo Build**

| Way | For | Against |
| --- | --- | --- |
| Install [Xcode 27.3](https://apps.apple.com/us/app/xcode/id497799835) (free, about a 3 GB download before simulators) | Free iPhone testing, local simulator, no build quota | Needs [macOS 26.6 or later](https://developer.apple.com/xcode/system-requirements), and disk space |
| Android [command-line tools](https://developer.android.com/studio) without Android Studio | Free [local builds](https://docs.expo.dev/build-reference/local-builds/) | Java, the SDK and the NDK to install and maintain |
| GitHub Actions | Free for this public repo, with [Xcode 27 runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). [Jellyfin](https://github.com/jellyfin/jellyfin-ios/blob/master/.github/workflows/publish-beta.yml) and [Immich](https://github.com/immich-app/immich/blob/main/.github/workflows/build-mobile.yml) release this way with fastlane | Signing keys and scripts to set up and maintain |

## Installing on Android outside Google Play

**The rule that changes this.** From 2027, certified Android phones will [install only apps registered by a verified developer](https://developer.android.com/developer-verification/guides). Four countries already enforce it for apps from some stores. The global rollout starts in January 2027 and reaches [other stores by March](https://developer.android.com/developer-verification/guides/distributor-resources). Direct downloads are included, but no date is given for them.

- A Play Console account counts as verified and can [register apps shipped elsewhere](https://developer.android.com/developer-verification/guides/google-play-console). Without one, a separate account costs [$25](https://support.google.com/android-developer-console/answer/16561738), or nothing for [up to 50 devices](https://developer.android.com/developer-verification/guides/limited-distribution).
- Users can still install unregistered apps after a one-time setup that includes [a restart and a one-day wait](https://developer.android.com/developer-verification/guides/faq).

**Signing keys.** Android won't update an app with a version [signed by a different key](https://f-droid.org/en/docs/Submitting_to_F-Droid_Quick_Start_Guide/); the user must reinstall. By default Google creates the Play key. To keep one key everywhere, either publish the APK downloaded from Play Console or [give Google a copy of your own key](https://support.google.com/googleplay/android-developer/answer/9842756). This must be done before the first open or production release.

| Way | For | Against |
| --- | --- | --- |
| APK on GitHub Releases | Little work. Works before Google's 14-day test is done. [Immich](https://github.com/immich-app/immich/releases), [Jellyfin](https://github.com/jellyfin/jellyfin-android/releases) and [Home Assistant](https://github.com/home-assistant/android/releases) all do it | No automatic updates without a tool such as Obtainium |
| [IzzyOnDroid](https://izzyondroid.org/docs/general/AppInclusionPolicy/) | Picks up the APK from GitHub Releases, signed with your key | About 30 MB per app. Plain HTTP only where necessary, such as home network media |
| [F-Droid](https://f-droid.org/en/docs/Inclusion_Policy/) | Well known to people who self-host. The three comparable apps are there | Most work, as below |

F-Droid in detail:

- It builds from source and bans Google Play Services, Firebase and proprietary trackers. It accepts the [prebuilt Hermes engine](https://f-droid.org/en/docs/Inclusion_Policy/) that Expo apps use.
- Expo is workable: 70 build recipes in [F-Droid's data](https://gitlab.com/fdroid/fdroiddata) mention it (my search).
- An app should have been [developed in public for six months](https://f-droid.org/en/docs/Inclusion_Policy/), unless it already has users.
- It usually signs with its own key, which must also be [registered with Google](https://developer.android.com/developer-verification/guides/open-source-app-registration). Reproducible builds avoid this.
- New versions arrive late: two to four days after the GitHub release for the latest [Immich](https://f-droid.org/en/packages/app.alextran.immich/), [Jellyfin](https://f-droid.org/en/packages/org.jellyfin.mobile/) and [Home Assistant](https://f-droid.org/en/packages/io.homeassistant.companion.android.minimal/) versions listed there.
- Glide's Apache 2.0 license qualifies. GitHub finds no license file in [papito/altitude](https://github.com/papito/altitude), and F-Droid labels apps that [depend entirely on a proprietary network service](https://f-droid.org/en/docs/Anti-Features/). Whether that would apply is a question for F-Droid.

## The name "Glide"

**App Store**

- Apple asks for [a unique name of at most 30 characters](https://developer.apple.com/app-store/review/guidelines/) (2.3.7), and a name can be used by [one app per localization](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app).
- The US store already has [Glide](https://apps.apple.com/us/app/glide/id6761462970) (an internet provider's customer app) and [GLIDE](https://apps.apple.com/us/app/glide/id1640670997) (salon bookings). Both are also in the UK and German stores.
- At least 15 more US apps have names that start with "Glide", such as "Glide AI" and "Glide: Send Files Nearby". So a longer name built on "Glide" is common.
- An app can't use [another developer's product name](https://developer.apple.com/app-store/review/guidelines/) without approval (4.1(c)).

**Google Play**

- No rule that names must be unique was found. The limit is [30 characters](https://support.google.com/googleplay/android-developer/answer/9898842).
- Titles and icons must not be [so similar to an existing product that users may be misled](https://support.google.com/googleplay/android-developer/answer/9888374).
- The biggest one found is [Glide - Video Chat Messenger](https://play.google.com/store/apps/details?id=com.glidetalk.glideapp), with over 10 million downloads.

**Elsewhere**

- [Glide](https://github.com/bumptech/glide) is a widely used Android image library, not a store app. Expo's own image component [uses it on Android](https://docs.expo.dev/versions/latest/sdk/image/), so the library will be among this app's dependencies and probably in its crash logs. Searches for "Glide", "Android" and "images" will probably find the library first.
- [Glide](https://www.glideapps.com) is also an app builder.

The likely problems are getting the bare name on the App Store and being found in search, more than breaking a store rule (my reading). A name with a qualifier, up to 30 characters, avoids the first. Trademarks were not checked.

## Unconfirmed

- What Immich, Jellyfin and Home Assistant tell reviewers, and whether they were ever rejected over the demo server.
- Whether "Glide" is refused in App Store Connect. Only creating the app record would show it.
- Whether `NSAllowsLocalNetworking` alone allows every private IP address on iOS 17 and later. Apple's page can be read both ways, so test it on a phone.
- How Google wants a server run by the user declared.
- Whether Google reviews every closed test release.
- When Google starts checking APKs downloaded directly, such as from GitHub.
- The size of Glide's APK, which decides whether IzzyOnDroid fits.
- How long F-Droid takes to accept a new app.

## New questions

- If the Google account is a new personal one, which 12 or more people with Android phones can stay in a closed test for 14 days?
- What name goes on the store listing?
- Will Altitude get an open source license? It matters only for F-Droid.
- Does v1 collect crash data? It changes both privacy forms.
