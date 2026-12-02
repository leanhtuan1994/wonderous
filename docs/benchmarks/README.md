# Reproducing the Wonderous Home benchmark

These runs compare the first illustrated screen and four one-second swipes between the Great Wall and Petra. The paired app comparisons contain one warm-up pair (pair 0), followed by seven measured pairs. Each app runs once per pair and the order alternates. Summary values are medians of the seven per-app observations. The original Nitro measurements were taken in a separate session with a fresh Flutter control. Use the Flutter rows from the **same CSV** when comparing implementations.

## Android release on a physical phone

The Galaxy S21 FE (SM-G990E) ran Android 16, API 36, at 1080 × 2340, density 480, and 60 Hz. All three measured APKs used the same local test certificate and contained only arm64-v8a native code. Both apps had completed onboarding in English and last opened the Great Wall. Runs used bundled artwork, retained app data, warm OS caches and the phone's existing network. The phone was connected over USB. CPU clocks and temperature were uncontrolled.

1. Check out Flutter Wonderous at `30ccc36a276223ebbb85dbb290d6ff2facf001ed`. With Flutter 3.47.1, run `flutter pub get --enforce-lockfile` and `flutter build apk --no-pub --release --target-platform android-arm64 --split-per-abi`.
2. For Nitro, install dependencies with `bun install --frozen-lockfile`, then run `bun run android --build-only --release --abi arm64-v8a` with JDK 17. Use `8ce3a0c` for the earlier Nitro build. Sign unsigned APKs with a local test key and install both apps on the phone.
3. On the matching device, record the previous display settings, select 60 Hz, keep the screen awake, and open the Great Wall in each app. Run the following from the Nitro checkout with only the intended Android phone connected. Use new output filenames for repeat runs. Restore the previous display settings afterward.

```sh
device=$(adb -d get-serialno)
adb -s "$device" shell cmd package compile -f -m speed com.gskinner.flutter.wonders
adb -s "$device" shell cmd package compile -f -m speed com.leanhtuan.wonderous
python3 tools/benchmark-android.py "$device" android-release.csv
python3 tools/benchmark-android.py "$device" android-visible-home.csv --visible-home-only
```

- **Initial display** is Android's `am start -W` TotalTime after force-stopping both processes. The separate visible-Home run measures elapsed host time until a screenshot matches the sky of the Great Wall. It includes ADB launch, screenshot acquisition, transfer and inspection. The previous negative poll is also recorded. Both checks can include OS launch visuals. Neither measures readiness to accept input.
- **Memory** is the app's `TOTAL PSS` from `dumpsys meminfo`, five seconds after initial display and again after the four swipes. The graphics line from that service and each process's allocation from `dumpsys gpu --gpumem` have different coverage on this phone. The two values overlap, so adding them would double-count some allocations.
- **Frame intervals** come from the actual presentation timestamps in `SurfaceFlinger --latency`, sampled on Flutter's content SurfaceView and Nitro's activity buffer. Each swipe starts with a cleared history. The script computes intervals within each swipe, pools four swipes, and takes the nearest-rank p95 for that trial. The main p95 covers the drag. A second sample includes 500 ms after finger release. The script checks the display period and the expected scene after each swipe. Gaps include time when the app did not submit a new buffer. Results describe these gestures at 60 Hz.
- **Package size** is the signed arm64 APK size in MiB. Depending on tool versions, signing and packaging, rebuilding can change its checksum.

| Tested APK | Bytes | SHA-256 |
| --- | ---: | --- |
| Flutter | 66,927,960 | `9f59dcd9eaa03e6bcd4fb4a7b888eb9cf7858d3aeda686cab1e965e57ea7bef3` |
| Nitro before | 70,791,765 | `63983a2a04d4fd8641d55912eb7006cf4c8c43fae0e3800c12563a599402ef55` |
| Nitro optimized | 64,094,805 | `050484429650be59bf5e569aa35016a35ceded282dea457b8b036fb848febc46` |

[Android before optimization](android-baseline.csv) · [Android optimized](android-release.csv) · [Android visible Home](android-visible-home.csv) · [Android runner](../../tools/benchmark-android.py)

