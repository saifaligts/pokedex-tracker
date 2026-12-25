# pokedex-tracker

An offline Android Pokédex checklist with a browser preview. Java hosts a bundled HTML and JavaScript interface in Android WebView.

## Install or update Tracker Plus

Open [GitHub Releases](https://github.com/saifaligts/pokedex-tracker/releases) and download **Tracker-Plus.apk** under Assets. Install it on Android 8.0 or newer. Back up first. Beta versions are marked as pre-releases.

Older GitHub debug APKs used temporary keys. Android rejects updates signed by a different key. Tracker Plus uses a separate package so both apps can stay installed. In the old app tap **Backup**, save the JSON outside the app, then use **Import** in Tracker Plus and confirm the merge. Verify counts and individual entries before retiring the old app. Storage is separate. Keep the original app and backup if import fails.

## Try it from VS Code

Open the project folder. In its terminal run `python3 -m http.server 8080 --bind 127.0.0.1 --directory app/src/main/assets` and visit http://127.0.0.1:8080. On Windows use py instead of python3.

Choose Import once per regional JSON file and confirm the preview. Each file must contain an entries array with dex_id (positive integer), name, region and caught (boolean). Optional fields include seen, evolve_from, requirement and standard_candy. Progress uses the full catalogue, including unreleased species. The collection list and backups include only saved entries. Filter by region or status. Tap a status and confirm to cycle through states. A new import retains existing catches. Export Backup before clearing storage or changing devices. Backups contain entries, excluding regional header totals. Browser and Android storage are independent. Android also supports reviewed scan imports.

## Backup and restore

Choose **Backup** and select **JSON backup** or **CSV backup**. Both include all saved entries, even when filters are active. Keep a separate copy before switching devices. JSON is recommended for archival use. The compact JSON keeps the original regional entries format.

Choose **Import** and select a UTF-8 JSON or comma-separated CSV file. Check the counts of new, updated and unchanged entries before confirming. Cancel leaves the collection untouched. Restoring merges by dex_id, keeps unrelated entries, retains catches and sightings, fills blank metadata and preserves positive variant flags. A restore cannot undo a catch. Use the manual status control for corrections. Duplicate or conflicting IDs reject the entire file.

CSV requires unique headers including dex_id, name, region and caught. Use true/false or 1/0 for flags. Leave unknown sightings blank. Quoted commas, newlines and escaped quotes are supported. Keep the _dex_extra_v1 column intact to preserve nulls, custom fields and nonstandard types. Exported text that might be interpreted as a formula is prefixed with an apostrophe that the importer removes. Avoid spreadsheet autoformatting when editing backups.

Files are limited to 16 MiB per import or export. Available browser or WebView storage can be smaller. Failed storage writes leave the previous collection intact. If the app reports unreadable storage, keep the installation and its data intact for recovery. Reopen the app before retrying after a concurrent change.

## Historical progress

Open **History** to compare the two most recent saved points. Choose **To** first, then pick an earlier **From** point. Select a region or compare all saved entries. The caught total shows the net change. The list shows each changed ID, its previous and new status, and a badge for new catches. A removed catch means the ID lost its caught status, including through a correction or undo.

The first change records your existing collection as a starting point. History begins with this version and cannot reconstruct earlier imports. The time is when the app saved the change, not the original catch date. Confirmed imports, scans, manual edits, repairs and undo create snapshots when recorded statuses change. Repeated identical imports, metadata-only edits, previews and canceled scans add no history.

History is local to this installation or browser profile. It holds at most 30 snapshots, with older points dropped sooner for large collections. JSON and CSV backups transfer the collection only. If saving history fails, the collection save still stands. Historical comparisons use the statuses recorded at the time, independent of the current release filter.

## Regional progress

Choose **Regions** to compare caught counts by region. Tap a card to filter the collection. **Unrecorded** means no saved entry exists. **Unknown** means the saved entry has no sighting information. The Missing filter lists saved uncaught entries only. The catalogue groups Meltan and Melmetal under Unknown unless imported with another region. Imported region names take precedence.

## Release filters

The selector above the progress bar applies to both Collection and Regions. **Released only** counts species that have debuted at least once, including past limited events. It does not predict current availability. **Unreleased only** and **Unseen** include every unreleased species, even without a scan. Unreleased species always count as Unseen. Manual edits are locked and scan review allows only Unseen or Skip. The original saved evidence stays in backups and becomes visible again when the offline catalogue marks the species released. Browsing does not add entries to storage or backups. **Release unknown** covers imported IDs beyond the snapshot. Full catalogue remains the default. A stored catch never changes when the snapshot changes.

The offline snapshot dated 2026-12-23 covers National IDs 1–1025. It uses the [One More Catch species list](https://www.onemorecatch.site/pokemon-go-missing-unreleased-unavailable/) and [Bulbapedia debut timeline](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_by_availability_%28GO%29). Three announced 2027 debuts remain unreleased. Forms and costumes are outside this classification. To refresh, verify actual debuts, update the ID set, coverage and date in `releases.js`, and revise the snapshot tests. No automatic network refresh occurs.

## Scan a screenshot or recording on Android

Tap **Scan screenshot or recording** and select a local portrait screenshot or video. Keep the app open. Review the detected species and use the dropdowns to correct or skip estimates. **Missing** includes seen-only and unseen estimates. Unknown, conflicting and unsupported results are skipped by default. IDs outside the scan are untouched.

### Collection repair

Select a mode in **Scan review**. Use **Discard** to exit without writing. Filters only change the list you see. Check all estimates before confirming.

- **Merge** is the default. Save selected registrations without losing existing catches or sightings.
- **Compare** is read-only. The Differences list highlights new or changed estimates alongside saved statuses. Saved IDs missing from the recording appear as “Not scanned”. Select a region to limit the comparison.
- **Replace region** can reverse an incorrect catch or sighting. Select one region, review the proposed statuses against the original recording, and correct or skip individual rows. The app keeps a separate set of choices for Merge. Uncertain estimates default to Skip. Check the verification box and confirm **Replace** to apply the changes across the selected region. Missed and skipped IDs, metadata and all other regions are preserved. Verification is manual. Use a complete recording for a whole-region repair.

**Undo last region repair** restores changed entries and removes entries added by the last repair, even after restarting. Undo stops if a repaired entry was edited later. Recovery is local to this installation. Each repair replaces the previous recovery copy. Export a JSON backup before multiple repairs.

The app stores collection entries and one local repair snapshot. English names for National IDs 1–1025 come from [PokéAPI species data](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_species_names.csv) bundled for offline lookup. Existing names and regions take precedence. Release status is maintained separately from collection data.

Use portrait recordings with the standard Pokémon tab selected. The scanner supports two layouts.

- On four-column aqua grids, it isolates teal digits and checks the spacing and numbering of labels within each row. A centered number needs a lower label in the same row to establish an unseen tile. An entire row of centered numbers can be ambiguous.
- On light three-column grids, it pairs consecutive numbers below the sprites.

Both paths need readable three- or four-digit labels. Isolated entries, overlays, different themes and rapid scrolls can cause misses. The scanner does not enforce regional boundaries. Check the first and last IDs in the review.
It samples at most 600 frames, at least 0.5 seconds apart. It skips near-duplicates and reports sample counts and first timestamps. The classifier estimates color, silhouette or empty tile. Pale sprites and loading tiles can look empty. Treat all readings as unverified, including repeated ones. Conflicting estimates are flagged.

The [bundled OCR model](https://developers.google.com/ml-kit/vision/text-recognition/v2/android) increases APK size. No network permission or account is required. For a smoke test in airplane mode use a synthetic three-second still video with three columns labelled 001, 002 and 003, a saturated red square above 001, a black square above 002 and a blank area above 003. Expect caught, seen only and unseen with five duplicates. Check that discarding the review leaves totals unchanged.

## Test locally

From the repository root with Node 22, run both checks. No npm install is needed.

```sh
node --test tests/*.test.js
node --check app/src/main/assets/ui.js
```

For a manual check, use a fresh browser profile. Save this synthetic example as a JSON file outside the repository and import it.

```json
{"entries":[
  {"dex_id":1,"name":"Example","region":"Test","caught":true},
  {"dex_id":2,"name":"Sample","region":"Test","caught":false,"seen":true},
  {"dex_id":3,"name":"Demo","region":"Test","caught":false}
]}
```

Select the Test region and expect 1/3 caught, two missing, one seen only and one unknown. Change Sample to caught, reload and reimport the original. Select Test again and expect 2/3 caught. Export Backup and import it in another empty profile to check restoration. Repeat on a test Android device to exercise the document picker. Stop the preview with Ctrl+C.

## Build on macOS

Install a JDK 17 registered with macOS and put the Gradle 8.9 distribution's bin directory on PATH. There is no wrapper. Install Android SDK Command-line Tools (latest) via Android Studio's SDK Manager or the standalone SDK. Adjust ANDROID_HOME if your SDK is elsewhere. Initial tool and dependency downloads need connectivity.

```sh
# Skip this assignment if JAVA_HOME already points to a local JDK 17.
export JAVA_HOME="${JAVA_HOME:-$(/usr/libexec/java_home -v 17)}"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
java -version
javac -version
gradle --version
sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-35" "build-tools;34.0.0" "build-tools;35.0.0"
gradle :app:testDebugUnitTest :app:assembleDebug
```

[Android Gradle Plugin 8.7](https://developer.android.com/build/releases/agp-8-7-0-release-notes) defaults to Build Tools 34.0.0. The workflow also requests 35.0.0.

Start one API 26+ emulator or connect an authorized USB debugging device. Use a disposable test device for the first install. For updates, back up first and use the same signing key. If signatures differ, avoid uninstalling the existing app until you have verified a restorable backup.

```sh
adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n dev.dex.tracker/.MainActivity
```

## Development

Use a local feature branch and review staged files. Keep recordings, exports, keys and credentials outside the repository. Push only with approval. Local debug builds use the original package and are for test devices. Signed releases use dev.dex.tracker.plus and the Android workflow run number as version code. Keep the dedicated key and password backed up privately. The workflow checks the public certificate fingerprint and requires TRACKER_KEYSTORE_BASE64 and TRACKER_STORE_PASSWORD in Actions secrets. Never regenerate the key for routine updates. See the [audit and roadmap](ROADMAP.md) for the CI repair and scanner limitations and [changelog](CHANGELOG.md) for changes.

## Download a development APK

Sign in to GitHub and open [Android Actions](https://github.com/saifaligts/pokedex-tracker/actions/workflows/android.yml). Select a successful run for your branch and commit. Under **Artifacts**, download **Tracker-Preview**, extract the ZIP and install **Tracker-Preview.apk**. Preview uses its own storage and package `dev.dex.tracker.preview`. Import a backup if you want to test with an existing collection. The public Tracker Plus app remains separate.

Preview uses a debug certificate that can differ between runners. If Android rejects a preview update, back up your preview data before uninstalling Tracker Preview. Keep Tracker Plus installed.

## Publishing releases

Successful branch pushes, pull requests and manual runs upload a test APK without creating a release. Each approved merge to main includes a release. Prepare release notes and update the changelog before merging. After CI passes on main, tag the exact merged commit and push the tag. The merge request authorizes this release. Use the next unused version. For example, for the second beta run:

```sh
git fetch origin main --tags
git tag -a v0.1.0-beta.2 origin/main -m "Tracker Plus 0.1.0 beta 2"
git push origin refs/tags/v0.1.0-beta.2
```

The Android workflow accepts vX.Y.Z for stable versions and suffixes -alpha.N, -beta.N or -rc.N for pre-releases. Only tag pushes for commits reachable from main sign and publish the APK. The public release includes a SHA-256 checksum and uses `.github/releases/<tag>.md` if present, otherwise GitHub generates notes. Keep the workflow filename stable to preserve increasing Android version codes. Never move a published tag.

## Finding missing Pokémon

Open **Collection → Missing**. Choose a method, region or release status and search by name or Pokédex number. Each result lists known historical routes, including the source Pokémon for evolutions and location hints for regional encounters. A species can match multiple filters. Regional hints describe usual restrictions on a particular route or form. Events may make other routes possible.

By default the list uses saved uncaught entries, including unknown sightings. **Include unrecorded species** also shows catalogue gaps as read-only suggestions, counted separately. Unreleased species remain locked as Unseen and have no suggested routes. Browsing never adds rows to storage, exports or history.

The offline guide in `app/src/main/assets/acquisition.js` is a curated species-level snapshot, not a live rotation schedule or exhaustive form guide. Sources include [PoGo API](https://pogoapi.net/documentation/) (evolution links, nests, Community Days, babies and past encounters), [GO Hub regional locations](https://pokemongohub.net/post/wiki/regional-pokemon-list/), [GO Fest research](https://leekduck.com/gofest-2026/special-research/) and [Pokémon GO event announcements](https://pokemongo.com/news), including [Sinnoh](https://pokemongo.com/news/sinnoh-celebration-event-2021), [Unova](https://pokemongo.com/news/unova-celebration-event-2021) and [Water Festival](https://pokemongo.com/news/water-festival-2025). When updating releases, verify new routes against event announcements and run the catalogue coverage test.

### Evolution recommendations

Choose **Collection → Missing → Evolution**. Targets whose immediate source species is registered appear first. Select **Only show evolutions from registered species** to narrow the list. The tracker checks all regions for sources, even when filtering targets by region. Use **Include unrecorded species** to explore gaps in partial scans.

Registration records a past catch. Verify current inventory, required forms, candy and special tasks in Pokémon GO. Imported costs and requirements take priority over estimates from the [PoGo API evolution table](https://pogoapi.net/api/v1/pokemon_evolutions.json). The offline guide omits some conditions and costs, including conflicting form requirements.

### Regional travel planner

Open **Travel**, choose a continent or country and filter by registration status. **Missing** lists saved uncaught entries. **Unrecorded** covers species absent from your scans. A caught species may have other forms to collect. Country results include partial ranges such as Hawaii for Comfey and the New York area for Bouffalant.

The bundled guide covers selected regional species and forms. Boundaries are approximate, and event spawns and raids rotate. The planner uses no GPS or network access. Update the destination groups in `travel.js` alongside the acquisition guide. References include [GO Hub’s regional list](https://pokemongohub.net/post/wiki/regional-pokemon-list/) and [Pokémon GO’s Flabébé evolution guide](https://pokemongo.com/news/valentines-day-event-2022).

### Event tracking

Open **Events** for active and upcoming encounters. Missing means a saved uncaught entry. Unrecorded means there is no saved entry. Registrations count by species across forms and costumes. Times follow the device’s local clock. The tracker refreshes on opening the tab, returning to the app and once per minute while viewing events.

The offline schedule includes selected encounters from [Winter Holiday](https://pokemongo.com/en/news/winter-holiday-2026) and [New Year’s 2027](https://www.pokemongo.com/en/news/new-years-2027) through January 4, 2027. Use **Add a local event** for later announcements. Enter one method per event and separate Pokédex numbers with commas or spaces. Entries marked unreleased stay hidden. Local events are device-only and excluded from collection backups. **Clear tracker data** removes them.

### Raid availability

Open **Raids** to browse current or upcoming rotations, then choose a tier and registration status. Counts use distinct species across forms and rotations. Dates use device local time. Schedules describe rotation windows, and each Gym has its own raid times. Use **Add a local raid rotation** to save a tier, dates and Pokédex numbers in Events. Existing local Raids entries appear under **Unspecified tier**. Manage or remove them in Events.

The offline snapshot covers selected bosses through January 5, 2027. Expired windows drop out automatically. Update seasonal windows in `events.js` alongside event announcements. The schedule uses [Leek Duck’s boss list](https://leekduck.com/raid-bosses/), [Therian rotation](https://leekduck.com/events/tornadus-thundurus-landorus-therian-formes-in-5-star-raid-battles-december-2026/) and [Mega Falinks dates](https://leekduck.com/events/mega-falinks-in-mega-raids-december-2026/). For Shadow Dialga the guide follows [GO Hub’s weekend schedule](https://pokemongohub.net/post/event/this-week-in-pokemon-go-december-21-27-2026/) within the [seasonal window](https://leekduck.com/events/shadow-dialga-in-shadow-raids-december-2026/), using estimated 6 am to 10 pm weekend boundaries.

### Egg availability

Open **Eggs** for current and upcoming hatch pools. Choose a distance, source or registration status. Counts use unique species across the selected pools. Regional forms share a species registration. Check each egg in Pokémon GO for its individual possibilities, especially eggs received before an event.

Use **Add a local egg pool** to save new dates and Pokédex numbers. Include the source in the event name. Older local egg events appear under **Unspecified distance**. Manage entries in Events.

The December 24, 2026 offline snapshot uses [Leek Duck’s hatch list](https://leekduck.com/eggs/) and [GO Hub’s egg guide](https://pokemongohub.net/post/guide/pokemon-go-eggs/). Seasonal entries expire on March 1, 2027 at 10 am device time. The guide shows the Chingling boost alongside the usual pool and assumes the announced New Year’s list replaces standard 2 km hatches during that event. See [Daydream Destinations](https://pokemongo.com/seasons/daydream-destinations), [Chingling Hatch Day](https://www.pokemongo.com/en/news/chingling-hatch-day-2026) and [New Year’s 2027](https://www.pokemongo.com/en/news/new-years-2027).

### Reviewing fast scrolls

Short recordings are sampled every 200 ms plus the final position. Longer recordings use up to 1,201 regular sample positions. For weak readings the scanner tries up to 120 extra midpoint frames, rejecting images that match either neighboring sample. More frequent OCR can increase scan time. The **Needs review** filter shows conflicting, unclear and single-frame video estimates. These start as **Skip** in Merge and Replace region. A screenshot still needs only one clear reading. The review header lists up to five gaps between detected IDs in each region. Check those sections with another slow recording or a screenshot. Gaps never create collection entries.

### Home screen widget

Open the tracker and tap **Add progress widget** to request placement on supported launchers. For manual setup, long-press the Android home screen, choose **Widgets**, find your tracker app and place **Pokédex progress**. Tap the widget to open the app. It uses the released catalogue across all regions regardless of screen filters, so compare it with **Released only**. The widget caches aggregate counts on the device and refreshes when the tracker loads, saves or clears collection data.
