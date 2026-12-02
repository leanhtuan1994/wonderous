"""Measure paired Debug apps or a standalone Nitro Release on iOS Simulator."""
import argparse
import csv
import re
import subprocess
import tempfile
import time
from pathlib import Path

APPS = {"Flutter": "com.gskinner.flutter.wonders", "Nitro": "com.leanhtuan.wonderous"}


def run(*args):
    return subprocess.check_output(args, stderr=subprocess.DEVNULL, text=True).strip()


def scene(device, image, petra=False):
    run("xcrun", "simctl", "io", device, "screenshot", "--type=jpeg", str(image))
    pixels = subprocess.check_output(["magick", str(image), "-resize", "32x64!", "-depth", "8", "rgb:-"])
    matches = 0
    for x in (5, 18, 23, 27):
        for y in (5, 6, 7, 8):
            i = 3 * (y * 32 + x)
            r, g, b = pixels[i:i + 3]
            matches += (b > max(r, g) + 10) if petra else (g > r and g > b + 12)
    return matches >= 10


def memory(pid):
    summary = run("vmmap", "-summary", pid)
    value, unit = re.search(r"Physical footprint:\s+([\d.]+)([KMG])", summary).groups()
    return round(float(value) * {"K": 1/1024, "M": 1, "G": 1024}[unit], 2)


def trial(device, label, image, *, release=False):
    for bundle in APPS.values():
        subprocess.run(["xcrun", "simctl", "terminate", device, bundle], capture_output=True)
    time.sleep(0.7)
    args = ["-WonderousBundledDebug"] if label == "Nitro" and not release else []
    start = time.monotonic()
    launch = run("xcrun", "simctl", "launch", device, APPS[label], *args)
    pid = launch.split()[-1]
    while not scene(device, image):
        if time.monotonic() - start > 25:
            raise RuntimeError(f"{label} did not open Great Wall Home")
    visible = round(1000 * (time.monotonic() - start))
    time.sleep(5)
    home = memory(pid)
    for petra in (True, False, True, False):
        a, b = ("0.81", "0.19") if petra else ("0.19", "0.81")
        run("argent", "run", "gesture-swipe", "--udid", device, "--fromX", a, "--toX", b,
            "--fromY", "0.5", "--toY", "0.5", "--durationMs", "1000")
        time.sleep(1.1)
        if not scene(device, image, petra):
            raise RuntimeError(f"{label} did not reach the expected scene after the swipe")
    return {"home_observed_ms": visible, "home_footprint_mib": home, "post_swipe_footprint_mib": memory(pid)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("udid")
    parser.add_argument("output")
    parser.add_argument("--pairs", type=int, default=7)
    parser.add_argument("--nitro-release", action="store_true",
                        help="Measure the installed Simulator Release of Nitro alone")
    args = parser.parse_args()
    if args.pairs < 1:
        parser.error("--pairs must be positive")
    app = Path(run("xcrun", "simctl", "get_app_container", args.udid, APPS["Nitro"], "app"))
    if args.nitro_release:
        if not (app / "main.hbc").is_file() or (app / "NitroUI.debug.dylib").exists():
            parser.error("Install the Nitro Simulator Release containing main.hbc before measuring")
    else:
        if not (app / "main.js").is_file() or (app / "main.hbc").is_file():
            parser.error("Install Nitro Simulator Debug for paired runs, or use --nitro-release")
        flutter = Path(run("xcrun", "simctl", "get_app_container", args.udid, APPS["Flutter"], "app"))
        if not any(flutter.rglob("kernel_blob.bin")):
            parser.error("Install Flutter Simulator Debug for paired runs")
    with tempfile.TemporaryDirectory() as temp, open(args.output, "x", newline="") as output:
        writer = None
        for pair in range(args.pairs + 1):
            order = ["Nitro"] if args.nitro_release else (list(APPS) if pair % 2 else reversed(APPS))
            for app in order:
                row = {"pair": pair, "app": app, **trial(args.udid, app, Path(temp) / "screen.jpg", release=args.nitro_release)}
                print(row, flush=True)
                if writer is None:
                    writer = csv.DictWriter(output, fieldnames=list(row))
                    writer.writeheader()
                writer.writerow(row)
                output.flush()


if __name__ == "__main__":
    main()