A separate visual check opened the Great Wall article and gallery on the optimized phone build. Comparing settled Great Wall Home and article screenshots before and after optimization yielded SSIM of 0.9987 and 0.9982. Each capture was cropped to 1080 × 2140 at (0, 110) to exclude system bars, resized to 540 pixels wide and compared with FFmpeg. This check covers only those two static views.

Across all seven release pairs, Nitro Home PSS was 27.8–30.8% above Flutter. The swipe p95 differed by less than 1% in every pair. Beating Flutter’s 16.99 ms by 20% would require a p95 of 13.59 ms on a display with a 16.67 ms refresh period. For this workload, meeting the original performance target therefore depends on reducing Home PSS.

### What contributes to Home PSS?

Two local diagnostic builds used the same optimized native libraries and bundled resources. In one, only the illustration component returned no content. In the other, the root mounted a single solid-color Nitro view. Their settled screens were verified separately. Each condition was launched four times at 60 Hz, with the first launch excluded. The full release was measured before and after these controls. Only the full app is eligible for the performance comparison.

| Diagnostic condition on the Galaxy S21 FE | Median Home PSS |
| --- | ---: |
| Full app before controls | 144.93 MiB |
| Single solid-color Nitro view | 84.32 MiB |
| Home with its controls and no illustration | 98.40 MiB |
| Full app restored | 145.21 MiB |

A 20% reduction from Flutter's paired Home PSS would require **88.68 MiB**. Home with the complete illustration removed still exceeded that target. Android's graphics allocator listed four full-screen window buffers totaling 38.85 MiB in the complete app, plus 36.58 MiB of hardware image buffers. Allocation sizes and process PSS have different accounting. The diagnostic isolates the cost of the current implementation on this phone. [Memory control trials](android-memory-controls.csv)

## iOS Simulator

The iPhone 17 simulator ran iOS 27.2 on an Apple M1 Pro. The installed original was built from the same upstream revision with Flutter 3.44.6 in Debug/JIT mode. Nitro UI 0.3.0 also ran in Debug with its JavaScript bundled. The runner passes `-WonderousBundledDebug` to launch the bundle locally. Both builds ran standalone in the same simulator. These results describe Simulator Debug behavior. An iPhone release comparison needs physical hardware.

With Xcode, Argent CLI and ImageMagick installed, build Flutter with `flutter build ios --simulator --debug` and Nitro with `bun run ios --build-only`. Install both .app bundles with `xcrun simctl install`, finish onboarding, and select the Great Wall in both. Supply the booted simulator's UDID.

```sh
python3 tools/benchmark-ios.py "$SIMULATOR_UDID" ios-debug.csv
```

The runner terminates both processes, launches one app and polls screenshots until the Great Wall sky is visible. Timing includes simctl, screenshot sampling and potential OS launch snapshots. It collects physical footprint with `vmmap -summary` five seconds later, drives the same four swipes with Argent, verifies each destination, and samples memory again. Simulator footprint and Android PSS measure different things. This run does not collect iOS frame presentation times.

[iOS Debug observations](ios-debug.csv) · [iOS runner](../../tools/benchmark-ios.py)

### Standalone Nitro Release

The iPhone 17 simulator can also run Nitro's Release build. With Flutter 3.47.1 the command `flutter build ios --no-pub --simulator --release` stops with `Release mode is not supported for simulators.` A matched Release comparison of the two apps requires an iPhone.

Build Nitro with `bun run ios --build-only --release`, install the resulting Release-iphonesimulator app with `xcrun simctl install`, and select the Great Wall. The runner checks the installed app for the Release Hermes bytecode bundle and launches normally. It takes one warm-up and seven observations of Nitro alone using the same screenshot, memory and swipe checks as the Debug comparison.

```sh
python3 tools/benchmark-ios.py "$SIMULATOR_UDID" ios-nitro-release.csv --nitro-release
```

