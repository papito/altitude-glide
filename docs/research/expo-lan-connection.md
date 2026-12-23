# Connecting Expo to a LAN server

Research for [issue 2](https://github.com/papito/altitude-glide/issues/2), checked on 2026-12-23. It feeds
[Server setup and connection](https://github.com/papito/altitude-glide/issues/7) and
[Login and sessions](https://github.com/papito/altitude-glide/issues/8).

**Versions.** Expo SDK 58 (`expo` 58.1.5, React Native 0.88.2, `expo-image` 58.0.19, `expo-video` 58.0.14,
`expo-secure-store` 58.0.4). It compiles against Android API 37 and
[targets API 36](https://docs.expo.dev/versions/v58.0.0/#support-for-android-and-ios-versions). SDK 59 is in beta, with a
stable release [planned for early January](https://expo.dev/changelog/sdk-59-beta).

**How sure each claim is.** A claim with a link comes from that source. **Measured** means a test program run on macOS
27.2 with Apple's `URLSession` and `AVPlayer`, not on an iPhone. **Unconfirmed** means no primary source settled it.

## What it means for the decisions

### Server setup and connection

- **Expo's defaults don't reach every address that Altitude users have.** On iOS they allow plain HTTP to `http://nas:8080`,
  `nas.local` and private IP addresses. They block `nas.lan`, a Tailscale `100.x` address, a `*.ts.net` name and the
  user's own domain. Allowing any address means turning off App Transport Security (ATS) for the whole app and
  justifying that to App Review.
- **Android's release builds block all plain HTTP until the app opts in**, for every host or for hosts named at build
  time. Debug builds allow it, so the fault shows only in a release build.
- **The app can't make a self-signed certificate work without native code.** A private CA can work if the user installs
  it on the phone; Android needs a build setting too.
- **A refused local network permission looks like a network failure** on both platforms. iOS has no general way to ask
  whether it was granted.
- **Android gets the same permission soon.** It applies once the app targets API 37, which is the default in SDK 59.
- **Discovery needs a development build, the local network permission and server work**, as Altitude does not advertise
  itself.

### Login and sessions

- **An `Authorization` header works for images, video and seeking on both platforms, but iOS drops it on a redirect**,
  even to the same server. Altitude's content route redirects when an edited image's revision is out of date.
- **A refused image request gets the login page, not a 401.** Altitude redirects any request outside `/api/` that
  does not accept JSON.
- **A 4 KB token should fit in `expo-secure-store`.** Expo found no practical limit, and none is documented.
- **On iOS the token outlives an uninstall, and by default moves to a new phone** with an encrypted backup. On Android it
  does neither.

## Plain HTTP

### iOS

ATS blocks plain HTTP unless a key in `Info.plist` allows it. Expo's template sets
[`NSAllowsLocalNetworking` to true and `NSAllowsArbitraryLoads` to false](https://unpkg.com/expo-template-bare-minimum@58.0.41/ios/HelloWorld/Info.plist).

Measured, with a plain HTTP request under each setting:

| Address | Expo's default | With named exceptions | `NSAllowsArbitraryLoads` alone |
|---|---|---|---|
| `nas` (no dot) | Allowed | Allowed | Allowed |
| `10.x`, `172.16.x`, `192.168.x`, `169.254.x` | Allowed | Allowed | Allowed |
| IPv6 in `fd00::/8`, which includes Tailscale's | Allowed | Allowed | Allowed |
| `100.64.0.0/10`, Tailscale's IPv4 range | Blocked | Allowed | Allowed |
| `nas.lan`, `nas.home.arpa`, `nas.<tailnet>.ts.net` | Blocked | Allowed | Allowed |
| `photos.example.com`, or a public IP address | Blocked | Blocked | Allowed |

`.local` was not measured; Apple says
[`NSAllowsLocalNetworking` covers it](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowslocalnetworking).
The same page says the key covers IP addresses, without saying that `100.x` and public ones stay blocked. Repeat the
test on an iPhone before relying on the table.

The options:

| Option | For | Against |
|---|---|---|
| Expo's default | No justification needed | Fails for many real addresses. The app must say why, as the user's browser may open them |
| Default plus `NSExceptionDomains` for `100.64.0.0/10`, `ts.net`, `lan` and `home.arpa` | Covers the common home and Tailscale addresses | Needs a justification. Never covers a user's own domain |
| `NSAllowsArbitraryLoads` | Any address works | Needs a justification. Also drops ATS's [extra checks on HTTPS](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowsarbitraryloads), such as the minimum TLS version |

- [`NSExceptionDomains`](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsexceptiondomains)
  takes domains, IP addresses and CIDR ranges (iOS 17 and later). They are fixed at build time.
- iOS [ignores `NSAllowsArbitraryLoads` when `NSAllowsLocalNetworking` is present](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowsarbitraryloads),
  so the third option must remove Expo's key. Measured: with both set, the result is the same as Expo's default.
- Set these under [`ios.infoPlist`](https://docs.expo.dev/versions/v58.0.0/config/app/#infoplist). Expo
  [merges only the top level](https://unpkg.com/@expo/config-plugins@58.0.15/build/plugins/withIosBaseMods.js), so an
  `NSAppTransportSecurity` given there replaces the template's entirely.

**App Review.** Apple [asks for a justification](https://developer.apple.com/documentation/security/preventing-insecure-network-connections)
of `NSAllowsArbitraryLoads` and of `NSExceptionAllowsInsecureHTTPLoads`, and says that either may bring extra review.
`NSAllowsLocalNetworking` is not on that list. Two of Apple's examples of an acceptable reason are close to Glide's
case: a server "managed by another entity that doesn't support secure connections", and devices that can't be upgraded
"and that must be accessed using public host names". Whether a reviewer accepts them for Glide is unconfirmed.

App Review also needs [a working login and a back end that is on](https://developer.apple.com/app-store/review/guidelines/),
so Glide needs a server that reviewers can reach, or a demo mode.

### Android

- Plain HTTP is [off by default for apps that target API 28 or later](https://developer.android.com/guide/topics/manifest/application-element#usesCleartextTraffic).
- [`expo-build-properties`](https://docs.expo.dev/versions/v58.0.0/sdk/build-properties/) turns it on for every host with
  `android.usesCleartextTraffic`.
- Expo's template already turns it on [in debug builds](https://unpkg.com/expo-template-bare-minimum@58.0.41/android/app/src/debug/AndroidManifest.xml).
- That attribute is being deprecated, and will be
  [ignored for apps that target API 38 or later](https://developer.android.com/guide/topics/manifest/application-element#usesCleartextTraffic).
  The replacement is a [Network Security Configuration](https://developer.android.com/privacy-and-security/security-config)
  file. Expo has no option for one in SDK 58, nor in the SDK 59 beta of `expo-build-properties`, so it needs a small config
  plugin.
- That file can allow plain HTTP for all hosts or for named ones. The names are fixed at build time, so a server the user
  types in needs "all hosts".

Google Play's data safety form lets an app
[declare encryption in transit only if it covers all the user data it sends](https://support.google.com/googleplay/android-developer/answer/10787469).
Whether data sent to the user's own server counts is unconfirmed.

## HTTPS with a self-signed certificate or a private CA

| Case | iOS | Android |
|---|---|---|
| Self-signed, nothing installed on the phone | Fails | Fails |
| Private CA that the user installed | Works once the user also [turns on full trust](https://support.apple.com/en-us/102390) for it | Ignored by default. Works if the build [trusts user-added CAs](https://developer.android.com/privacy-and-security/security-config) |
| Public CA, for example through [Tailscale's HTTPS](https://tailscale.com/kb/1153/enabling-https) | Works | Works |

- **iOS.** ATS accepts a root certificate [installed by the user](https://developer.apple.com/documentation/security/preventing-insecure-network-connections).
  The server's certificate must still [meet Apple's rules](https://support.apple.com/en-us/103769): the name in the
  Subject Alternative Name, the `serverAuth` usage, and at most 825 days of validity. Measured: a self-signed certificate
  fails with error -1202, with or without `NSAllowsArbitraryLoads`.
- **Android.** Trusting user-added CAs takes `<certificates src="user"/>` in the Network Security Configuration: a config
  plugin, but no native code.
- **No JavaScript setting accepts a certificate.** "Trust this server anyway" means native code for `fetch`, images and
  video separately on iOS. On Android, `fetch` and `expo-image` share
  [React Native's HTTP client factory](https://unpkg.com/react-native@0.88.2/ReactAndroid/src/main/java/com/facebook/react/modules/network/OkHttpClientProvider.kt),
  while `expo-video` [builds its own client](https://unpkg.com/expo-video@58.0.14/android/src/main/java/expo/modules/video/utils/DataSourceUtils.kt).
- Whether a self-signed certificate that is not a CA can be installed and trusted on an iPhone is unconfirmed.

## The local network permission

### iOS

All from Apple's [TN3179](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy)
unless another source is linked.

- **When it is asked for.** At the app's first local network operation: a TCP connection to an address on the phone's own
  network, resolving a `.local` name, or any Bonjour call. HTTP and HTTPS are the same. An operation in the background is
  denied without a prompt if the user has not answered one yet.
- **What a VPN does.** A local network is one on an interface that can broadcast. Wi-Fi and Ethernet are; cellular and VPN
  are not. So a server reached through a Tailscale or WireGuard tunnel should need no permission. The same server reached
  over home Wi-Fi does, and so does any `.local` name. Apple doesn't name Tailscale, and this was not tested on a phone.
- **The first request may fail while the prompt is still open.** The app has to retry. Expo's `fetch`
  [does not set `waitsForConnectivity`](https://unpkg.com/expo@58.1.5/ios/Expo/Fetch/ExpoFetchModule.swift), which would make
  iOS wait.
- **What a refusal looks like.** A general check does not exist. Apple documents an exact signal only for its Network
  framework and for Bonjour, and `fetch` uses neither. In Expo the app gets
  [`fetch failed:`](https://unpkg.com/expo@58.1.5/src/winter/fetch/FetchErrors.ts) and iOS's
  [translated message](https://unpkg.com/expo-modules-core@58.2.4/ios/Core/Exceptions/UnexpectedException.swift), with no error
  code. Developer reports on Apple's forums give the code as -1009, the one for being offline; the threads themselves
  could not be opened, so this is unconfirmed.
- **After a refusal** the user has to change it in Settings > Privacy & Security > Local Network. iOS doesn't ask again.
- The app should set [`NSLocalNetworkUsageDescription`](https://developer.apple.com/documentation/bundleresources/information-property-list/nslocalnetworkusagedescription),
  the text in the prompt. A development build [adds its own and a release build strips it](https://unpkg.com/expo-dev-launcher@58.1.1/plugin/src/withDevLauncher.ts),
  so a missing text shows only in release.
- The simulator has no local network permission. Test on a phone.

Two libraries can tell the app whether access was granted, by trying a Bonjour call: `react-native-zeroconf` (below) and
[`@generac/react-native-local-network-permission`](https://github.com/neurio/react-native-local-network-permission).

### Android

- Android 17 adds a runtime permission, `ACCESS_LOCAL_NETWORK`, [for apps that target API 37](https://developer.android.com/privacy-and-security/local-network-permission).
  Without it, connections to the local network are blocked and typically time out.
- **SDK 58 targets API 36**, so access is granted without asking. Don't declare the permission there: on Android 17,
  [declaring it removes that grant](https://github.com/expo/expo/pull/49813). React Native's debug build declares it, so a
  debug build asks and a release build doesn't.
- **SDK 59 [targets API 37](https://expo.dev/changelog/sdk-59-beta)**, so Glide would have to declare it and ask. React
  Native already [has the constant](https://unpkg.com/react-native@0.88.2/Libraries/PermissionsAndroid/PermissionsAndroid.js).
- Google Play [requires API 36 today](https://developer.android.com/google/play/requirements/target-sdk). That page gives no
  date for 37 yet.
- **VPN: Android may differ from iOS.** Its [source](https://android.googlesource.com/platform/packages/modules/Connectivity/+/refs/heads/main/service/src/com/android/server/ConnectivityService.java)
  applies the rule to each interface with no exception for a VPN, and its
  [list of local ranges](https://android.googlesource.com/platform/packages/modules/Connectivity/+/refs/heads/main/staticlibs/framework/com/android/net/module/util/NetworkStackConstants.java)
  includes `100.64.0.0/10`. So a Tailscale address may need the permission. Unconfirmed on a phone.
- React Native's Android HTTP client has [no connection timeout](https://unpkg.com/react-native@0.88.2/ReactAndroid/src/main/java/com/facebook/react/modules/network/OkHttpClientProvider.kt).
  The app must set its own, or a blocked connection hangs.

## Finding a server on the network

[`react-native-zeroconf`](https://github.com/Apercu/react-native-zeroconf) is the one to consider. Version 0.17.7 was
published on 2026-10-29, and npm counts about 75,000 downloads a week. It
[works in Expo development builds, not in Expo Go](https://github.com/Apercu/react-native-zeroconf/blob/master/docs/Installation-Expo.md),
and needs no config plugin. Its docs say it was tested with SDK 54; a 1.0 release candidate covers SDK 55 and later. SDK 58
is not named, so try it first.

The others are maintained but little used: `@inthepocket/react-native-service-discovery` 0.3.2 (about 2,000 a week) and
`@dawidzawada/bonjour-zeroconf` 2.3.0 (about 1,000). Expo has no module of its own for this.

What it costs:

- **iOS** needs each service type listed in `NSBonjourServices`, and the local network permission
  ([TN3179](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy)). Scanning for
  one listed type does not need Apple's multicast entitlement.
- **Android 17** has a [system picker](https://developer.android.com/privacy-and-security/local-network-permission) that
  finds a server without the permission. None of these libraries' READMEs mentions it.
- **Altitude** would have to advertise a service; its code and docs have nothing for this. Whether that works from its
  Docker setup was not checked.
- Discovery finds nothing over a VPN that doesn't carry multicast. Typing an address has to work anyway.

## An `Authorization` header on images and video

Both components take `headers` on their source:
[`expo-image`](https://docs.expo.dev/versions/v58.0.0/sdk/image/#imagesource) and
[`expo-video`](https://docs.expo.dev/versions/v58.0.0/sdk/video/#videosource).

| | iOS | Android |
|---|---|---|
| Image | [Sent](https://unpkg.com/expo-image@58.0.19/ios/Utils/ImageUtils.swift) | [Sent](https://unpkg.com/expo-image@58.0.19/android/src/main/java/expo/modules/image/records/SourceMap.kt) |
| Video, with range requests and seeking | Sent (measured) | [Sent on every request](https://github.com/androidx/media/blob/release/libraries/datasource_okhttp/src/main/java/androidx/media3/datasource/okhttp/OkHttpDataSource.java) |
| After a redirect to the same server | **Dropped** (measured) | [Kept](https://raw.githubusercontent.com/square/okhttp/parent-4.9.2/okhttp/src/main/kotlin/okhttp3/internal/http/RetryAndFollowUpInterceptor.kt) |
| After a redirect to another server | Dropped (measured, with another port on the same host) | Dropped |

`expo-image` makes no range requests of its own; it loads the whole image.

Weak points on iOS:

- **Redirects.** WebKit's developers [traced the same loss to Apple's network layer](https://bugs.webkit.org/show_bug.cgi?id=230935)
  and fixed it in Safari only. Altitude's content route
  [answers an outdated `v` with a 302](https://github.com/papito/altitude/blob/trunk/altitude/src/altitude/core/routes/web/ContentViewController.scala),
  so that request would arrive with no login.
- **`URLSession`.** Apple says [not to set `Authorization` by hand](https://developer.apple.com/documentation/foundation/nsurlrequest),
  as the system may ignore or drop it. Every direct request measured did send it.
- **Video.** `expo-video` passes headers through
  [`AVURLAssetHTTPHeaderFieldsKey`](https://unpkg.com/expo-video@58.0.14/ios/VideoAsset.swift), which is missing from
  [Apple's list of options](https://developer.apple.com/documentation/avfoundation/avurlasset-initialization-options).

**A refused request.** Altitude [answers with a 302 to the login page](https://github.com/papito/altitude/blob/trunk/altitude/src/altitude/core/routes/decorators.scala)
unless the path is under `/api/` or the request accepts JSON. An image or video request does neither, so it gets HTML with a
200. Glide could not tell an expired login from a broken file.

The ways to authorize media:

| | For | Against |
|---|---|---|
| Header | One way for the API and all media. Works on both platforms | Lost on an iOS redirect |
| Cookie | Survives an iOS redirect (measured). iOS sends it with [images](https://unpkg.com/expo-image@58.0.19/ios/ImageView.swift) and video (measured) by itself | On Android, `expo-image` and `expo-video` have no cookie store ([image](https://unpkg.com/expo-image@58.0.19/android/src/main/java/expo/modules/image/okhttp/ExpoImageOkHttpClientGlideModule.kt), [video](https://unpkg.com/expo-video@58.0.14/android/src/main/java/expo/modules/video/utils/DataSourceUtils.kt)), so the app must pass a `Cookie` header itself |
| Signed URL | No header, and Altitude's redirect [keeps the signature](https://github.com/papito/altitude/blob/trunk/altitude/src/altitude/core/routes/web/ContentViewController.scala). Altitude can [check one but doesn't issue any](https://github.com/papito/altitude/blob/trunk/docs/import.md) | Can't be tied to an account, so a revoked login doesn't stop it before it expires. The URL changes, so caching needs a `cacheKey` |

**Caching when the token changes.** `expo-image` keeps its disk cache by
[URL or `cacheKey`](https://docs.expo.dev/versions/v58.0.0/sdk/image/#imagesource), so a new token keeps it. `expo-video`, if
`useCaching` is on, [ties a cached video to the `Authorization` value](https://unpkg.com/expo-video@58.0.14/ios/Cache/CacheVariantIndex.swift),
so a new token downloads it again. A token that changes often costs repeated video downloads.

## Keeping the login token

[`expo-secure-store`](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/) uses the iOS keychain, and on Android encrypted
preferences whose key is in the Android Keystore.

- **Size.** Expo sets no limit. Its docs say some past iOS releases refused values above about 2,048 bytes. Expo
  [removed its warning about that](https://github.com/expo/expo/pull/40187) in SDK 55, having found no practical limit on
  either platform. No Apple limit was found. So 4 KB should work; handle a failed write, and test one on the oldest iOS
  that Glide supports. A short session ID would avoid the question.

| | iOS | Android |
|---|---|---|
| Uninstall, then reinstall | [Kept](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/#data-persistence), though Expo says not to rely on it | [Gone](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/#data-persistence) |
| Restore to a new phone | [Moves with an encrypted backup](https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlocked), by default | [Left out](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/#android-auto-backup) of backups and device transfers |
| Restore to a new phone, with `WHEN_UNLOCKED_THIS_DEVICE_ONLY` | [Does not move](https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlockedthisdeviceonly) | Same as above |

- With iOS's default, two phones can end up with one login. That blurs "end this phone's session".
- A reinstalled app can find an old token on iOS, perhaps for a server the user has left.

## Expo Go or a development build

Expo Go is an app with fixed native settings; a [development build](https://docs.expo.dev/develop/development-builds/introduction/)
has Glide's own. The store version of Expo Go is [on SDK 58](https://expo.dev/changelog/sdk-59-beta).

| | Expo Go | Development build |
|---|---|---|
| Plain HTTP on iOS | Works for any address, as Expo Go [turns ATS off](https://github.com/expo/expo/blob/sdk-58/apps/expo-go/ios/Exponent/Supporting/Info.plist). Says nothing about Glide | Follows Glide's own keys |
| Plain HTTP on Android | Unconfirmed | Works in debug. Test a release build |
| Trusting user-added CAs on Android | Glide's setting does not apply | Yes, with a config plugin |
| Local network permission | Expo Go's own prompt and text | Glide's, though the development tools may trigger it first |
| Discovery | No | Yes |
| Headers on images and video | Yes | Yes |
| `expo-secure-store` | Yes | Yes |

Glide needs a development build from the start. Test in a release build too: the development tools change plain
HTTP on Android and the local network permission on both platforms.

## Still to test on phones

1. The ATS table, on an iPhone.
2. What `fetch` reports on an iPhone after the local network permission is refused.
3. Whether a Tailscale address prompts: on iOS, and on Android 17 with a build that targets API 37.
4. `Authorization` after a redirect, on an iPhone, for an image and a video.
5. A 4 KB value in `expo-secure-store` on the oldest iOS that Glide supports.
