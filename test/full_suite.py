#!/usr/bin/env python3
"""
CertArt Full Software Testing Runner
------------------------------------
Executes:
  1. TypeScript Check (tsc --noEmit)
  2. ESLint
  3. Unit & Integration Tests (Vitest)
  4. Production Build (Next.js)
  5. HTTP Smoke, Security Headers, SEO/AIO & Negative 404 Checks
  6. End-to-End Functional & Responsive UI Tests (Playwright: Desktop + Mobile)

Usage:
  python test/full_suite.py
"""

from __future__ import annotations

import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = 3195
BASE_URL = f"http://127.0.0.1:{PORT}"
IS_WIN = os.name == "nt"
LOCAL_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def run_step(label: str, cmd: str) -> tuple[bool, float]:
    print(f"\n=== [{label}] ===")
    t0 = time.perf_counter()
    env = os.environ.copy()
    env["NO_PROXY"] = "127.0.0.1,localhost"
    env["no_proxy"] = "127.0.0.1,localhost"
    proc = subprocess.run(cmd, cwd=ROOT, shell=True, env=env)
    dt = time.perf_counter() - t0
    ok = proc.returncode == 0
    status = "PASS" if ok else f"FAIL (exit {proc.returncode})"
    print(f"-> {label}: {status} ({dt:.2f}s)")
    return ok, dt


def wait_for_server(timeout_s: float = 25.0) -> bool:
    deadline = time.perf_counter() + timeout_s
    while time.perf_counter() < deadline:
        try:
            with LOCAL_OPENER.open(f"{BASE_URL}/", timeout=2) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.4)
    return False


def fetch(path: str) -> tuple[int, dict[str, str], str]:
    req = urllib.request.Request(f"{BASE_URL}{path}", method="GET")
    try:
        with LOCAL_OPENER.open(req, timeout=10) as resp:
            headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, headers, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as err:
        headers = {k.lower(): v for k, v in err.headers.items()}
        return err.code, headers, err.read().decode("utf-8", errors="replace")


def run_http_smoke_and_seo_checks() -> tuple[bool, float]:
    print("\n=== [5. HTTP Smoke, Security Headers, SEO/AIO & 404 Checks] ===")
    t0 = time.perf_counter()
    server = subprocess.Popen(
        f"npx next start -H 127.0.0.1 -p {PORT}",
        cwd=ROOT,
        shell=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    failures: list[str] = []

    try:
        if not wait_for_server():
            print("-> Server failed to start on port", PORT)
            return False, time.perf_counter() - t0

        for route in ("/", "/studio", "/about", "/contact", "/faq", "/privacy", "/terms"):
            status, headers, body = fetch(route)
            if status != 200:
                failures.append(f"{route} returned HTTP {status}")
            if headers.get("x-content-type-options") != "nosniff":
                failures.append(f"{route} missing X-Content-Type-Options: nosniff")
            if headers.get("x-frame-options") != "DENY":
                failures.append(f"{route} missing X-Frame-Options: DENY")
            if "application/ld+json" not in body:
                failures.append(f"{route} missing JSON-LD structured data")

        status_404, _, body_404 = fetch("/non-existent-route-check")
        if status_404 != 404:
            failures.append(f"404 route returned HTTP {status_404}")
        if "noindex" not in body_404:
            failures.append("404 page missing robots noindex meta")

        status_sm, _, sm_xml = fetch("/sitemap.xml")
        if status_sm != 200:
            failures.append(f"/sitemap.xml returned HTTP {status_sm}")
        else:
            root = ET.fromstring(sm_xml)
            locs = [el.text for el in root.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
            if len(locs) != 9:
                failures.append(f"/sitemap.xml expected 9 URLs, got {len(locs)}")

        for endpoint in ("/robots.txt", "/llms.txt", "/llms-full.txt"):
            st, _, txt = fetch(endpoint)
            if st != 200 or len(txt.strip()) < 20:
                failures.append(f"{endpoint} invalid response (HTTP {st})")

        st_rb, _, txt_rb = fetch("/robots.txt")
        if st_rb == 200 and ("/.env" not in txt_rb or "/.git/" not in txt_rb or "/docs/" not in txt_rb):
            failures.append("/robots.txt missing sensitive path disallows")

        for internal_asset in ("/9a4c8e12b5d74018b3f0e219c6a4d812.txt", "/site.webmanifest"):
            st_in, hdrs_in, _ = fetch(internal_asset)
            if st_in != 200 or "noindex" not in hdrs_in.get("x-robots-tag", "").lower():
                failures.append(f"{internal_asset} missing X-Robots-Tag noindex (HTTP {st_in})")

    finally:
        if IS_WIN:
            subprocess.run(
                f"taskkill /PID {server.pid} /T /F",
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                shell=True,
            )
        else:
            server.terminate()
            server.wait(timeout=5)

    dt = time.perf_counter() - t0
    if failures:
        for f in failures:
            print("  FAIL:", f)
        print(f"-> HTTP Smoke & SEO: FAIL ({dt:.2f}s)")
        return False, dt

    print("  All routes, headers, XML sitemap (9 URLs), 404, robots.txt, X-Robots-Tag & llms.txt verified.")
    print(f"-> HTTP Smoke & SEO: PASS ({dt:.2f}s)")
    return True, dt


def main() -> int:
    results: list[tuple[str, bool, float]] = []

    for label, cmd in [
        ("1. TypeScript Check", "npx next typegen && npx tsc --noEmit" if not IS_WIN else "npx next typegen & npx tsc --noEmit"),
        ("2. ESLint", "npm run lint"),
        ("3. Unit & Integration Tests (Vitest)", "npm test"),
        ("4. Production Build (Next.js)", "npm run build"),
    ]:
        ok, dt = run_step(label, cmd)
        results.append((label, ok, dt))
        if not ok:
            break

    if all(ok for _, ok, _ in results):
        ok_http, dt_http = run_http_smoke_and_seo_checks()
        results.append(("5. HTTP Smoke, Headers, SEO & 404", ok_http, dt_http))

    if all(ok for _, ok, _ in results):
        ok_e2e, dt_e2e = run_step("6. E2E Functional & Responsive UI (Playwright)", "npm run test:e2e")
        results.append(("6. E2E Functional & Responsive UI (Playwright)", ok_e2e, dt_e2e))

    print("\n================ TEST SUMMARY ================")
    total_s = 0.0
    all_passed = True
    for label, ok, dt in results:
        total_s += dt
        if not ok:
            all_passed = False
        print(f"  [{'PASS' if ok else 'FAIL'}] {label} ({dt:.2f}s)")
    print("==============================================")
    print(f"Result: {'ALL SUITES PASSED' if all_passed else 'FAILURES DETECTED'} in {total_s:.2f}s")
    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
