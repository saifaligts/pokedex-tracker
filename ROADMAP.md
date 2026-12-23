# Offline tracker roadmap

## Feature order

1. **Scan and review** — screenshot and recording imports now support individual corrections, skipping and explicit save. Continue testing diverse captures.
2. **Regional completion** — Implemented full-catalogue progress from Kanto through Paldea. Saved statuses and unrecorded IDs are shown separately.
3. **Release status** — Implemented dated offline release filters for collection and regional totals. Keep the snapshot current with verified species debuts.
4. **Backups** — Implemented JSON and CSV round trips, shared size limits and a merge preview. Continue testing device-specific quotas and interruption recovery.
5. **History** — Implemented local status snapshots and comparisons between saved points, including per-region changes.
6. **Missing list** — add acquisition methods with source dates and unknown values.
7. **Evolution recommendations** — match prerequisites to missing species and distinguish registration from current inventory.
8. **Regional exclusives** — add locations and exceptions.
9. **Raid and egg availability** — load dated local schedules with expiration indicators.
10. **Events** — match missing entries to user-imported event windows. No live feeds or account login.
11. **Home screen widget** — show progress from a shared local snapshot after each save.

## Audit of f5c2258 on 2026-12-23

The single Android app module uses Java, Android Gradle Plugin 8.7.3, compile/target SDK 35 and minimum API 26. There is no Gradle wrapper. The manifest requests no permissions and disables Android backup. No account, network service, built-in species catalogue or video processing exists.

- `MainActivity.java` loads bundled assets, blocks navigation and exposes document pick/export via the Android bridge. A worker thread handles URI streams. The browser preview uses a file input and Blob downloads.
- `index.html` and `ui.js` render filters, progress and confirmed manual edits. The collection lives in WebView localStorage under `dex1`. Browser storage is separate. Keep the WebView origin stable until migration is verified.
- `model.js` validates each import before saving, merges by dex_id, rejects conflicting names or regions and preserves catches. Missing optional sighting evidence stays unknown. Missing includes all uncaught entries. Totals count imported rows only. A backup retains row fields but drops regional headers. Reimport merges progress and cannot undo a false catch.
- The four original Node tests cover merge, filters, rejection and synthetic regional counts. They exercise neither the Android bridge nor recognition.

## 1. Restore a verifiable build

