import os
import json
import hashlib
import hmac
from datetime import datetime
from typing import Dict, Any

LOG_FILE = os.path.join(os.path.dirname(__file__), 'logs', 'audit.log')
os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
SECRET_KEY = os.environ.get("AUDIT_SECRET", "change-me").encode()

def sha256_hex(s: bytes) -> str:
    return hashlib.sha256(s).hexdigest()

def stable_json(obj: Dict[str, Any]) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()

def recompute_hash(payload: Dict[str, Any]) -> str:
    return sha256_hex(stable_json(payload))

def sign_hash(entry_hash: str) -> str:
    return hmac.new(SECRET_KEY, entry_hash.encode(), hashlib.sha256).hexdigest()

def get_last_entry() -> Dict[str, Any] | None:
    if not os.path.exists(LOG_FILE):
        return None
    with open(LOG_FILE, "r", encoding="utf-8") as f:
        lines = f.read().strip().splitlines()
        if not lines:
            return None
        return json.loads(lines[-1])

def log_event(event: str, user: str, details: Dict[str, Any]):
    last_entry = get_last_entry()
    prev_hash = last_entry["entry_hash"] if last_entry else ""

    payload = {
        "timestamp": datetime.now().isoformat(),
        "event": event,
        "username": user,
        "details": details,
        "prevHash": prev_hash,
    }

    entry_hash = recompute_hash(payload)
    signature = sign_hash(entry_hash)

    payload["entryHash"] = entry_hash
    payload["signature"] = signature

    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(json.dumps(payload, separators=(",", ":")) + "\n")
