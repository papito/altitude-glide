# Photo and video formats on phones

Research for [Photo and video formats on phones](https://github.com/papito/altitude-glide/issues/3). It feeds [Phone-size images and video](https://github.com/papito/altitude-glide/issues/11) and [Offline behavior](https://github.com/papito/altitude-glide/issues/12). It lists findings and trade-offs, not decisions.

Checked on 2026-12-23 against **Expo SDK 58** (`expo` 58.1.5, React Native 0.88, `expo-image` 58.0.19, `expo-video` 58.0.14), which runs on [Android 7+ and iOS 16.4+](https://docs.expo.dev/versions/latest/). SDK 59 is in [beta](https://expo.dev/changelog/sdk-59-beta); differences that matter are noted.

**Name clash:** `expo-image` uses an Android image library that is also called Glide. This note calls it "the Android library Glide". "Glide" alone is our app.

How sure each claim is:

- A link with no label means that the documentation or the source code says so.
- **Code reading** means that the source implies it, but we have not run it on a phone.
- **Mac test** means a small test on macOS 27, which has the same Apple frameworks as iOS but is not iOS.
- **Unconfirmed** means that no primary source was found.

## What it means for the two decisions

### Phone-size images and video

1. **The Preview can't fill a grid tile.** Its 200 px box includes transparent borders, so a 3:2 photo is only 200 × 133 px inside it. A tile in a 3-column grid is 356 to 475 px wide on current bar phones.
2. **Two sizes cover the phone:** about 360 px on the short edge for the grid, and about 1440 px on the short edge for full screen. Immich makes exactly these two. In our sample they take about 330 KB per photo together as WebP, or 435 KB with a JPEG for full screen.
3. **Originals can't stand in for a phone-size image.** On iOS, `expo-image` decodes the whole original before it shrinks it: about 200 MB of memory for 50 MP, and 400 MB for 100 MP. On Android, 10 originals of 25 MB fill the whole image cache.
4. **Some originals probably can't be shown at all.** Android has no TIFF decoder (code reading). Some RAW files fail with Apple's decoder, or open as a tiny thumbnail, unless the app passes the file type (Mac test). A server-made JPEG or WebP avoids both.
5. **H.264 in MP4 or MOV is the only video that is safe on every phone.** Apple's player can't open MKV and doesn't play VP9 by default (Mac test). AV1 needs a recent iPhone. 10-bit HEVC depends on the Android phone. The app can detect an unplayable video, but only after it starts to load it.

### Offline behavior

1. **Images already seen show offline with no extra work.** `expo-image` reads its disk cache first and never asks the server whether the copy is still current.
2. **It is a cache, not storage.** Android keeps 250 MB and the app can't change that from JavaScript. iOS removes an image that has not been read for a week, and the app can't change that either. Both systems may delete the files when space is low.
3. **It ignores `no-store`.** Altitude relies on `no-store` for some answers (see [Caching](#caching-in-expo-image)).
4. **Logout must clear the cache.** Images are stored by URL alone, so the next account on the phone could see them.
5. **Cached videos are tied to the login token.** With a new token, `expo-video` no longer finds the videos it cached under the old one.

## Still formats in `expo-image`

`expo-image` uses SDWebImage on iOS and [the Android library Glide 5.0.5](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/android/build.gradle) on Android. Expo publishes a [table of supported formats](https://docs.expo.dev/versions/latest/sdk/image/), which does not mention TIFF or RAW.

| Format | iOS | Android |
|---|---|---|
| JPEG, PNG, WebP | Yes | Yes |
| Animated GIF | Yes | Yes |
| AVIF | Yes, with a bundled decoder (SDK 59 uses the system's) | Yes, with a [bundled decoder](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/android/build.gradle) |
| HEIC | Yes | Depends on the phone. Android calls it ["device optional"](https://developer.android.com/media/platform/supported-formats) from Android 9. [Android 17 requires it](https://source.android.com/docs/compatibility/17/android-17-cdd) on phones with HEVC decoding, which it also requires. 10-bit HEIC stays optional |
| TIFF | Yes. SDWebImage passes it to [Apple's decoders](https://github.com/SDWebImage/SDWebImage/blob/5.21.7/README.md#supported-image-formats) | No (code reading). It is not among [Android's formats](https://developer.android.com/media/platform/supported-formats), and `expo-image` adds no decoder for it |
| RAW | Partly, see below | Partly. Android [must decode](https://source.android.com/docs/compatibility/17/android-17-cdd) ARW, CR2, DNG, NEF, NRW, ORF, PEF, RAF, RW2 and SRW. CR3 is not on the list. Not tested through `expo-image` |

**RAW on iOS.** Apple supports [a list of cameras](https://support.apple.com/en-us/120534), plus basic DNG. But many RAW files look like TIFF, and the decoder needs the file extension to tell them apart, as [SDWebImage explains](https://github.com/SDWebImage/SDWebImage/blob/5.21.7/SDWebImage/Core/SDImageCoder.h). Altitude's URLs end in an ID, with no extension.

- Mac test, with Android's own sample files and no hint: a NEF opened as a 160 × 120 TIFF, and an ARW did not open. With the type given, both opened at full size. A CR2 opened either way.
- SDWebImage takes the hint from the [end of the cache key](https://github.com/SDWebImage/SDWebImage/blob/5.21.7/SDWebImage/Core/SDImageCacheDefine.m), so a `cacheKey` that ends in `.nef` should be enough (code reading).

**RAW on Android** can come out smaller than the photo: Android's tests expect [1616 × 1080 for their ARW and 2304 × 1536 for their CR2](https://android.googlesource.com/platform/cts/+/refs/heads/main/tests/tests/graphics/src/android/graphics/cts/BitmapFactoryTest.java), and both files are 5472 × 3648 in full. These are probably the previews that the cameras embed.

**What Altitude holds today.** By its own [readiness notes](https://github.com/papito/altitude/blob/trunk/docs/READINESS.md), HEIC, AVIF, WebP and most RAW files likely fail to import. So the originals that Glide meets now are mostly JPEG, PNG, GIF and TIFF, and TIFF is the one to worry about on Android.

## Very large originals

A decoded image usually takes [4 bytes per pixel, whatever its file size](https://developer.apple.com/videos/play/wwdc2018/416/).

| Original | Decoded in full |
|---|---|
| 12 MP | 48 MB |
| 24 MP | 96 MB |
| 50 MP | 200 MB |
| 100 MP | 400 MB |

Photos this large are common: current iPhones take [24 and 48 MP photos](https://www.apple.com/iphone-18-pro/specs/), and the Galaxy S26 Ultra has a [200 MP camera](https://fi.google.com/about/phones/samsung-galaxy-s26-ultra-specs?hl=en-US).

### iOS

- By default, `expo-image` decodes the whole image and then redraws it at the size of the view ([code reading](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/ios/ImageView.swift)). There is no upper limit. In SDK 58 the redraw runs on the main thread; [SDK 59 moves it off](https://github.com/expo/expo/blob/main/packages/expo-image/CHANGELOG.md).
- [`enforceEarlyResizing`](https://docs.expo.dev/versions/latest/sdk/image/#enforceearlyresizing) makes Apple's decoder shrink the image as it reads it. It fits the image inside the view, so a photo cropped to a square tile looks soft ([code reading](https://github.com/SDWebImage/SDWebImage/blob/5.21.7/SDWebImage/Core/SDImageIOAnimatedCoder.m)). It suits full screen better than a grid.
- `Image.loadAsync` with `maxWidth` and `maxHeight` [uses the same method](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/ios/ImageLoader.swift).
- Mac test, peak memory of Apple's decoder on generated JPEGs:

| | Full decode | Shrunk to 1320 px | Shrunk to 2868 px |
|---|---|---|---|
| 50 MP | 403 MB | 42 MB | 127 MB |
| 100 MP | 802 MB | 30 MB | 89 MB |

- Unconfirmed: how much memory iOS allows before it ends the app. Apple publishes no figure that we found.

### Android

- `expo-image` shrinks the image as it decodes it, so memory follows the size of the view, not of the original ([source](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/android/src/main/java/expo/modules/image/CustomDownsampleStrategy.kt)).
- It also caps the bitmap at the most Android will draw: at least 100 MB, or about 26 MP. Android [throws an exception](https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-16.0.0_r1/graphics/java/android/graphics/RecordingCanvas.java) for some bitmaps above its limit.
- With `allowDownscaling={false}` that cap [is skipped](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/android/src/main/java/expo/modules/image/ExpoImageViewWrapper.kt), so an original above about 26 MP could crash the app (code reading).

### Zoom

`expo-image` keeps only as many pixels as the view needs, so a photo that is enlarged with a gesture looks soft. Ways around it:

| Option | For | Against |
|---|---|---|
| Swap in a larger server-made image on zoom | Bounded memory, any format | One more size to store |
| Load the original with `loadAsync` and a maximum size | No extra size on the server, bounded memory | Downloads the whole original; the format must be one the phone can open |
| Show the original with `allowDownscaling={false}` | Every pixel | The memory above, and the possible crash on Android |

Nothing we found in Expo loads a photo in tiles, the usual answer for 100 MP and more.

## Video in `expo-video`

`expo-video` uses AVPlayer on iOS and Media3 1.9.1 on Android. Media3 opens the container itself and leaves the codec to [the phone's own decoders](https://developer.android.com/media/media3/exoplayer/supported-formats). Android's requirements below are those of [Android 17](https://source.android.com/docs/compatibility/17/android-17-cdd); older phones may do less.

| Codec | iOS | Android |
|---|---|---|
| H.264 | [Yes](https://support.apple.com/en-us/111831) | Yes. Required on every phone |
| HEVC 8-bit | [Yes, from iOS 11](https://support.apple.com/en-us/116944); older phones are limited in resolution and frame rate | Required on phones |
| HEVC 10-bit | Yes on current iPhones, which play [Dolby Vision, HDR10 and HLG](https://www.apple.com/iphone-17/specs/) | Depends on the phone. The 10-bit profile is not required; phones that support HDR [must play HDR10 and HLG](https://developer.android.com/media/platform/supported-formats) |
| VP9 | No by default (Mac test). iOS 26.2 lets an app [turn on extra decoders](https://developer.apple.com/documentation/videotoolbox/vtregistersupplementalvideodecoderifavailable(_:)), which `expo-video` does not do. Whether VP9 is among them on an iPhone is unconfirmed | Required on phones |
| AV1 | Only some: the [iPhone 15 Pro](https://support.apple.com/en-us/111829) and [iPhone 16](https://support.apple.com/en-us/121029) list it, the [iPhone 15](https://support.apple.com/en-us/111831) does not | [From Android 10, required from 14](https://developer.android.com/media/platform/supported-formats) |

| Container | iOS | Android |
|---|---|---|
| MP4 | Yes | [Yes](https://developer.android.com/media/media3/exoplayer/supported-formats) |
| MOV | Yes | Yes. Media3's docs don't list it, but its MP4 reader [accepts QuickTime files](https://github.com/androidx/media/blob/1.9.1/libraries/extractor/src/main/java/androidx/media3/extractor/mp4/Sniffer.java) |
| MKV | No: "Cannot Open", even with H.264 inside (Mac test) | [Yes](https://developer.android.com/media/media3/exoplayer/supported-formats) |

One trap: HEVC in an MP4 can be tagged `hvc1` or `hev1`. Apple's player refused the same video tagged `hev1` and accepted it tagged `hvc1` (Mac test). Changing the tag needs no re-encoding.

### How the app can tell

There are two kinds of failure, and the app must check for both.

1. **The player reports an error.** The `statusChange` event has the status `error`. It carries [a message and no code](https://docs.expo.dev/versions/latest/sdk/video/#playererror), so the app can't reliably tell a bad format from a lost connection.
2. **The player reports nothing.** On Android an unsupported codec can [fail with no error](https://developer.android.com/media/media3/exoplayer/troubleshooting). The `sourceLoad` event lists the video tracks with [`isSupported`](https://docs.expo.dev/versions/latest/sdk/video/#videotrack). Expo documents that field for Android only, but [the iOS code fills it too](https://github.com/expo/expo/blob/sdk-58/packages/expo-video/ios/Records/Tracks.swift).

Both work only once the file has started to load. To know in the grid, or offline, the server would have to say which codec, profile and container a video has. Altitude [does not store these today](https://github.com/papito/altitude/blob/trunk/docs/READINESS.md).

## Caching in `expo-image`

Expo [documents most of this](https://docs.expo.dev/versions/latest/sdk/image/#caching-images).

| | iOS | Android |
|---|---|---|
| Size limit | None by default. `Image.configureCache({ maxDiskSize })` sets one | 250 MB |
| What is removed | Images not read for one week. Over the limit, the least recently used, down to half the limit | The least recently used. Nothing expires |
| When | As the app goes to the background or ends | As images are added |
| Can the app change it? | The size, yes. The week, no | Not from JavaScript; `configureCache` is iOS only. Native code can replace [the module that sets it](https://github.com/expo/expo/blob/sdk-58/packages/expo-image/android/src/main/java/expo/modules/image/ExpoImageAppGlideModule.kt) |
| `Cache-Control` | Ignored | Ignored |
| What is stored | The file as downloaded | The file as downloaded |
| May the system delete it? | Yes | Yes |

What 250 MB holds, by our sample: about 9,000 grid images of 28 KB, or 840 full-screen images of 304 KB, or 10 originals of 25 MB. They share one cache, so originals push out the grid.

**Reading offline.** A cached image shows with no network. An app can also ask for one: `Image.getCachePathAsync` gives the file's path or `null`, and `Image.readFromCacheAsync` gives the image. `Image.writeToCacheAsync` stores a local file under a key, and `Image.prefetch` downloads ahead of time. For images that must stay, the app has to keep its own files, for example with `expo-file-system`, and do its own clean-up.

**What this means for Altitude's headers.** Altitude marks most images [`immutable` for a year](https://github.com/papito/altitude/blob/trunk/docs/import.md) and changes the URL when the content changes, which fits a cache that never asks again. Two of its answers do not fit:

- A Preview of an External asset requested under an outdated key is sent with `no-store`. `expo-image` would keep it under that key.
- An External asset's original is sent with `no-cache` and an `ETag`. `expo-image` would never check it again. It is safe only while the URL carries the current content key.

**Accounts.** The key is the URL, or the `cacheKey` if one is set. Request headers are not part of it, so images outlive the login that fetched them until `Image.clearDiskCache()` runs.

**Videos** have [a cache of their own](https://docs.expo.dev/versions/latest/sdk/video/#caching-videos): off by default, 1 GB, size adjustable, least recently used removed first, and it plays offline. Its key includes the [`Authorization` and `Cookie` headers](https://github.com/expo/expo/blob/sdk-58/packages/expo-video/ios/Cache/CacheVariantIndex.swift), so a new token loses the cached videos.

## Pixel sizes on current phones

Tiles assume a gap of 2 points between columns and no side margin. The last column is the long edge of a 3:4 portrait photo that fits the screen; a zoom of 2× needs twice that.

| Phone | Screen, px | 3 columns | 4 columns | 5 columns | Full screen |
|---|---|---|---|---|---|
| [Pixel 10a](https://store.google.com/us/product/pixel_10a_specs?hl=en-US) | 1080 × 2424 | 356 | 266 | 212 | 1440 |
| [iPhone 17](https://www.apple.com/iphone-17/specs/), [18 Pro](https://www.apple.com/iphone-18-pro/specs/) | 1206 × 2622 | 398 | 297 | 236 | 1608 |
| [Pixel 11 Pro](https://store.google.com/us/product/pixel_11_pro_specs?hl=en-US) | 1280 × 2856 | 423 | 316 | 251 | 1707 |
| [iPhone 18 Pro Max](https://www.apple.com/iphone-18-pro/specs/) | 1320 × 2868 | 436 | 326 | 259 | 1760 |
| [Pixel 11 Pro XL](https://store.google.com/us/product/pixel_11_pro_specs?hl=en-US) | 1344 × 2992 | 444 | 332 | 264 | 1792 |
| Galaxy S26 Ultra ([QHD+](https://fi.google.com/about/phones/samsung-galaxy-s26-ultra-specs?hl=en-US); exact pixels not confirmed at Samsung) | 1440 × 3120 | 475 | 355 | 282 | 1920 |
| [iPhone Duo](https://www.apple.com/iphone-duo/specs/), unfolded | 1878 × 2670 | 622 | 465 | 371 | 2504 |
| [Pixel 11 Pro Fold](https://store.google.com/us/product/pixel_11_pro_fold_specs?hl=en-US), unfolded | 2076 × 2152 | 689 | 515 | 411 | 2152 |

- **Grid.** A square tile is cropped, so the image's *short* edge must reach the tile's width. 360 px is exact for 4 columns on every bar phone, and is enlarged by up to 1.3× at 3 columns.
- **Full screen.** 1440 px on the short edge fills every bar phone. On an unfolded phone a 3:4 photo is enlarged by up to 1.3×.
- **Zoom.** At 2×, bar phones need 2880 to 3840 px on the long edge. Altitude's Display image, at most 3840 px, covers that.
- The short edge is the better measure for both. A limit on the long edge leaves panoramas too small.

## What other servers make

| Server | Grid | Full screen |
|---|---|---|
| [Immich 4.0.1](https://github.com/immich-app/immich/blob/v4.0.1/server/src/dtos/config.dto.ts) | WebP, 360 px, quality 80 (250 px up to version 3) | JPEG, 1440 px, quality 80 |
| [PhotoPrism](https://docs.photoprism.app/developer-guide/media/thumbnails/) | 224 and 500 px squares | 720 px always; larger sizes ahead of time or on request, depending on settings |
| [Ente](https://github.com/ente-io/ente/blob/main/web/packages/gallery/services/upload/thumbnail.ts) | At most 720 px and about 100 KB, made on the user's device | Not checked |

More on Immich:

- Its sizes are the [short edge](https://github.com/immich-app/immich/blob/v4.0.1/server/src/repositories/media.repository.ts).
- It can also make a full-size JPEG of originals that browsers can't show. This is off by default.
- Its app shows [4 columns by default](https://github.com/immich-app/immich/blob/v4.0.1/mobile/lib/domain/models/config/timeline_config.dart). In full screen it shows the grid image, then the 1440 px one. It loads the original only if the user [turns that on](https://github.com/immich-app/immich/blob/v4.0.1/mobile/lib/domain/models/config/image_config.dart), or [for an animated image](https://github.com/immich-app/immich/blob/v4.0.1/mobile/lib/presentation/widgets/images/remote_image_provider.dart).
- Its app sets aside 1 GB for cached images, on [iOS](https://github.com/immich-app/immich/blob/v4.0.1/mobile/ios/Runner/Core/URLSessionManager.swift) and [Android](https://github.com/immich-app/immich/blob/v4.0.1/mobile/android/app/src/main/kotlin/app/alextran/immich/core/HttpClientManager.kt).
- By default it converts a video to H.264 at 720p if it is HDR or [not H.264](https://github.com/immich-app/immich/blob/v4.0.1/server/src/dtos/config.dto.ts), and [repackages other containers as MP4](https://docs.immich.app/administration/system-settings).
- It says that thumbnails and converted video add [10 to 20%](https://docs.immich.app/install/requirements) to a library.

### Disk space per photo

Measured on 20 freely licensed photos of 12 to 24 MP (4 from Wikimedia Commons, 16 from Lorem Picsum), with `sharp` on an Apple M5 Pro. A small sample: read it as an order of magnitude. The time is for resizing and encoding only, and is useful for comparing formats, not for predicting a small server.

| Size | Format | Mean | Largest | Time |
|---|---|---|---|---|
| 200 px box (today's Preview) | WebP, q80 | 6 KB | 11 KB | 6 ms |
| 360 px short edge | WebP, q80 | 28 KB | 61 KB | 13 ms |
| | JPEG, q80 | 34 KB | 62 KB | 4 ms |
| | AVIF, q50 | 14 KB | 28 KB | 64 ms |
| 1440 px short edge | WebP, q80 | 304 KB | 811 KB | 130 ms |
| | JPEG, q80 | 407 KB | 879 KB | 13 ms |
| | AVIF, q50 | 152 KB | 402 KB | 582 ms |
| 2880 px long edge | WebP, q80 | 552 KB | 1.6 MB | 270 ms |
| 3840 px long edge | WebP, q80 | 819 KB | 2.4 MB | 454 ms |
| | JPEG, q80 | 1.2 MB | 2.7 MB | 41 ms |

For 50,000 photos that is about 1.3 GB for the 360 px size, and 14.5 GB (WebP) or 19.4 GB (JPEG) for the 1440 px size.

At 1440 px, JPEG is about 10 times faster to make than WebP and a third larger. AVIF is half the size of WebP and over 4 times slower. The quality numbers don't mean the same thing across formats, so the sizes are not a comparison at equal quality.

## Expo options for the grid and the pager

### Grid

| Option | For | Against |
|---|---|---|
| [`@shopify/flash-list`](https://docs.expo.dev/versions/latest/sdk/flash-list/) 2.3 | In Expo's own list of packages and in Expo Go. Reuses tiles as they scroll, has columns, and [needs no size estimates](https://shopify.github.io/flash-list/docs/v2-changes/) | Must be measured in a [release build](https://shopify.github.io/flash-list/docs/fundamentals/performance/) |
| [`@legendapp/list`](https://www.legendapp.com/open-source/list) 3.10 | JavaScript only, actively developed | Not in Expo's list. Claims to be faster, with no figures that we found. Does not reuse tiles by default |
| `FlatList` | Built into React Native | Creates and destroys tiles as they scroll |

With any list that reuses tiles, set [`recyclingKey`](https://docs.expo.dev/versions/latest/sdk/image/#recyclingkey), or a tile shows its previous photo while the next one loads. Unconfirmed: how any of them behaves with tens of thousands of photos. No primary source gives figures, so it needs a prototype.

### Zoomable pager

| Option | For | Against |
|---|---|---|
| [`react-native-zoom-toolkit`](https://github.com/Glazzes/react-native-zoom-toolkit) 5.1 | Its gallery swipes and zooms any component, so `expo-image` and its login headers work. Built on Reanimated and Gesture Handler, both in Expo's list | Mostly one person's work. Developed with Gesture Handler 2.28, while SDK 58 has 3.3; not tested together |
| [`@nandorojo/galeria`](https://github.com/nandorojo/galeria) 3.1 | Native viewer on both platforms, with the opening animation and video | Takes only a URL: [no way to pass a login header](https://github.com/nandorojo/galeria) that we found. Needs signed URLs or local files, and Altitude [issues no signed URLs yet](https://github.com/papito/altitude/blob/trunk/docs/import.md) |
| [`react-native-pager-view`](https://docs.expo.dev/versions/latest/sdk/view-pager/) 9.0 with our own zoom | In Expo's list, native paging | We write the zoom and make it work with swiping |
| [`@expo/ui` pager](https://docs.expo.dev/versions/latest/sdk/ui/drop-in-replacements/pagerview/) | Made by Expo, native on both | On iOS 16 pages don't snap |

React Native's own zoom, `maximumZoomScale` on `ScrollView`, [is iOS only](https://reactnative.dev/docs/scrollview#maximumzoomscale-ios). Expo Router has an opening animation from tile to photo, [on iOS 18 and later only, and in alpha](https://docs.expo.dev/router/advanced/zoom-transition/).

## Not confirmed

- Anything marked code reading, on a real phone: the memory use, the possible Android crash and the RAW hint.
- Whether iOS gives the same results as the Mac tests.
- Whether any iPhone can play VP9 in an app.
- The memory limit at which iOS ends an app.
- Smooth scrolling with tens of thousands of photos.

## New questions

- Foldable phones: the iPhone Duo and the Pixel Fold are phones, but unfolded they need the pixels of a small tablet. Should the sizes be chosen for them, or is a slight enlargement fine?
- Should the server tell the app each video's codec and container, so that Glide can warn before it plays?
- What should Altitude send in place of a `no-store` image, since `expo-image` would keep it?