[Android run 1](https://github.com/saifaligts/pokedex-tracker/actions/runs/51433198125/job/158931210191) passed Node and Java setup. The setup-android v3 step ran `sdkmanager tools`, which failed with “Failed to find package 'tools'”. SDK 35 installation, Gradle setup, assembly and APK upload were skipped.

Resolved on the build branch in [run 3](https://github.com/saifaligts/pokedex-tracker/actions/runs/51436794930). Both local and hosted builds verified the signed APK at d11eb82. Gradle also needed project repositories to resolve AAPT2. API 35 launch passed locally. API 26 remains untested.

Keep [setup-android](https://github.com/android-actions/setup-android) with an explicit `packages: platform-tools` input and keep the separate SDK install. Include Build Tools 34.0.0 for AGP 8.7 alongside the workflow's 35.0.0. CI checks UI syntax and verifies the APK signature. Consider a verified Gradle 8.9 wrapper for parity. Require a successful debug build, downloadable APK and offline launch on API 26 and 35 before relying on CI.

## 2. Protect existing collections

| Priority | Evidence and risk | Acceptance test |
| --- | --- | --- |
| High | The original Android reader rejected imports over 4,000,000 bytes. Both formats now use a 16 MiB cap. Pretty printing and normalized fields can make a valid collection impossible to restore. A synthetic 40,000-row input grew from 2,468,907 to 6,028,915 bytes in Node. | Ensure every successful export can be restored within documented limits. Test boundary sizes and multiple merged files. |
| High | Startup now blocks writes on malformed data and reports quota failures. Pending export text survives rotation but not process death. | Simulate malformed storage, full storage and recreation during document selection. Preserve original bytes and offer recovery or retry. |
| Medium | Partial evolution details can display undefined. The model keys only by number. | Hide missing details, retain unknowns and test two forms sharing a number before changing identity. |

Test upgrades on a disposable device with synthetic imports, manual edits and a same-key APK update. Verify both the original storage and exported rows. Keep private recordings and exports outside Git even when ignored.

## 3. Build a read-only scanner prototype

Local prototype status — Android 35 emulator testing in airplane mode passed for a synthetic three-column clip. The scanner uses bundled OCR and basic pixel thresholds, with a fixed crop above each number. The scanner sends observations to review. Only explicit saves update progress. Four-column aqua grids now use a separate digit mask, row alignment checks and sprite classifier. Two local recordings matched their reference exports by ID and status after tuning. Treat them as calibration data. Test independent recordings, including entirely empty rows and region transitions, before relying on the results. Blur and loading checks, regional ID validation, calibrated confidence and real-device performance remain open.

Keep the WebView for collection management. Put decoding and recognition in Java behind a small scan-session interface. This keeps large frames off the JavaScript bridge and allows independent tests of recognition and merge logic.

1. Pick a local video with ACTION_OPEN_DOCUMENT and video/*. Read the granted URI off the UI thread. Start with MediaMetadataRetriever for sparse sampling. Benchmark sequential MediaExtractor/MediaCodec decoding if seeking misses fast scrolls. Bound the frame queue, report progress, support cancellation and release resources on every exit.
2. Normalize orientation and locate the grid relative to the visible screen. Mask headers and overlays. Reject blurry or clipped tiles. Compare downsampled grid crops to skip near-duplicate frames while retaining newly exposed rows.
3. Crop number labels and benchmark [bundled on-device OCR](https://developers.google.com/ml-kit/vision/text-recognition/v2/android) in airplane mode on first use. Validate digits against regional ranges, nearby numbers and repeated observations. Require review for gaps or conflicts. Never infer a missing number solely from position.
4. Measure foreground coverage, saturation, brightness and edges inside the sprite area separately from the label. Compare full-color sprites, dark silhouettes and verified empty number tiles. Treat pale sprites, loading tiles and ambiguous frames as unknown. Calibrate thresholds on different devices and compression levels.
5. Aggregate independent observations by number within a selected region and view. Keep timestamp, evidence count, proposed state and separate ID and state confidence. Return small batches to the UI. Keep review images transient and discard session data on cancellation.

Exit when synthetic clips cover repeated frames, quick scrolls, rotation, interrupted decoding and ambiguous tiles without writing to dex1. Measure peak memory, elapsed time, ID errors, per-class precision and recall, coverage and review rate.

## 4. Review and import

Show a proposed diff with evidence before saving. Allow corrections and exclusions. Resolve names and regions from existing rows or a versioned offline catalogue. Leave unresolved IDs pending. Apply confirmed rows in one validated Dex.merge and save operation. Never downgrade progress automatically or interpret unobserved tiles as unseen. Repeating a scan must be idempotent. Test cancellation and failed saves.

The prior manually selected frames yielded Kanto 151/151 caught and Sinnoh 95/107 caught, 8 seen only and 4 unseen. These are user-reported reference totals. Compare individual IDs with private labels as well as totals, since swapped classifications can cancel out. Validate on separate unseen recordings before enabling any automatic acceptance.

## 5. Expand coverage and persistence

- Add versioned offline data for all regions, forms, release status and evolution requirements. Map legacy IDs to base entries without guessing forms. Keep imported and released denominators distinct.
- Track Shiny, Lucky, Perfect, XXL and XXS independently with unknown defaults. Require evidence from the relevant view or manual input.
- Before history and home screen widgets, introduce a single native database with transactional snapshots. Migrate dex1 once, verify every row, retain rollback data and test interrupted retries. Preserve legacy JSON import and add versioned JSON and CSV backups with round-trip tests.
