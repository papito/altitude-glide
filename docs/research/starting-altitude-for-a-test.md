# Starting Altitude for a test

Research for [Starting Altitude for a test](https://github.com/papito/altitude-glide/issues/20). It feeds [Checking Glide against a real Altitude](https://github.com/papito/altitude-glide/issues/23). It lists findings and trade-offs, not decisions.

Checked on 2026-12-24. Altitude's code and docs were read at commit [`469ff38`](https://github.com/papito/altitude/tree/469ff38ed90218a013362f995c82bbef4fb49ce6), the head of `trunk` that day, and all links to its files point there. Its `plans/` and `triage/` folders were not read. Nothing was built, started or downloaded for this note. Each duration below comes from the logs of Altitude's own runs on GitHub Actions, from its docs or from an estimate, and is labeled.

In Altitude's code a Library is a `Repository`. That is why its paths hold `/r/{id}` and Setup's field is `repositoryName`.

How sure each claim is:

- A link with no label means that the code, the docs or a log shows it.
- **Measured in CI** means that the time was read from the log of a run of Altitude's workflow on one of GitHub's machines. Someone else measured it, and only a few runs were read.
- **Maintainers say** means a figure that Altitude's docs state. We could not check it.
- **My estimate** is a number worked out from the others. Nobody measured it.
- **My reading** is an inference.
- **Planned** means that an open issue describes it and no code has it yet.
- **Unconfirmed** means that no good source was found.

## What it means for Checking Glide against a real Altitude

1. **There is nothing to check against yet.** No route under `/api/v1/` exists. [The Glide API and the server work it needs](https://github.com/papito/altitude/issues/111) was opened on the day of this note, and all 12 of its pieces are open.
2. **A script can already do the whole job, and Altitude has two that do.** Its [smoke test](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/smoke-common.sh) and the [script that fills the user guide's Library](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/library.mjs) start a server, run Setup, import photos and wait for the end, all with plain HTTP requests.
3. **The jar is the quicker way.** Altitude's workflow builds it, starts it and imports into it on a GitHub Linux machine at every push to `trunk`. No workflow builds or starts the Docker image.
4. **There is no version to name, only a commit.** Altitude has no release, keeps no built jar and publishes no image, so each run builds it from a checkout, unless Glide keeps what an earlier run built. A build takes 72 to 130 s (measured in CI).
5. **The model files can't be skipped, only cached.** A server without all seven doesn't start. Altitude's workflow keeps them in a cache of 1.5 GB and restores them in 10 to 23 s (measured in CI).
6. **A start and a small import fit a GitHub Linux machine with room to spare.** Going from an empty machine to a small filled Library takes about 2 to 4 minutes (my estimate, a sum of measured steps).
7. **The routes that fill a Library are the web app's, and they can change at any time.** The Glide API will have no route that changes a Library, so this stays true once the Glide API is finished. Altitude's own scripts read HTML to learn that an Import has ended.
8. **A saved Library is tied to the commit that made it.** A Backup or a copied Data directory avoids the import at each run and keeps every ID the same. But Altitude doesn't convert databases yet, and its docs say that the current version can't open a database made before the Backup page.
9. **Three planned pieces change what a filled Library holds and how a script logs in.** Phone-size images will be made at import only, and existing Libraries are not converted. A Library filled before that piece is built will have none.
10. **Altitude plans a check of its own.** [Start of the Glide API](https://github.com/papito/altitude/issues/115) adds a hand-written OpenAPI description, tests that compare it with the real routes and answers in both directions, and a workflow that runs them on every pull request (planned).

## The quickest way to start one: the jar or the Docker image

Neither can be downloaded. Altitude has [made no release](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/READINESS.md?plain=1#L274), its workflow [uploads a jar only for a release](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/.github/workflows/jars.yml#L199-L210), and [nothing publishes the image](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/READINESS.md?plain=1#L263). Both start from a checkout of Altitude's sources.

| | Jar | Docker image |
|---|---|---|
| Built by | [`./mill altitude.platformJar`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-NATIVE.md?plain=1#L302-L313). Mill [needs no install](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README.md?plain=1#L36-L42), only a JDK 21 | [`make docker`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/Makefile#L114-L119), or [`docker compose up`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/compose.yaml#L11-L14), which builds it as `altitude:local` |
| Started by | `java -jar altitude-0.1.0-SNAPSHOT-linux-x86_64.jar` | `docker run`, as the [image's smoke test](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/smoke-docker.sh#L138-L145) does, or `docker compose up -d` |
| The machine needs | Java 21 and [four system packages](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-NATIVE.md?plain=1#L36-L49) | [Docker Engine 25, Compose 2.20 and Buildx](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-DOCKER.md?plain=1#L3-L6) |
| Built in Altitude's CI | [At every push to `trunk`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/.github/workflows/jars.yml#L157-L172), on `ubuntu-24.04` among others. The same run starts it and imports into it | [By no workflow](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/packaging.md?plain=1#L129-L130). The docs say to build and smoke-test it locally |
| Build time on a GitHub machine | 72 to 130 s (measured in CI) | Not measured. 4 to 8 minutes without a layer cache (my estimate) |
| Listens on | [`localhost` alone](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-NATIVE.md?plain=1#L231-L248), unless `ALTITUDE_HOST` says otherwise | [Every interface of the container](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/Dockerfile#L89-L96) |

GitHub's `ubuntu-24.04` machine [has Java 21, Docker 28, Compose 2.38, Buildx and curl](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md), so both could be built there (my reading).

What a script needs to know to run the jar:

- **Settings are environment variables.** [`ALTITUDE_PORT`, `ALTITUDE_DATA_DIR`, `ALTITUDE_MODELS_DIR` and `ALTITUDE_HOST`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/resources/environment.conf) are enough for a test. Port 0 takes any free port, and the start [logs the address](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/App.scala#L246-L249).
- **The database is SQLite [by default](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/resources/reference.conf#L68-L70)**, a file in the Data directory. No other program has to run.
- **It is ready when `GET /api/health` answers.** The route [needs no login](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/api/HealthController.scala), and the server [listens only once its start is done](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/runtime.md?plain=1#L190-L193).
- **A running jar is [two `java` processes](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-NATIVE.md?plain=1#L253-L263).** A SIGTERM to the process that the script started stops both and lets the server finish its work. With `ORT_DISABLE_TELEMETRY=1` set, it runs as one.
- **Altitude already starts the jar from Node.** [`server.mjs`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/server.mjs#L42-L120) picks a free port, passes a Data directory, waits for `/api/health` and stops the server. It imports nothing but Node's own modules.

The jar is large enough to matter if Glide keeps it between runs: the Linux ARM one was [143 MB](https://github.com/papito/altitude/actions/runs/48893245545/job/150365028868) on 11 December (measured in CI).

Not every commit on `trunk` has a jar that was smoke-tested. From 19 to 24 December the [workflow](https://github.com/papito/altitude/actions/workflows/jars.yml) ran 43 times: 23 runs passed, 8 failed, 11 were cancelled and 1 was still running. All 8 failed in the test suites, which come before the smoke run, so their jars were never started. A commit whose message holds `[skip ci]`, as `469ff38` does, [starts no run](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README.md?plain=1#L180-L184) at all.

## The model files

- **There are seven, 1,635 MB together.** [`ModelFiles.scala`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/util/ModelFiles.scala#L41-L111) pins each by URL, size and SHA-256. The Docker guide's "close to 2GB" means the same set. The other docs say about 1.6 GB.
- **Every start asks for all of them.** [The start](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/Altitude.scala#L333) downloads what is missing, and a server that can't get a file [does not start](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-DOCKER.md?plain=1#L545-L549). The two Scene models are also [opened during the start](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/util/SceneEmbedder.scala#L249-L267), so a placeholder file of the right size would fail the start too (my reading).
- **No setting turns a model off.** [`reference.conf`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/resources/reference.conf) lists every config key, and only one is about models: their directory. Altitude's tests do switch the Scene models off, but through [an argument that only test code passes](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/test/src/altitude/test/TestAltitudeApp.scala#L14-L21), and [they need the files all the same](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-TESTING.md?plain=1#L11-L13).
- **So nothing works without them: the server never listens.** The one exception is a Server restore, which [downloads no model](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/runtime.md?plain=1#L195-L198).
- **The download can be skipped by putting the files in place first.** A file [counts as in place when it has its name and its pinned size](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/util/ModelFiles.scala#L181-L187), and no start hashes it. The files go in a folder named `v1` in the Models directory, which [`ALTITUDE_MODELS_DIR` names](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README.md?plain=1#L55-L70). Under Docker that folder's parent is [mounted as `/models`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-DOCKER.md?plain=1#L545-L563).
- **Altitude's workflow does exactly that.** It [keeps the Models directory in a GitHub cache](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/.github/workflows/jars.yml#L81-L140) whose key is a hash of the pins. The entry is 1.52 GB. Restoring it takes 10 to 23 s (measured in CI).
- **A download on a GitHub machine is fast too.** The one run that filled the cache, on 11 December, [fetched all seven files in 36 s](https://github.com/papito/altitude/actions/runs/48893245545/job/150365028868) (measured in CI, once).
- **Glide would need its own copy of that cache.** A [cache belongs to one repository](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching). The limit is 10 GB for a repository, and an entry that nothing has read for 7 days is removed. A check that runs less than once a week would download the files each time (my reading).
- **A download depends on two outside hosts.** Six files come from a GitHub release of [`renegade-otter/altitude-models`](https://github.com/renegade-otter/altitude-models), and the face recognition model from [a pinned revision on Hugging Face](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README.md?plain=1#L82-L86). That model is under a non-commercial research license, which is why Altitude doesn't host it itself.

What each model adds to a Library at import:

| Files | What the import makes with them |
|---|---|
| The face detector and the face recognition model | Faces and People |
| The two Scene models | A Scene embedding for each image, which Sequences and Describe search use |
| The text model with its two tables | Nothing at import. A Describe search [opens it at the first description](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/Altitude.scala#L392-L395) |

The Scene models add about 0.75 s for each image (maintainers say, in the [testing guide](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-TESTING.md?plain=1#L115-L121)).

## Setup, a Library and an Import without a browser

All three work with plain HTTP requests. Two scripts in Altitude's repo do it today: the smoke tests in bash with `curl` ([`smoke-common.sh`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/smoke-common.sh#L70-L123)), and the user guide's builder in Node with `fetch` ([`library.mjs`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/library.mjs#L122-L273)).

| Step | Request | What comes back |
|---|---|---|
| Setup | [`POST /htmx/setup`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/partial/SetupFormController.scala#L69-L148) with a JSON body: `repositoryName`, `adminName`, `adminUsername`, `adminEmail`, `password`, `password2`. No login | 200, the first Library's ID in the header `HX-Redirect: /r/{id}`, and the Admin's login token in the cookie `auth_token` |
| Log in | [`POST /login`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/SessionController.scala#L57-L84) with the form fields `login` and `password` | 302 and the same cookie |
| Every later request | The cookie's value as `Authorization: Bearer …` | A route that needs a login [takes it](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/decorators.scala#L171-L185) in place of the cookie |
| Open an Import | [`POST /import/r/{id}/imports`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/ImportController.scala#L31-L48) with a JSON body: `expectedFiles`, and `destFolderId` to skip Triage | The Import's ID |
| Send a file | [`POST /import/r/{id}/imports/{importId}/files?relPath=…`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/ImportController.scala#L61-L82), one request for each file, with the file as the body | 200 and the file's outcome so far |
| Close the Import | [`POST /import/r/{id}/imports/{importId}/close`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/ImportController.scala#L97-L108) | 200. The files are still being imported |
| Wait for the end | `GET /htmx/import/r/{id}/history`, repeated until the Import has ended | The Import history as HTML. Both scripts look in it for the class `import in-progress` |

What a script has to get right:

- **The header, not the status, shows that Setup worked.** A form that is refused [comes back as 200 too](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/partial/SetupFormController.scala#L122), with the form in the body. Once a server is set up, Setup answers 400.
- **The cookie is `Secure`.** `curl` doesn't send it back over plain HTTP, which is why both scripts send its value as a Bearer header.
- **A restart logs everyone out.** The login token's key is [made anew by each process](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/requests-and-access.md?plain=1#L275-L279), so a script logs in again after every start.
- **Where the photos land is the script's choice.** Without `destFolderId` an Import's files [stay in Triage](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/import.md?plain=1#L221-L225). With it, they are sorted into folders that mirror each file's `relPath`. The user guide's script does both: three people's photos into Triage, the rest into ten folders.
- **Order needs care.** That script [sends one file at a time](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/library.mjs#L197-L205), so that the photos are imported in the same order on every run. People are numbered as their first photo arrives.
- **Each run makes new IDs and new import dates.** An asset gets its ID during its import. A test can know names before the run, but no ID (my reading).

More of a Library can be made the same way. Altitude's scripts use the first two. The last two were found in the code and not read closely:

- Albums and Locations, with [`POST /htmx/album/r/{id}/add`, `POST /htmx/location/r/{id}/add`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/library.mjs#L234-L273) and a `PUT` that adds a folder's photos to one.
- Photos that are already on the server's disk, with an [External folder or a Watch folder](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/smoke-common.sh#L261-L269) in place of uploads.
- A second Library, with [`POST /htmx/library/r/{id}/new`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/web/partial/LibraryActionController.scala#L27-L52).
- Another account, such as a Guest, with [`POST /htmx/users/r/{id}/add`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/Urls.scala#L248-L251).

### The cost of depending on these requests

- **They are the web app's routes.** Most are its forms, under `/htmx/`. The Glide API's spec says that even Altitude's other `/api/` routes "belong to its web app" and "can change freely". It also leaves out "Uploads, and any other change to a Library". So Setup and the import never become part of the Glide API (my reading).
- **Altitude's scripts read markup.** Its packaging guide warns that the smoke tests [depend on exact output](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/packaging.md?plain=1#L152-L155): the Import history's HTML, log lines, the order of fields in a JSON answer. Those scripts are fixed in the same change that breaks them. A copy in Glide's repo would break later, during one of Glide's own runs (my reading).
- **Setup may get a guard.** Altitude's readiness list has an open item: [a one-time Setup token printed to the log](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/READINESS.md?plain=1#L83-L84). A script would then have to read the log first (my reading).
- **The login will change.** [Sessions replace the login token](https://github.com/papito/altitude/issues/112) keeps the Bearer header, and a restart no longer logs anyone out (planned).

### A saved Library in place of an import

Altitude's scripts show two ways to skip the import at each run. Both also keep every ID the same from run to run.

- **A copy of a Data directory.** The user guide's builder [fills a Library once and keeps its Data directory](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/build.mjs#L38-L82). Each later run starts the jar on a copy, named by `ALTITUDE_DATA_DIR`.
- **A Backup and a Server restore.** `java -jar … --restore <path>` [loads a Backup into an empty server and exits](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-NATIVE.md?plain=1#L155-L183), with status 0 on success. A Backup holds every account, Library and Setting, and the Libraries' files. Both smoke tests restore one and [compare the assets, originals, Previews and people](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/smoke-common.sh#L377-L399) with what was backed up.

What limits both:

- **Altitude does not convert a database yet.** A changed schema is [written into the one schema file, and the database is made again](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/database.md?plain=1#L155-L164). The schema version [isn't raised](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/AGENTS.md?plain=1#L38-L39) for it.
- **An older database has already stopped opening.** The Docker guide says that a newer version [is not promised to open an older database](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-DOCKER.md?plain=1#L43-L49), and names two kinds of older database that the current version does not open. The later kind is any database from before the Backup page, which arrived one commit below `469ff38`.
- **So a saved Library belongs to one commit.** The user guide's builder puts [a hash of the schema file](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/build.mjs#L40-L48) into the saved directory's name, and fills a new one when the schema changes.
- **A Backup is made through the web app too.** The smoke tests [save the Backup page and press Back up now](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/smoke-common.sh#L337-L376) over HTTP, then read the Backup's name out of HTML.
- **Phone-size images will be made only at import.** [Phone-size images](https://github.com/papito/altitude/issues/113) says that existing Libraries are not converted. A Library saved before that piece has none of the images that Glide shows (planned).

## Sample photos and a filled database in Altitude's own tests

**Photos in git.** They are under [`altitude/test/resources/import/`](https://github.com/papito/altitude/tree/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/test/resources/import):

| Folder | Files | Size | What it is for |
|---|---|---|---|
| `images/` | 16 | 226 KB | Small images. `images/exif/` has seven with positions and a rotation |
| `people/` | 11 | 5.5 MB | Real faces, for People |
| `audio/` | 7 | 1.4 MB | MP3 files |

Everything else is [made while the tests run](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/testing-patterns.md?plain=1#L183-L196), "so that no binary is added to git": random images, short videos, frames that are nearly alike. The smoke tests make their one video with the `ffmpeg` program.

**A filled database.** There is none. The repo holds no database file, no dump and no Backup.

- Each integration test [makes its own Library and accounts](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-TESTING.md?plain=1#L91-L97) with helpers written in Scala, inside the test's own process.
- The tests that send HTTP requests build their fixtures the same way, ["never over HTTP"](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/testing-patterns.md?plain=1#L246-L250).
- Glide can't use those helpers: they run only inside Altitude's test process (my reading).

**A sample Library.** For browser checks and for the user guide, Altitude fills a Library from a public repo of stock photos, [`renegade-otter/altitude-doc-images`](https://github.com/renegade-otter/altitude-doc-images): 202 files, 70 MB, in folders for three people, groups of people and vintage cars.

- [`make sample-images`](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/sample-images.sh) fetches them once.
- The user guide's builder pins [one commit of that repo](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/library.mjs#L15-L18) and makes a Library named "Personal" with [ten folders, ten Locations and ten albums](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/example-library.mjs).
- [Few of those photos carry a date, and none a position](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/scripts/guide-figures/README.md?plain=1#L104-L105). There is no video among them.

**Whether Glide could reuse them.**

- **Reading the files from a checkout: yes** (my reading). A script that checks Altitude out to build the jar has `altitude/test/resources/import/` on disk, and can send those files to the server.
- **Copying the files into Glide's repo: an open question.** Altitude has [no LICENSE file](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/READINESS.md?plain=1#L436); its build declares MIT. Nothing in the repo says where the photos in `people/` come from. Their names are those of actors and films.
- **Fetching the stock photos: yes, as Altitude does.** They are under the Pexels license, and the repo's [README](https://github.com/renegade-otter/altitude-doc-images/blob/23fba28dd032262b5cf4432230de9ebc21aa7f6f/README.md) says not to pass them on as standalone files. Fetching a pinned commit copies nothing into Glide's repo (my reading).
- **Calling the scripts: maybe.** `library.mjs` and `server.mjs` import only Node's own modules, so a Node script could call them from a checkout (my reading; nobody has tried). They would then change whenever Altitude changes them.
- **What is missing for Glide's tests.** A test of dates needs photos with dates, and the sample Library has few. A test of video needs a video made during the run.

## How long a start and a small import take

All times in this table are **measured in CI**. They come from the logs of ten runs that passed on the `ubuntu-24.04` machine between 22 and 24 December, unless a row says otherwise. The start, Setup and import rows are from [one of them](https://github.com/papito/altitude/actions/runs/51474575051/job/159071916432).

| Step | Time |
|---|---|
| Install the four system packages, and `ffmpeg` for the smoke test's video | 18 to 34 s. One run took 215 s |
| Get the model files back from the cache | 10 to 23 s |
| Download the model files with no cache (one run, Linux ARM, 11 December) | 36 s |
| Build the jar, with the dependencies restored from a cache | 72 to 130 s |
| Build the jar with nothing cached (one run, 11 December) | 64 s on Linux ARM, 128 s on macOS, 162 s on Windows. On Linux x86 it failed at once: Maven Central refused the download of Mill with a 429 |
| First start, until `/api/health` answers | 6 s |
| Setup | Under 1 s |
| Import of 11 photos with faces and one 3-second video, with all models running | 9 s |
| Stop | 1 s |
| A second start and stop | 7 s |
| The whole smoke run | 33 to 43 s |

On the `macos-15` machine, [the one run](https://github.com/papito/altitude/actions/runs/51576289387/job/159406999408) that has the newer backup steps took 11 s to start, 27 s for the same import, 2 s for a backup and 2 s for a Server restore. A start on the restored Data directory, with a comparison of 13 assets, took 8 s.

From these numbers:

- **An empty Linux machine to a small filled Library: about 2 to 4 minutes** (my estimate). That covers the packages, the model files, the build, a start, Setup and the small import.
- **With the jar kept from an earlier run: about a minute** (my estimate).
- **The 202 sample photos: 2 to 3 minutes more** (my estimate, from 12 files in 9 s). Nothing in CI imports them.
- **The Docker image: not measured anywhere.** Its build compiles the same sources in two stages, pulls two base images and installs packages. Without a layer cache, 4 to 8 minutes is a guess (my estimate).

**Whether it fits.** It does: Altitude's workflow does all of it at every push.

- GitHub's standard Linux machine has [4 processors, 16 GB of memory and 14 GB of disk](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) for a public repository. Glide's repository is public.
- Altitude asks for [6 GB of memory at least](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/README-DOCKER.md?plain=1#L80-L91). An import uses half the processors at most.
- For a private repository the same machine has 2 processors and 8 GB. That is above Altitude's minimum, but nobody has tried it.
- The model files, the dependencies and the jar take about 2 GB of the disk, before what the build itself writes (my estimate).

**The newest code had not passed when this was written.** Commit `f46bbbe`, which added the backup, is one commit below `469ff38`. In [its run](https://github.com/papito/altitude/actions/runs/51576289387) the Windows job failed in the test suites, macOS passed, and both Linux jobs had been running the test suites for more than an hour. The suites usually take 7 to 11 minutes. So no Linux run has done the smoke test's backup and Server restore yet.

## Which routes of the Glide API exist today

None.

- **No route under `/api/v1/` is in the code.** [`routes/api/`](https://github.com/papito/altitude/tree/469ff38ed90218a013362f995c82bbef4fb49ce6/altitude/src/altitude/core/routes/api) holds eight controllers: the health check, and seven for the web app, with paths such as `/api/folder/r/{id}/tree`. The code has no API level either.
- **The spec is hours old.** [The Glide API and the server work it needs](https://github.com/papito/altitude/issues/111) was opened on 2026-12-24. Its 12 sub-issues are all open. No pull request or branch works on one: the only open pull request is about something else.
- **Two things that the spec builds on already exist.** A route takes a login as a Bearer header, and a request to `/api/…` with no login [gets a JSON 401](https://github.com/papito/altitude/blob/469ff38ed90218a013362f995c82bbef4fb49ce6/docs/requests-and-access.md?plain=1#L110-L116). `/api/health` exists, and the spec doesn't list it.

The 14 routes of the spec, with the piece that builds each (all planned):

| Route | Piece |
|---|---|
| `GET /api/v1/server` | [4](https://github.com/papito/altitude/issues/115) |
| `POST /api/v1/session`, `DELETE /api/v1/session`, `GET /api/v1/account` | [6](https://github.com/papito/altitude/issues/117) |
| `GET /api/v1/r/{libraryId}/folders`, `/albums`, `/locations`, `/people` | [8](https://github.com/papito/altitude/issues/119) |
| `GET /api/v1/r/{libraryId}/assets` | [9](https://github.com/papito/altitude/issues/120) |
| `GET /api/v1/r/{libraryId}/assets/{assetId}/images/{size}`, `/original`, and `GET /api/v1/r/{libraryId}/faces/{faceId}/image` | [10](https://github.com/papito/altitude/issues/121) |
| `GET /api/v1/r/{libraryId}/days` | [11](https://github.com/papito/altitude/issues/122) |
| `GET /api/v1/r/{libraryId}/assets/{assetId}` | [12](https://github.com/papito/altitude/issues/123) |

What the spec says that matters for a test server:

- **Three pieces come first and change stored data**: [sessions](https://github.com/papito/altitude/issues/112), [phone-size images](https://github.com/papito/altitude/issues/113), and [width and height as shown](https://github.com/papito/altitude/issues/114). The spec puts them "before Altitude's first real release", because existing databases aren't converted until then.
- **The API level is 0 while the pieces are built**, "and anything can still be renamed or removed". The last piece raises it to 1.
- **`GET /api/v1/server` will answer before Setup**, with `isSetUp` and `apiLevel`. A script could use it to learn whether a server is set up and which API level it has.
- **Altitude will describe the Glide API itself**, in `docs/glide-api.yaml`, and its tests will fail when a route or a field is in the description and not in the server, or the other way round.

## Unconfirmed

- Whether the requests behave as this note describes. Nothing was run. The CI logs show that the smoke test's Setup and import pass on Linux up to commit `f5a8dc9`.
- How long the Docker image takes to build on a GitHub machine, and whether its build cache can be kept between runs.
- How long an import of the 202 sample photos takes there.
- How much memory a start and a small import use at their peak.
- Whether a Backup or a Data directory made at one commit opens at a later one. The docs promise nothing, and no test tries it.
- Whether `library.mjs` and `server.mjs` work when another repo's script imports them.
- Where the photos in `people/` come from, and on what terms they may be copied.
- The fields that `POST /htmx/users/r/{id}/add` takes. Only the route's path was read.
- Whether the Linux jobs of `f46bbbe` end in a pass, a failure or the 90-minute limit.
- Whether the Setup token of the readiness list will be built, and when.
