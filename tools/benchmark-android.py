"""Compare the two installed ARM64 releases on a 1080-wide, portrait 60 Hz Android display."""
import argparse
import csv
import math
import re
import shlex
import statistics
import struct
import subprocess
import time

PACKAGES = {"Flutter": "com.gskinner.flutter.wonders", "Nitro": "com.leanhtuan.wonderous"}


class Device:
    def __init__(self, serial, hz=60):
        self.adb = ["adb", "-s", serial]
        self.hz = hz

    def shell(self, command):
        return subprocess.check_output([*self.adb, "shell", command], text=True).strip()

    def matches_scene(self, expected):
        # The same offline illustrations give Great Wall a green sky and Petra a blue sky.
        raw = subprocess.check_output([*self.adb, "exec-out", "screencap"])
        width, height, fmt = struct.unpack_from("<III", raw)
        header = len(raw) - width * height * 4
        if width != 1080 or height < 2000 or fmt not in (1, 2) or header not in (12, 16):
            raise RuntimeError("Expected a 1080-wide portrait RGBA/RGBX capture")
        votes = []
        for x in range(620, 981, 40):
            for y in range(155, 296, 20):
                pos = header + 4 * (width * y + x)
                r, g, b = raw[pos:pos + 3]
                votes.append(g > r and g > b + 12 if expected == "Great Wall" else b > g + 12 and b > r)
        return sum(votes) >= len(votes) / 2

    def check_scene(self, expected):
        if not self.matches_scene(expected):
            raise RuntimeError(f"Screen did not reach {expected}; verify onboarding and Home")

    def content_layer(self, package):
        layers = self.shell("dumpsys SurfaceFlinger --list").splitlines()
        names = [line.removeprefix("RequestedLayerState{").split(" parentId=")[0] for line in layers
                 if package + "/" in line]
        if package == PACKAGES["Flutter"]:
            candidates = [name for name in names if "SurfaceView[" in name and "(BLAST)#" in name]
        else:
            candidates = [name for name in names if name.startswith(("VRI-", package + "/"))]
        if len(candidates) != 1:
            raise RuntimeError(f"Expected one content layer, found {candidates}")
        return candidates[0]

    def memory(self, package):
        summary = self.shell(f"dumpsys meminfo {package}")
        pss = int(re.search(r"TOTAL PSS:\s+(\d+)", summary)[1]) / 1024
        graphics = int(re.search(r"Graphics:\s+(\d+)", summary)[1]) / 1024
        pid = self.shell(f"pidof {package}")
        gpu = self.shell("dumpsys gpu --gpumem")
        driver = re.search(rf"Proc {pid} total: (\d+)", gpu)
        return round(pss, 2), round(graphics, 2), round(int(driver[1]) / 2**20, 2) if driver else None

    def drag(self, layer, to_petra):
        start, end = (875, 205) if to_petra else (205, 875)
        data = self.shell(
            f"dumpsys SurfaceFlinger --latency-clear; "
            f"input swipe {start} 1200 {end} 1200 1000; "
            f"dumpsys SurfaceFlinger --latency {shlex.quote(layer)}; echo SETTLE; sleep 0.5; "
            f"dumpsys SurfaceFlinger --latency {shlex.quote(layer)}"
        ).splitlines()
        if abs(int(data[0]) - 1e9 / self.hz) > 100000:
            raise RuntimeError(f"Expected {self.hz} Hz display, got period {data[0]} ns")
        def presentation_times(rows):
            return sorted({int(row.split()[1]) for row in rows if len(row.split()) == 3
                           and 0 < int(row.split()[1]) < 2**63 - 1})
        marker = data.index("SETTLE")
        times = presentation_times(data[1:marker])
        through_settle = presentation_times(data[marker + 2:])
        if len(times) < 2:
            raise RuntimeError(f"No comparable presentation times on {layer}")
        time.sleep(0.55)
        self.check_scene("Petra" if to_petra else "Great Wall")
        def intervals(timestamps):
            return [(b - a) / 1e6 for a, b in zip(timestamps, timestamps[1:])]
        return intervals(times), intervals(through_settle)

    def swipe_cpu(self, package):
        for app in PACKAGES.values():
            self.shell(f"am force-stop {app}")
        self.shell(f"am start -W -n {package}/.MainActivity")
        time.sleep(5)
        self.check_scene("Great Wall")
        layer = self.content_layer(package)
        period = int(self.shell(f"dumpsys SurfaceFlinger --latency {shlex.quote(layer)}").splitlines()[0])
        if abs(period - 1e9 / self.hz) > 100000:
            raise RuntimeError(f"Unexpected display period: {period} ns")
        pid = int(self.shell(f"pidof {package}"))
        hz = int(self.shell("getconf CLK_TCK"))
        cpu_ticks = 0
        elapsed = 0.0
        for to_petra in (True, False, True, False):
            start, end = (875, 205) if to_petra else (205, 875)
            # Read the process-group stat around each gesture on-device. The comm
            # field is parenthesized and may contain spaces; fields 14/15 are CPU.
            output = self.shell(
                f"cat /proc/{pid}/stat; cat /proc/uptime; "
                f"input swipe {start} 1200 {end} 1200 1000 && sleep 0.5 && "
                f"cat /proc/{pid}/stat && cat /proc/uptime"
            ).splitlines()
            before, t0, after, t1 = output
            def ticks(stat):
                fields = stat.rsplit(")", 1)[1].split()
                return int(fields[11]) + int(fields[12])
            cpu_ticks += ticks(after) - ticks(before)
            elapsed += float(t1.split()[0]) - float(t0.split()[0])
            time.sleep(0.55)
            self.check_scene("Petra" if to_petra else "Great Wall")
        return {"swipe_cpu_ms": round(1000 * cpu_ticks / hz, 2),
                "swipe_window_ms": round(1000 * elapsed),
                "mean_cpu_cores": round(cpu_ticks / hz / elapsed, 3)}

    def visible_home(self, package):
        for app in PACKAGES.values():
            self.shell(f"am force-stop {app}")
        time.sleep(0.7)
        start = time.monotonic()
        self.shell(f"am start -n {package}/.MainActivity")
        previous = 0
        for _ in range(30):
            if self.matches_scene("Great Wall"):
                elapsed = round((time.monotonic() - start) * 1000)
                return {"home_observed_ms": elapsed, "previous_poll_ms": previous}
            previous = round((time.monotonic() - start) * 1000)
        raise RuntimeError("Illustrated Home did not appear")

    def trial(self, package):
        for app in PACKAGES.values():
            self.shell(f"am force-stop {app}")
        output = self.shell(f"am start -W -n {package}/.MainActivity")
        if "LaunchState: COLD" not in output or "Status: ok" not in output:
            raise RuntimeError(output)
        launch = int(re.search(r"TotalTime:\s+(\d+)", output)[1])
        time.sleep(5)
        self.check_scene("Great Wall")
        pss, graphics, gpu = self.memory(package)
        layer = self.content_layer(package)
        intervals = []
        with_settle = []
        for to_petra in (True, False, True, False):
            drag, complete = self.drag(layer, to_petra)
            intervals.extend(drag)
            with_settle.extend(complete)
        ordered = sorted(intervals)
        post_pss, post_graphics, post_gpu = self.memory(package)
        return {
            "initial_display_ms": launch, "home_pss_mib": round(pss, 2),
            "p95_interval_ms": round(ordered[math.ceil(.95 * len(ordered)) - 1], 2),
            "p50_interval_ms": round(statistics.median(ordered), 2),
            "over_50ms_pct": round(sum(i > 50 for i in ordered) * 100 / len(ordered), 2),
            "drag_and_settle_p95_ms": round(sorted(with_settle)[math.ceil(.95 * len(with_settle)) - 1], 2),
            "intervals": len(ordered), "post_swipe_pss_mib": post_pss,
            "home_graphics_mib": graphics, "home_driver_gpu_mib": gpu,
            "post_graphics_mib": post_graphics, "post_driver_gpu_mib": post_gpu,
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("serial")
    parser.add_argument("output")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--visible-home-only", action="store_true")
    mode.add_argument("--swipe-cpu-only", action="store_true")
    parser.add_argument("--hz", type=int, choices=(60, 120), default=60)
    parser.add_argument("--pairs", type=int, default=7)
    args = parser.parse_args()
    if args.pairs < 1:
        parser.error("--pairs must be positive")
    device = Device(args.serial, args.hz)
    measure = device.trial
    if args.visible_home_only:
        measure = device.visible_home
    elif args.swipe_cpu_only:
        measure = device.swipe_cpu
    with open(args.output, "x", newline="") as output:
        writer = None
        for pair in range(args.pairs + 1):
            order = list(PACKAGES) if pair % 2 else list(reversed(PACKAGES))
            for label in order:
                row = {"pair": pair, "app": label, **measure(PACKAGES[label])}
                print(row, flush=True)
                if writer is None:
                    writer = csv.DictWriter(output, fieldnames=list(row))
                    writer.writeheader()
                writer.writerow(row)
                output.flush()


if __name__ == "__main__":
    main()
