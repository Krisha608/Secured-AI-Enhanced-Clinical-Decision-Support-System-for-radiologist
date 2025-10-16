import { useEffect, useMemo, useState } from "react"; // add useMemo if missing
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const navigate = useNavigate();

  // 🔹 Fetch metrics from FastAPI every 10 seconds
  useEffect(() => {
    const load = async () => {
      try {
        const [m, r] = await Promise.all([
          axios.get("http://localhost:8000/overview-metrics"),
          axios.get("http://localhost:8000/recent-activity?limit=8"),
        ]);
        setStats(m.data);
        setRecent(Array.isArray(r.data?.items) ? r.data.items : []);
      } catch (e) {
        console.error("Overview fetch failed:", e);
      }
    };
    load();
  }, []);

  const refreshAll = async () => {
    try {
      setLoadingRecent(true);
      const [m, r] = await Promise.all([
        axios.get("http://localhost:8000/overview-metrics"),
        axios.get("http://localhost:8000/recent-activity?limit=8"),
      ]);
      setStats(m.data);
      setRecent(Array.isArray(r.data?.items) ? r.data.items : []);
    } finally {
      setLoadingRecent(false);
    }
  };

  if (loadingRecent) return <div className="loading">Loading overview…</div>;
  if (!stats) return <div className="error">Unable to load metrics.</div>;

  const {
    totalReports,
    reportsThisWeek,
    successCount,
    errorCount,
    pendingCount,
    successRate,
    uniqueDiseases,
    topFiveDiseases
  } = stats;

  return (
    <div className="overview">
      {/* Banner */}
      <div className="ov-banner">
        <div className="ov-banner-text">
          <h1>Welcome back!</h1>
          <p>System Overview • Radiology AI Reports</p>
        </div>
        <div className="ov-banner-actions">
          <button className="primary" onClick={refreshAll} disabled={loadingRecent}>
            {loadingRecent ? "Refreshing..." : "Refresh Data"}
          </button>
          <button onClick={() => navigate("/dashboard")}>Go to Dashboard</button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="kpi-grid">
        <KpiCard label="Total Reports" value={totalReports} icon="📄" />
        <KpiCard label="Reports This Week" value={reportsThisWeek} icon="📈" />
        <KpiCard label="Success Rate" value={`${successRate}%`} icon="✅" />
        <KpiCard label="Diseases Identified (unique)" value={uniqueDiseases} icon="🧬" />
      </div>


      {/* Status + Top findings */}
      <div className="panel-grid">
        <div className="panel">
          <div className="panel-head"><h3>Status Snapshot</h3></div>
          <div className="status-row">
            <StatusPill color="var(--success)" label="Successful" value={successCount} />
            <StatusPill color="var(--warning)" label="Pending" value={pendingCount} />
            <StatusPill color="var(--danger)" label="Errors" value={errorCount} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-head"><h3>Top Findings</h3></div>
          {topFiveDiseases?.length ? (
            <ul className="findings-list">
              {topFiveDiseases.map(([name, count]) => (
                <li key={name}>
                  <span className="tag">{name}</span>
                  <span className="count">{count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty">No findings to display yet.</div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="panel">
        <div className="panel-head">
          <h3>Recent Activity</h3>
          <button onClick={() => navigate("/dashboard")}>View All</button>
        </div>

        {loadingRecent ? (
          <div className="empty">Loading…</div>
        ) : recent.length === 0 ? (
          <div className="empty">No recent reports yet.</div>
        ) : (
          <ul className="activity-list">
            {recent.map((it) => {
              const when = new Date(it.completed_at || it.requested_at || Date.now());
              return (
                <li key={it.id} className="activity-item">
                  <div className={`status-badge ${it.status}`}>{it.status}</div>
                  <div className="activity-meta">
                    <div className="line">
                      <strong>{it.patient_id || "Unknown"}</strong>
                      <span> • {when.toLocaleString()}</span>
                      {typeof it.turnaround_min === "number" && (
                        <span> • {it.turnaround_min} min</span>
                      )}
                    </div>
                    <div className="tags">
                      {(it.diagnosis || []).slice(0, 4).map((dx) => (
                        <span className="tag" key={dx}>{dx}</span>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        </div>
    </div>
  );
}

/* Reusable UI components */
function KpiCard({ label, value, icon }) {
  return (
    <div className="kpi-card">
      <div className="kpi-icon" aria-hidden>{icon}</div>
      <div className="kpi-meta">
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
      </div>
    </div>
  );
}

function StatusPill({ color, label, value }) {
  return (
    <div className="status-pill" style={{ borderColor: color }}>
      <span className="dot" style={{ background: color }} />
      <span className="label">{label}</span>
      <span className="value">{value}</span>
    </div>
  );
}
