# pokedex-tracker
Keep the tracker offline. Never commit personal collections, videos, credentials or signing keys.
Preserve existing regional JSON imports. Treat absent fields as unknown and keep imported progress on upgrades.
Run node --test tests/*.test.js and node --check app/src/main/assets/ui.js after changes. Run gradle :app:testDebugUnitTest and build with gradle :app:assembleDebug when Android SDK 35 is available. Report untested changes.

Use local feature branches and focused commits. Do not push without explicit approval.
Update CHANGELOG.md for changes. Add regression tests with synthetic data only.
Keep scanning on device, without account credentials. Keep private recordings, frames and exports outside the repository.

## Release every merge to main

When the user authorizes a merge to main, that also authorizes creating and publishing its release. Do not request separate release approval. Development pushes stay unpublished.

- Before merging, check existing tags and releases. Continue the beta series unless the user specifies another channel. Write user-facing notes in `.github/releases/<tag>.md` covering changes since the last release, upgrade steps and known limitations. Update CHANGELOG.md in the same merge.
- After main CI passes, tag the exact merged commit and push that version tag to trigger the Android workflow. Avoid duplicate releases on retries. Never move a published tag.
- Verify the public release, APK checksum, signing certificate and version. Share the release notes and direct APK links. If verification or publication fails, report the blocker and keep the release pending.
