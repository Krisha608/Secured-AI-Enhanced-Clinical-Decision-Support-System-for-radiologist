#!/usr/bin/env python3
import os
import sys
import json
import hmac
import hashlib
import argparse
import shutil
from typing import Dict, Any

# ----- Configuration ---------------------------------------------------------

SECRET_KEY = os.environ.get("AUDIT_SECRET", "change-me")

# Default: ..\logs\audit.log relative to this file
DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "..", "logs", "audit.log")

# Genesis previous hash value (empty string matches your original)
GENESIS_PREV = ""


# ----- Helpers ---------------------------------------------------------------

def canonical_json(obj: Dict[str, Any]) -> str:
    """Deterministic JSON encoding (no spaces, sorted keys)."""
    return json.dumps(obj, separators=(",", ":"), sort_keys=True)


def compute_hash(prev: str, base_entry: Dict[str, Any]) -> str:
    """
    Compute the entry hash over the base entry + prevHash, using SHA-256.
    base_entry MUST exclude 'prevHash', 'entryHash', 'signature'.
    """
    material = dict(base_entry)
    material["prevHash"] = prev
    return hashlib.sha256(canonical_json(material).encode("utf-8")).hexdigest()


def sign_hash(entry_hash: str) -> str:
    """HMAC the entry hash with SECRET_KEY to get 'signature'."""
    return hmac.new(SECRET_KEY.encode(), entry_hash.encode(), hashlib.sha256).hexdigest()


def read_lines(path: str):
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return [ln.strip() for ln in f if ln.strip()]


def write_lines(path: str, lines):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        for ln in lines:
            f.write(ln + "\n")


# ----- Core functionality ----------------------------------------------------

def rebuild_chain(path: str):
    """
    Recompute the entire chain in-place:
      - Backup original to <path>.fullbak
      - For each line, recompute prevHash, entryHash, signature
    Returns a JSON-serialisable dict with backup path and count.
    """
    lines = read_lines(path)
    new_lines, prev = [], GENESIS_PREV

    for line in lines:
        obj = json.loads(line)

        # Only hash over base fields
        base = {k: v for k, v in obj.items() if k not in ("prevHash", "entryHash", "signature")}

        obj["prevHash"] = prev
        obj["entryHash"] = compute_hash(prev, base)
        obj["signature"] = sign_hash(obj["entryHash"])

        prev = obj["entryHash"]
        new_lines.append(canonical_json(obj))

    backup = path + ".fullbak"
    if os.path.exists(path):
        shutil.copy2(path, backup)
    write_lines(path, new_lines)

    return {"repaired": True, "backup": os.path.abspath(backup), "count": len(new_lines)}


def verify_chain(path: str):
    """
    Verify the hash chain without modifying the file.
    Returns a dict with:
      - valid: bool
      - count: int (when valid)
      - firstInvalidIndex, reason, context (when invalid)
    """
    if not os.path.exists(path):
        return {"valid": True, "count": 0}

    lines, prev = read_lines(path), GENESIS_PREV

    for i, line in enumerate(lines):
        obj = json.loads(line)

        # exclude derived fields when recomputing
        base = {k: v for k, v in obj.items() if k not in ("prevHash", "entryHash", "signature")}

        # 1) prevHash must match the previous entryHash (or GENESIS_PREV for the first)
        actual_prev = obj.get("prevHash")
        if actual_prev != prev:
            return {
                "valid": False,
                "firstInvalidIndex": i,
                "reason": "prev_hash_mismatch",
                "context": {
                    "line": i,
                    "prev_line": i - 1,
                    "expected_prevHash": prev,
                    "actual_prevHash": actual_prev,
                    "timestamp": obj.get("timestamp"),
                    "user": obj.get("user") or obj.get("actor"),
                    "event": obj.get("event") or obj.get("action")
                }
            }

        # 2) entryHash must be correct for the base + prev
        expected_entry_hash = compute_hash(prev, base)
        actual_entry_hash = obj.get("entryHash")
        if expected_entry_hash != actual_entry_hash:
            return {
                "valid": False,
                "firstInvalidIndex": i,
                "reason": "entry_hash_mismatch",
                "context": {
                    "line": i,
                    "prev_line": i - 1,
                    "expected_entryHash": expected_entry_hash,
                    "actual_entryHash": actual_entry_hash,
                    "timestamp": obj.get("timestamp"),
                    "user": obj.get("user") or obj.get("actor"),
                    "event": obj.get("event") or obj.get("action")
                }
            }

        # 3) signature must be a valid HMAC over entryHash
        expected_sig = sign_hash(actual_entry_hash)
        actual_sig = obj.get("signature")
        if expected_sig != actual_sig:
            return {
                "valid": False,
                "firstInvalidIndex": i,
                "reason": "signature_mismatch",
                "context": {
                    "line": i,
                    "prev_line": i - 1,
                    "expected_signature": expected_sig,
                    "actual_signature": actual_sig,
                    "timestamp": obj.get("timestamp"),
                    "user": obj.get("user") or obj.get("actor"),
                    "event": obj.get("event") or obj.get("action")
                }
            }

        # advance the chain
        prev = actual_entry_hash

    return {"valid": True, "count": len(lines)}


# ----- CLI -------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser(description="Tamper-evident audit log verifier/repair tool (JSONL).")
    ap.add_argument("--file", default=DEFAULT_LOG, help="Path to audit log (default: ..\\logs\\audit.log)")
    ap.add_argument("--verify-only", action="store_true",
                    help="Verify and exit non-zero on mismatch. Do NOT repair.")
    ap.add_argument("--repair-full", action="store_true",
                    help="Backup and fully rebuild the chain in-place.")
    ap.add_argument("--quiet", action="store_true",
                    help="Minimal output (OK/FAIL only).")
    args = ap.parse_args()

    path = args.file

    if args.repair_full:
        # Explicit rebuild path (always backs up + rewrites)
        result = rebuild_chain(path)
        print(json.dumps(result, indent=2))
        return

    # Normal verification path
    res = verify_chain(path)

    if args.verify_only:
        # Fail loudly (non-zero) for screenshots / CI checks
        if res.get("valid"):
            print("Verification OK: chain is intact." if not args.quiet else "OK")
            raise SystemExit(0)
        else:
            if not args.quiet:
                print("❌ Tamper detected!")
                print(json.dumps(res, indent=2))
            else:
                print("FAIL")
            raise SystemExit(1)

    # Backward-compatible behavior:
    # If genesis is broken (firstInvalidIndex == 0), auto-repair like your original script.
    if not res.get("valid") and res.get("firstInvalidIndex") == 0:
        print("Bad genesis, rebuilding...")
        print(json.dumps(rebuild_chain(path), indent=2))
    else:
        print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
