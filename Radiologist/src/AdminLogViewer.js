// AdminLogViewer.js
import { useEffect, useState, useCallback } from "react";

const qs = (params) =>
  Object.entries(params)
    .filter(([_, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

export default function AdminLogViewer() {
  const token = localStorage.getItem("token");
  const [filters, setFilters] = useState({ event: "", username: "", since: "", until: "" });
  const [rows, setRows] = useState([]);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(200);
  const [verif, setVerif] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [role, setRole] = useState(null); // NEW: show current role

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const query = qs({ ...filters, offset, limit });

    const res = await fetch(`http://localhost:6060/api/logs?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store", // NEW: prevent caching
    });
    const data = await res.json();

    if (!res.ok) {
      setRows([]);
      console.warn("Logs error:", res.status, data);
      alert(`Logs request failed: ${res.status} ${data.message || data.error || ""}`);
    } else {
      // NEW: sort newest-first just in case
      const entries = Array.isArray(data.entries) ? data.entries : [];
      entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setRows(entries);
    }
    setLoading(false);
  }, [filters, offset, limit, token]);

  const verify = useCallback(async () => {
    const res = await fetch(`http://localhost:6060/api/logs/verify`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store", // NEW: prevent caching
    });
    const data = await res.json();
    setVerif(data);
  }, [token]);

  // NEW: fetch profile to confirm role (avoid browsing with non-admin token)
  useEffect(() => {
    async function getRole() {
      if (!token) return;
      try {
        const r = await fetch("http://localhost:6060/api/profile", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const d = await r.json();
        if (r.ok && d?.role) setRole(d.role);
      } catch {}
    }
    getRole();
  }, [token]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const onChange = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const reset = () => { setFilters({ event: "", username: "", since: "", until: "" }); setOffset(0); };

  // Columns: 3 base + (optional) 3 advanced
  const totalCols = showAdvanced ? 6 : 3;

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      <h2>Audit Log Viewer</h2>

      {/* NEW: role banner */}
      {role && (
        <div style={{ marginBottom: 8, fontSize: 13, opacity: 0.8 }}>
          You are signed in as: <b>{role}</b>{role !== "admin" ? " (logs require admin)" : ""}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, margin: "12px 0" }}>
        <input placeholder="Event (e.g., login_success)" value={filters.event} onChange={onChange("event")} />
        <input placeholder="Username" value={filters.username} onChange={onChange("username")} />
        <input type="datetime-local" placeholder="Since" value={filters.since} onChange={onChange("since")} />
        <input type="datetime-local" placeholder="Until" value={filters.until} onChange={onChange("until")} />
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => { setOffset(0); fetchLogs(); }}>Search</button>
          <button onClick={reset}>Reset</button>
        </div>
      </div>

      <div style={{ margin: "8px 0", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button onClick={verify}>Verify Chain</button>
        {verif && (
          <span>
            {verif.valid ? "Chain valid" : "Chain invalid"}
            {verif.count !== undefined ? ` — entries: ${verif.count}` : ""}
            {!verif.valid && verif.firstInvalidIndex !== undefined ? ` — first bad index: ${verif.firstInvalidIndex} (${verif.reason})` : ""}
          </span>
        )}

        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, marginLeft: 8 }}>
          <input type="checkbox" checked={showAdvanced} onChange={(e) => setShowAdvanced(e.target.checked)} />
          <span>Show advanced</span>
        </label>
      </div>

      <div style={{ overflow: "auto", border: "1px solid #ddd", borderRadius: 8, maxHeight: 540 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ position: "sticky", top: 0, zIndex: 1 }}>
            <tr>
              <th style={th}>Timestamp</th>
              <th style={th}>Event</th>
              <th style={th}>User</th>
              {showAdvanced && <th style={th}>Previous Entry Hash</th>}
              {showAdvanced && <th style={th}>Current Entry Hash</th>}
              {showAdvanced && <th style={th}>Digital Signature</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={totalCols} style={{ padding: 12 }}>Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={totalCols} style={{ padding: 12 }}>No results</td></tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i}>
                  <td style={td}>{formatLocal(r.timestamp)}</td>
                  <td style={td}><code>{r.event}</code></td>
                  <td style={td}>{r.username}</td>
                  {showAdvanced && (
                    <>
                      <td style={tdMono} title={r.prevHash || ""}>{ellipsis(r.prevHash)}</td>
                      <td style={tdMono} title={r.entryHash || ""}>{ellipsis(r.entryHash)}</td>
                      <td style={tdMono} title={r.signature || ""}>{ellipsis(r.signature)}</td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
        <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>Prev</button>
        <button onClick={() => setOffset(offset + limit)}>Next</button>
      </div>
    </div>
  );
}

const th = { textAlign: "left", padding: "10px 8px", borderBottom: "1px solid #eee", whiteSpace: "nowrap" };
const td = { padding: "10px 8px", borderBottom: "1px solid #f2f2f2", verticalAlign: "top" };
const tdMono = {
  ...td,
  fontFamily:
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  fontSize: 12,
  whiteSpace: "nowrap",
};

function ellipsis(s, n = 12) {
  if (!s) return "";
  return s.length <= n * 2 ? s : `${s.slice(0, n)}…${s.slice(-n)}`;
}

function formatLocal(ts) {
  if (!ts) return "-";
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return String(ts);
  }
}
