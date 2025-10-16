import os, json
from datetime import datetime
from flask import Flask, request, jsonify
from authbackend.verify import verify_chain

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG_FILE = os.path.normpath(os.path.join(BASE_DIR, "logs", "audit.log"))

ADMIN_TOKEN   = os.environ.get("ADMIN_API_TOKEN", "dev-admin-token")

app = Flask(__name__)

def _auth(allowed_roles=None):
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    token = auth.split(" ", 1)[1]

    if token == ADMIN_TOKEN:
        role = "admin"
    else:
        return None

    if allowed_roles and role not in allowed_roles:
        return None
    return role

def _parse_dt(s):
    if not s: return None
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00"))
    except Exception:
        return None

@app.get("/api/logs")
def get_logs():
    role = _auth(allowed_roles=["admin"])
    if not role:
        return jsonify({"message": "Unauthorized"}), 401

    q_event = request.args.get("event") or None
    q_username = request.args.get("username") or None
    q_since = _parse_dt(request.args.get("since"))
    q_until = _parse_dt(request.args.get("until"))
    offset = int(request.args.get("offset", 0))
    limit = min(int(request.args.get("limit", 200)), 1000)

    if not os.path.exists(LOG_FILE):
        return jsonify({"entries": []})

    entries = []
    with open(LOG_FILE, "r", encoding="utf-8") as f:
        for line in f:
            try:
                obj = json.loads(line.strip())
            except Exception:
                continue
            if not obj: continue
            if q_event and obj.get("event") != q_event: continue
            if q_username and obj.get("username") != q_username: continue

            ts = obj.get("timestamp", "")
            try:
                t = datetime.fromisoformat(ts.replace("Z", "+00:00"))
            except Exception:
                continue
            if q_since and t < q_since: continue
            if q_until and t > q_until: continue

            entries.append(obj)

    return jsonify({"entries": entries[offset:offset+limit]})

@app.get("/api/logs/verify")
def verify_api():
    role = _auth(allowed_roles=["admin"])
    if not role:
        return jsonify({"message": "Unauthorized"}), 401
    return jsonify(verify_chain(LOG_FILE))

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=7070, debug=False)
