# API description and versions

Research for [API description and version handling](https://github.com/papito/altitude-glide/issues/5), which feeds [API shape and versioning](https://github.com/papito/altitude-glide/issues/9). Checked on 2026-12-23 against current docs, source and releases, and against Altitude's `trunk` at `ad2011e3`. "Tested" means tried for this note with a small sample OpenAPI file.

## What it means for the API decision

- **Altitude has no version to report yet.** It has made no release, every other build calls itself `0.1.0-SNAPSHOT`, and neither the UI nor the log shows a version ([READINESS](https://github.com/papito/altitude/blob/trunk/docs/READINESS.md)). Rules based on the server's release number would not work for anyone who builds from source, which is the only way to install it today.
- **A separate API number would work for any build.** Immich used release numbers to decide what its app could do, then added a separate `featureLevel` number in v3.4.0, because release numbers mislead on unreleased servers.
- **Altitude refuses query parameters it doesn't know**, with a 400. So Glide must know what a server supports before it sends anything new.
- **A handwritten description checked by tests changes the server least**, and `RouteTableTests` already reads most of what the check needs. The current Tapir needs a Scala upgrade, and no version of it runs on Cask's web server.
- **`openapi-typescript`, long the usual choice for TypeScript types, is no longer maintained.** Hey API and Orval are the main alternatives.
- **There are two kinds of break, and the usual check finds one.** Comparing the new description with the last one finds server changes that break an old app. It doesn't find a new app relying on a field that older servers don't send. Immich has a second check for that.
- **All three projects tell the app the server's version before login.** None puts a version in the path.

## 1. Getting an OpenAPI description

### What there is to build on

- Altitude has 25 routes under `/api/`, among about 185 in all. They build their JSON by hand with `ujson.Obj`, in camelCase. The model codecs write snake_case, so they don't describe these responses.
- Cask has no OpenAPI support. The request for it was [closed in 2022](https://github.com/com-lihaoyi/cask/issues/49) with no comment, and its source and docs don't mention it.
- Cask does expose each route's method, path, parameter names, defaults and decorators ([`EndpointMetadata`](https://github.com/com-lihaoyi/cask/blob/0.9.7/cask/src/cask/router/EndpointMetadata.scala), [`EntryPoint`](https://github.com/com-lihaoyi/cask/blob/0.9.7/cask/src/cask/router/EntryPoint.scala)). It knows nothing of a JSON body that a route reads itself, or of what a route returns.
- [`RouteTableTests`](https://github.com/papito/altitude/blob/trunk/altitude/test/src/altitude/core/controller/RouteTableTests.scala) already reads that metadata, gates included, and fails when a route has no row or a row has no route.

### Options

| Option | Changes to the server | For | Against |
|---|---|---|---|
| **A. Write it by hand, check it with tests** | One file and new tests. No route changes. | Works with today's Scala and Cask. The description can be reviewed before the code exists. | Every route is described twice. Bodies are only checked where a test calls the route. |
| **B. Generate it from Cask's metadata** | A generator to write and maintain, plus a response class for each JSON route in place of `ujson.Obj`. | Paths, parameters and gates can't go stale. | Bodies and responses still have to be declared somehow. No existing tool was found. |
| **C. Describe with Tapir, serve with Cask** | Tapir as a dependency, a Tapir definition per route, and a Scala upgrade or an old Tapir. | Tapir writes the OpenAPI file. | Also describes every route twice, since Cask doesn't use the definitions. |
| **D. Serve the new API with Tapir, beside Cask** | A second web server or an adapter to write. The gates, request log, Library context and compression are redone for Tapir, and `RouteTableTests` needs a second source of routes. | The description and the code can't disagree on inputs and outputs. | Two ways to write a route, with access rules in both. |
| **E. Replace Cask** | About 185 routes, the decorators, both WebSockets, startup and shutdown. | One system. | Far more than Glide needs. |

**On A.** Three checks, from cheap to thorough:

1. The set of methods and paths under the API's prefix equals the description's.
2. The parameters match, by name and by whether they are required.
3. Real responses in the controller tests match their schema. Atlassian's [openapi-request-validator](https://github.com/atlassian/openapi-request-validator) 3.0.0 (May 2026) does this on the JVM without a framework and supports [OpenAPI 3.0 and 3.1](https://github.com/atlassian/openapi-request-validator/blob/master/docs/OPENAPIv3.md). [networknt's validator](https://github.com/networknt/json-schema-validator) is an alternative.

The file can be plain YAML, or [TypeSpec](https://typespec.io/docs/emitters/openapi3/openapi/), a shorter language that compiles to OpenAPI but adds a Node build step.

**On B.** uPickle 4.4.3 can derive a JSON Schema from a case class, in a separate module marked [experimental, which may change between minor releases](https://com-lihaoyi.github.io/upickle/). Altitude names uPickle 3.3.1 in its build, but Cask 0.9.7 pulls in 4.0.2, so that is what it runs on.

**On C, D and E.**

- Tapir needs [Scala 3.9 or later](https://tapir.softwaremill.com/en/latest/scala_2_3_platforms.html) since [1.14.0](https://github.com/softwaremill/tapir/releases/tag/v1.14.0) (October 2026). Altitude is on 3.6.3, and Scala only [supports libraries built with the same minor version or an older one](https://docs.scala-lang.org/overviews/core/binary-compatibility-of-scala-releases.html). The last Tapir built with Scala 3.3 is 1.13.33.
- Tapir [runs on](https://tapir.softwaremill.com/en/latest/server/overview.html) Netty, Pekko HTTP, the JDK's server and others, but not on Undertow, which Cask uses.
- Tapir describes JSON by a schema that must be [kept in step with the JSON library's settings](https://tapir.softwaremill.com/en/latest/endpoint/pickler.html). Its Pickler module joins the two, but is experimental.
- Tapir's [OpenAPI verifier](https://tapir.softwaremill.com/en/latest/testing.html) compares a description with Tapir endpoints, so it can't check Cask routes.

### What any description has to cover

Altitude's API answers errors in more than one form today: `{"error": ...}` from most routes, `{"error", "message"}` for a missing login, and plain text for a request Cask can't read or a path it doesn't know. An unknown route and a missing item are both a 404, so Glide can't tell from the status alone whether the server is too old.

Cask answers 400 to a query parameter that a route doesn't declare, unless the route takes the whole query string. The search route does take it, and [refuses unknown names itself](https://github.com/papito/altitude/blob/trunk/altitude/src/altitude/core/routes/web/partial/SearchResultsController.scala), since ignoring a filter would widen the search.

## 2. TypeScript tools

| Tool | State | Fit for Glide |
|---|---|---|
| [openapi-typescript and openapi-fetch](https://github.com/openapi-ts/openapi-typescript/issues/2874) | Ended in September 2026: no more updates, security fixes included. Expects TypeScript 5. | Existing versions keep working, but it's a poor start for a new app. |
| [openapi-typesafe](https://github.com/openapi-typesafe/openapi-typesafe) | A fork of the two above, started in November 2026. Release candidate, one npm maintainer. | Too new to judge. |
| [Hey API](https://heyapi.dev/docs/openapi/typescript/get-started) | 0.99.0, September 2026. Calls itself "in initial development" and asks users to pin an exact version. | Can write types alone (tested) or a full API layer, with Zod and TanStack Query plugins. The server address is set at run time. |
| [Orval](https://github.com/orval-labs/orval) | 8.55.0, December 2026. Very frequent releases. | Writes small functions that call `fetch(url, options)` (tested), with TanStack Query and Zod support. The server address needs its [`runtime` base URL setting](https://orval.dev/docs/reference/configuration/output). |
| [oazapfts](https://github.com/oazapfts/oazapfts) | 7.5.0, March 2026. | Small. Immich uses it for its TypeScript SDK. |
| [OpenAPI Generator](https://github.com/OpenAPITools/openapi-generator) | 7.28.0, November 2026. | Needs Java and writes much more code. Jellyfin's TypeScript SDK uses it. |

**React Native.** The old problems are mostly gone in Expo:

- Generated code that passes a `Request` object to `fetch` used to [fail with Expo's fetch](https://github.com/openapi-ts/openapi-typescript/issues/2236). Hey API's code does this. Expo's fetch accepts it [since SDK 55](https://github.com/expo/expo/pull/43194), and has been the global `fetch` [since SDK 56](https://github.com/expo/expo/pull/44987). The current SDK is 58.
- Jellyfin's SDK still tells React Native users to [add a URL polyfill](https://github.com/jellyfin/jellyfin-sdk-typescript#react-native). Expo [has its own `URL`](https://docs.expo.dev/versions/latest/sdk/expo/).
- Uploads are where reports remain ([example](https://github.com/openapi-ts/openapi-typescript/issues/2554)). v1 has none.
- Hey API 0.99.0 [crashes with TypeScript 7](https://github.com/hey-api/hey-api/issues/4235) (tested). Expo SDK 58's template uses TypeScript 6, which works.

**Types don't check anything at run time.** If an older server leaves out a field, TypeScript code gets `undefined` where the type promises a value. Hey API and Orval can both add run-time checks, but a strict check turns one missing field into a failed screen, much as Immich's generated code did (below).

## 3. Catching a breaking change across two repos

| Check | Finds | Needs |
|---|---|---|
| Compare the new description with the last release's, in Altitude | Removed fields, routes and other changes that break an old app | The description in Altitude's repo, and a tool such as [oasdiff](https://github.com/oasdiff/oasdiff) |
| The same comparison the other way round | Fields and parameters the new app may use that an old server lacks | The description of the oldest server Glide supports |
| Generate Glide's types from a pinned copy, and compile | Uses in Glide of anything that changed | A copy in Glide, and a job that proposes updates |
| Run Glide's API code against real servers, oldest and newest | Wrong behavior that the description doesn't show | A server that CI can start. Altitude has published no image or jar yet. |
| [Pact](https://docs.pact.io/pact_broker/can_i_deploy) | The same, from recorded expectations | A broker to run. Heavy for one app and one server. |

Immich ([workflow](https://github.com/immich-app/immich/blob/v4.0.1/.github/workflows/check-openapi.yml)) and Jellyfin ([workflow](https://github.com/jellyfin/jellyfin/blob/master/.github/workflows/openapi-pull-request.yml)) both run oasdiff on pull requests. Immich fails the check on a breaking change, and Jellyfin posts the list of changes.

What oasdiff 1.46.0 reports (tested):

| Change in the new server | New against old | Old against new |
|---|---|---|
| A field is removed from a response | error | info |
| A required field is added to a response | info | error |
| A value is added to an enum in a response | error, unless marked [`x-extensible-enum`](https://github.com/oasdiff/oasdiff/blob/main/docs/EXTENSIBLE-ENUM.md) | info |
| An optional query parameter is added | info | warning |

The second row is the gap: the normal comparison calls it safe, but a new app that relies on the field breaks on an old server. Immich closes it with [a test of its own](https://github.com/immich-app/immich/pull/28786), which fails when a newly required field has no default in the app.

Altitude's workflows [run on a push to `trunk`, on a version tag or by hand](https://github.com/papito/altitude/blob/trunk/docs/packaging.md), not on pull requests, and none runs the controller tests. So a check in CI needs a new workflow, or it stays a local command.

## 4. How others cope

| | Immich | Jellyfin | Home Assistant |
|---|---|---|---|
| Version in the path | No | No | No |
| Version before login | [`/server/version`](https://github.com/immich-app/immich/blob/v4.0.1/server/src/controllers/server.controller.ts) | [`/System/Info/Public`](https://github.com/jellyfin/jellyfin/blob/master/MediaBrowser.Model/System/PublicSystemInfo.cs), which also names the product | [The first WebSocket message](https://github.com/home-assistant/core/blob/dev/homeassistant/components/websocket_api/auth.py) |
| What is supported | The app works with servers of [its own major version or the one before](https://docs.immich.app/install/upgrading). For an older app on a newer server, the docs say no, but the [v4 post](https://immich.app/blog/v4-migration) says a v3 app is fine. | A minimum in each SDK: 12.0 in [Kotlin](https://github.com/jellyfin/jellyfin-sdk-kotlin/blob/master/jellyfin-core/src/commonMain/kotlin/org/jellyfin/sdk/Jellyfin.kt), 10.10 in [TypeScript](https://github.com/jellyfin/jellyfin-sdk-typescript/blob/master/src/versions.ts) | No overall minimum found in the code. Each feature names the version it needs. |
| On a mismatch | [A warning on the login screen](https://github.com/immich-app/immich/blob/v4.0.1/mobile/lib/utils/version_compatibility.dart) saying which side to update. Login isn't blocked. | The Android app [refuses to connect](https://github.com/jellyfin/jellyfin-android/blob/master/app/src/main/java/org/jellyfin/mobile/setup/ConnectionHelper.kt): "Unsupported version or product" | The feature is hidden, or labeled ["Requires … or later"](https://github.com/home-assistant/iOS/blob/main/Sources/Shared/Environment/AppConstants.swift) |

Jellyfin for iOS, built with Expo, is [a wrapper around the web app](https://github.com/jellyfin/jellyfin-ios#faq), and Home Assistant's apps [show the server's pages too](https://developers.home-assistant.io/docs/api/native-app-integration/webview). Those screens come from the server, so they always match it. Glide's won't, so Immich is the closest comparison.

### What went wrong

- **The app updates itself and the server doesn't.** Immich users were locked out when a store update arrived before they had updated the server, [in 2023](https://github.com/immich-app/immich/issues/1345) and again [in 2024](https://github.com/immich-app/immich/issues/7886). The second came from a patch release, and login failed with nothing on screen.
- **Generated code failed on an older server's answer.** In the 2024 case the app failed while parsing the user's details. Immich now keeps [a growing list of defaults](https://github.com/immich-app/immich/blob/v4.0.1/mobile/lib/utils/openapi_patching.dart) for fields that older servers don't send.
- **The mismatch warning had its own faults.** Immich [removed it](https://github.com/immich-app/immich/pull/28993) before v3 so as not to scare users. Its replacement compared the two versions [the wrong way round](https://github.com/immich-app/immich/pull/29405) until two days before v3.0.0.
- **A vague message costs hours.** A Jellyfin user [spent two hours](https://github.com/jellyfin/jellyfin-android/issues/1755) on a connection problem that was an outdated server. An earlier version of the app [blamed the server's version](https://github.com/jellyfin/jellyfin-android/issues/388) for what was a network fault.
- **Old servers reject new requests.** Home Assistant's server [refuses a whole location update](https://github.com/home-assistant/iOS/blob/main/Sources/Shared/Environment/AppConstants.swift) that has a field it doesn't know, so the apps check the version before adding one. Altitude's unknown parameters behave the same way.
- **An unknown version was treated as an old one.** On Home Assistant's watch app this meant [downloading 9.75 MB instead of 1.06 MB](https://github.com/home-assistant/android/pull/7777).
- **Several API versions at once looked too costly.** Jellyfin [turned down API versioning](https://github.com/jellyfin/jellyfin/pull/16292) in 2026: too much work, and it would still have to break things sometimes. It marks routes as deprecated and removes them later. Immich versions single message types instead: when one changed, the server [kept the old one](https://github.com/immich-app/immich/pull/32150) for older apps.

## 5. How the app learns what the server supports

| Approach | For | Against |
|---|---|---|
| **The release version** ("needs 3.3.0") | Nothing extra to maintain. People know the number. | Whoever writes the feature has to guess which release it will be in: [Immich](https://github.com/immich-app/immich/pull/32812) and [Home Assistant](https://github.com/home-assistant/iOS/pull/5906) contributors both put in a placeholder. Wrong for builds from source. Doesn't work for Altitude today. |
| **An API number**, raised by one with each addition | Right for any build. One comparison in the app. The same change adds the feature and raises the number. | Needs a list of what each number means. Can't express that a server has a later addition but not an earlier one. |
| **A list of named features** | Clear to read. Can differ between servers. | Grows forever unless pruned. More to test. |
| **Trying it and handling the 404** | Nothing to declare. | Altitude's 404 also means "not yours to see". |

- Immich combines the first two. Its [`featureLevel`](https://github.com/immich-app/immich/pull/32178) was added so that apps can detect features on servers "running `main` or other unpublished code". It was at 2 in v3.4.0 and 5 in v4.0.0. Older checks still use the release version.
- **What the server can do and what the admin has turned on are separate questions.** Immich answers the second with a [public settings route](https://github.com/immich-app/immich/blob/v4.0.1/server/src/controllers/config-public.controller.ts), and shows its passkey page only when [both allow it](https://github.com/immich-app/immich/pull/32781). Altitude has such cases too: the geocoder can be disabled. What the account may do is a third question, answered after login by its Permissions.
- Home Assistant's pages ask the app for [a list of named abilities](https://developers.home-assistant.io/docs/frontend/external-bus), such as `canWriteTag`, because those depend on the phone and not on a version.

### What a server information route would need

Of the public routes Altitude has now, `/api/health` is the closest, and it answers only `{"status": "ok"}`. From the cases above, the useful facts before login are:

- the product's name, so that Glide can tell Altitude from anything else at that address;
- the API number, and the oldest app or API number the server still supports;
- the release version, for people to read and to put in bug reports.

The last one tells anyone who can reach the server which version it runs. All three projects accept that.

A version in the path, such as `/api/v1/`, answers a different question. It lets a future incompatible API live beside the old one, but it doesn't tell Glide which additions the server has. The two can be used together.

## Not confirmed

- Whether Altitude builds with Scala 3.9, or runs with uPickle 4.4.3 or Tapir 1.13.33. None was tried.
- Whether Tapir's Pickler, built with uPickle 3.3.1, works beside the 4.0.2 that Cask brings in.
- Whether a decorator could carry response types for option B. Cask exposes decorator instances, so it looks possible, but it wasn't tried.
- The generators were run on a sample file, not inside an Expo app on a phone.
- That Home Assistant's apps have no overall minimum version. None was found in the code, but [its troubleshooting page](https://companion.home-assistant.io/docs/troubleshooting/errors) still names 0.104.0.
- Whether Hey API is slowing down. Its last release and last change on `main` were on 2026-09-30.
