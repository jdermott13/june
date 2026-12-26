"""One command before every review or hand-off:
    python3 tools/check_all.py
Runs every asset's linter, the linter's own catch tests, and the golden
locks. Exit code 0 only when everything passes."""
import os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STEPS = [
    ("heroine lint (views + every animation frame)", "art/heroine/src", "lint_heroine.py"),
    ("garment tests",       "art/heroine/src", "test_garments.py"),
    ("linter catch tests",  "art/heroine/src", "test_lint_catches.py"),
    ("heroine locks",       "art/heroine/src", "check_locked.py"),
    ("game build",          "tools", "build_game.py"),
    ("game test bot (desktop, phone, gamepad, web app)", "game/tests", "test_game.py"),
]

ok = True
for name, cwd, script in STEPS:
    r = subprocess.run([sys.executable, script], cwd=os.path.join(ROOT, cwd), capture_output=True, text=True)
    status = "PASS" if r.returncode == 0 else "FAIL"
    print(f"[{status}] {name}")
    if r.returncode:
        print("   " + (r.stdout + r.stderr).strip().replace("\n", "\n   "))
    ok &= r.returncode == 0
print("\nALL CHECKS PASS" if ok else "\nCHECKS FAILED")
sys.exit(0 if ok else 1)