The measured artifact was built with Xcode 27.2 (27B52) for `iphonesimulator`. The installed executable's SHA-256 was `a9cc208370324949f04cdeb6a2d5c728e923e01778364f187479c1039fa574ba` and the SHA-256 of `main.hbc` was `0c0c1c6e26dd64485273535d3ada5c07586bc8410d1051da4c6c1c1cf5901224`. [Nitro Release observations](ios-nitro-release.csv)

## Testing a twofold improvement

For elapsed time, memory and package size, a twofold improvement means at most half the value of the matched Flutter control. On the Galaxy S21 FE, this requires an initial display in 114.5 ms, Home PSS at or below 55.425 MiB and a swipe presentation p95 of 8.495 ms. Flutter already presents essentially every refresh at 60 Hz. One refresh takes 16.67 ms. The presentation requirement is therefore unattainable in this workload, even if the app finishes its work sooner. The single-view memory control above also used 84.32 MiB on the existing runtime. This is an observed control for this build, not a universal lower bound. [Android frame deadlines](https://developer.android.com/topic/performance/issues/render)

The release bundle uses Hermes bytecode and a statically compiled framework with Rolldown. React Native's guidance on avoiding startup side effects applies here. Metro configuration options do not control this build. The experimental variant moved each wonder's scene module behind a synchronous getter, preserving the illustration, network behavior, image densities and original gestures. Both variants were built with the normal release command. The renderer already runs entrance and fade animations through native view animators. Pager settling still advances React state on animation frames, so reducing that work could improve CPU cost even when the on-screen interval stays at one refresh. [React Native JavaScript loading](https://reactnative.dev/docs/optimizing-javascript-loading) · [React Native performance](https://reactnative.dev/docs/performance) · [Nitro 0.3.0 bundler](https://github.com/margelo/nitro-ui/blob/v0.3.0/packages/bundler/src/staticFramework.ts)

Another hypothesis was accumulation of expired JSI handles. In the installed Nitro core, `JSICache::addToCache` removes expired references before growing the vector, so the historical report alone does not establish a leak in this release. The signed Nitro APK also contains 35.18 MiB of PNG and JPEG payloads and 22.19 MiB of native libraries. Removing byte-identical copies among the packaged PNGs, JPEGs and fonts would save only 334 bytes. All 129 packaged JPEGs were also passed through lossless jpegtran coefficient recoding with optimized Huffman tables, both sequential and progressive, retaining metadata. Selecting the smallest encoding per image saved zero bytes across 13,340,717 bytes. Halving Flutter's APK would require reaching 31.91 MiB. [Upstream JSI cache report](https://github.com/margelo/nitro-ui/issues/59)

**Deferring scene modules on iOS.** In seven alternating Release pairs on the iPhone 17 Simulator, the first captured Home appeared at 3,219 ms for the unchanged build and 3,154 ms for the deferred build. The latter was earlier in four pairs and later in three. Median footprint rose from 67.3 to 67.6 MiB at Home and from 114.5 to 114.8 MiB after four swipes. Each trial reinstalled its variant before launching, so compare only the two columns in this experiment. The small difference in observed startup and the higher footprint did not justify adopting the variant. The phone completed only the warm-up pair before Google Play Protect requested confirmation during reinstallation; this does not support an Android A/B conclusion. [iOS A/B trials](ios-deferred-scenes.csv)

**Android CPU time during paging.** In a separate seven-pair run with the two standard Release apps, Nitro consumed **3.27 CPU-seconds** across four swipes, versus **3.68 CPU-seconds** for Flutter (11% less). The corresponding median measurement windows lasted 6.47 and 6.42 seconds. The script adds the app process's user and kernel CPU ticks across threads, from immediately before each swipe through 500 ms after release. It excludes time spent in other processes and on the GPU. Reproduce this test with the same device preparation and the command below. [CPU trials](android-swipe-cpu.csv)

```sh
python3 tools/benchmark-android.py "$device" android-swipe-cpu.csv --swipe-cpu-only
```

A separate diagnostic sampled thread CPU ticks around the same four gestures. Nitro’s main thread used 1.33 CPU-seconds and its Android RenderThread used 1.13. This single pass identifies both threads as profiling targets. It cannot attribute all main-thread work to React or predict the gain from changing the pager.
