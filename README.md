# pokedex-tracker

An offline Android Pokédex checklist with a browser preview. Java hosts a bundled HTML and JavaScript interface in Android WebView.

## Try it from VS Code

Open the project folder. In its terminal run `python3 -m http.server 8080 --bind 127.0.0.1 --directory app/src/main/assets` and visit http://127.0.0.1:8080. On Windows use py instead of python3.

Choose Import once per regional JSON file. Each file must contain an entries array with dex_id (positive integer), name, region and caught (boolean). Optional fields include seen, evolve_from, requirement and standard_candy. Totals cover only imported entries. Filter by region or status. Tap a status and confirm to cycle through states. A new import retains existing catches. Export Backup before clearing storage or changing devices. Backups contain entries, excluding regional header totals. Browser and Android storage are independent. Video scanning is planned.

## Build

Use JDK 17, Gradle 8.9 and Android SDK 35. Set ANDROID_HOME and run `gradle :app:assembleDebug`. This starter uses installed Gradle without a wrapper. GitHub Actions also runs tests and builds a debug APK. Under Actions select Android and a successful run, then download pokedex-tracker-debug. Different CI runs can use different debug signing keys. Back up before reinstalling.

## GitHub

If starting from a ZIP, extract it and open the folder containing settings.gradle. Initialize Repository in Source Control. Review files, stage, commit, then run Publish to GitHub from the Command Palette. Choose private. If already cloned, use a feature branch and push a pull request instead.

Run `node --test tests/*.test.js` with Node 22. Keep recordings, exports and credentials outside the repository.
