# Changelog

## Unreleased

- Recheck weak video readings with up to 120 extra frames between samples. Skip duplicate checks and keep disagreements in review.
- Added an in-app shortcut to place the progress widget, with manual instructions for other launchers.

- Added the Pokédex progress home screen widget. It shows released-species completion and seen-only counts and opens the tracker on tap.

- Sample scrolling recordings more frequently, check the final frame, flag gaps and skip single-frame video estimates, unclear results and conflicts by default. Screenshots still support one clear reading.

## 0.1.0-beta.8 — 2026-12-24

- Added Eggs with offline seasonal and event hatch lists, source and distance filters, regional form labels and collection matches. Local egg events can specify distance.

- Added Raids with current and upcoming bosses, rotation dates, tier and collection filters, and locally saved raid schedules. Bundled coverage runs through January 5, 2027.

## 0.1.0-beta.7 — 2026-12-24

- Added Events with offline encounter matching, local event entry and time filters. Includes selected Winter Holiday and New Year’s encounters. Clearing tracker data also removes local events.

## 0.1.0-beta.6 — 2026-12-24

- Added Travel, an offline planner for regional exclusives. Filter by continent, country or territory and registration status. Check local forms, encounter methods and regional evolution requirements.

## 0.1.0-beta.5 — 2026-12-24

- Added offline evolution recommendations under Collection → Missing → Evolution. Prioritize registered source species across regions and check standard candy costs and selected evolution conditions.

## 0.1.0-beta.4 — 2026-12-23

- Added Manage data with a confirmed reset of saved collection entries, history and repair undo.

- Added offline acquisition filters to Collection → Missing. Browse past wild encounters, evolutions, raids, eggs, research, regional restrictions and special encounters. Optionally show unrecorded species separately without changing saved progress.

## 0.1.0-beta.3 — 2026-12-23

- Added History to compare saved imports, scans, edits, repairs and undo by region. See new catches, lost registrations and individual status transitions across up to 30 local snapshots.

- Restored downloadable Tracker Preview APKs for successful development builds. Preview installs separately from Tracker Plus. Increased Gradle memory for the additional build variant.

## 0.1.0-beta.2 — 2026-12-23

- Always count unreleased species as Unseen in regional progress, filters, scan review and repairs. Preserve prior registrations in backups and lock manual status changes until release.

- Added Collection Repair Mode to scan review. Compare saved and scanned statuses, merge without downgrades, or confirm corrections in one region. Skipped and unscanned entries stay unchanged. One local undo copy protects the latest repair.

- Documented the release process for each approved merge to main, including release notes and signed APK verification.

## 0.1.0-beta.1 — 2026-12-23

- First public beta. Version tags now publish a signed Tracker Plus APK and checksum. Development builds run tests without creating releases.

- Added CSV backup and restore alongside compact regional-compatible JSON. Both formats preview the merge and retain existing registrations and metadata.
- Raised the Android import limit to 16 MiB and applied the same file limit to exports and browser imports. Protected saved progress against stale writes, corrupt startup data and failed storage writes.

- Added Tracker Plus as a separate, consistently signed Android package for upgrades. GitHub Actions checks the package ID, version and signing certificate. Older debug installs can transfer progress via JSON backup and import.

- Added offline species release filters and regional totals using the 2026-12-23 snapshot. Unreleased catalogue entries can be browsed without importing them.

- Added a regional dashboard with catalogue completion and separate counts for sightings, unseen tiles, unknown sightings and unrecorded IDs. Select a region to view its saved entries.

- Added screenshot recognition and editable review for both media types. Users can save selected IDs directly into an empty or existing collection. Unknown and conflicting estimates default to Skip.
- Bundled English species names and region lookup for 1–1025. Added tests for scan merges, corrections, duplicate imports and retained metadata.

- Added four-column aqua grid recognition alongside the three-column preview. The scanner checks number alignment and distinguishes pale sprites, tinted silhouettes and centered number labels. Added synthetic regression tests.

- Added an Android-only, read-only scan preview with local frame sampling, duplicate filtering, bundled OCR and provisional tile estimates. The APK grows to about 44 MiB.
- Added JVM tests for label matching, duplicate frames, synthetic tiles and conflicting observations. The scanner branch runs these tests in CI.

- Configured Gradle dependency repositories so Android resource linking can resolve AAPT2.

- Updated Android SDK setup to request platform tools and both required build tool versions explicitly. Added JavaScript syntax and APK signature checks to CI.

- Documented the codebase audit, Android build failure, Mac setup and offline scanning roadmap.
- Added regression coverage for unknown sightings and preserving progress across imports and backup restores.
- Recorded branch, approval and test conventions. The collection storage format is unchanged.
