// AdminPanel.js
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./adminpanel.css";

// --- Security & Utility ---
// ✅ Sanitizer (you already had it — kept)
const clean = (v) => (v ?? "").toString().replace(/[<>"'`]/g, "").trim();
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// ✅ Hidden-field tamper guard (best-effort)
function lockHiddenInputs() {
  const lock = () => {
    document.querySelectorAll('input[type="hidden"]').forEach((el) => {
      const v = el.value;
      try {
        Object.defineProperty(el, "value", { get: () => v, set: () => v });
      } catch {}
    });
  };
  lock();
  const mo = new MutationObserver(lock);
  mo.observe(document.documentElement, { childList: true, subtree: true });
}

// ✅ Inline strict schemas (no deps)
const _isStr = (v) => typeof v === "string";
const _len = (v) => (_isStr(v) ? v.length : 0);
const _asciiSafe = (v) =>
  /^[\p{L}\p{N}\p{M}\p{Pc}\p{Pd}\s@.\-+!*(),:;'"?\/\\_#&%$^{}\[\]<>`~]*$/u.test(
    v || ""
  );
const _ok = (val) => ({ ok: true, val });
const _bad = (msg) => ({ ok: false, err: msg });

function validateAddRadiologist(payload) {
  const { username, password, firstName, lastName, email } = payload || {};
  if (!_isStr(username) || _len(username) < 3 || _len(username) > 64 || !_asciiSafe(username))
    return _bad("Invalid username");
  if (!_isStr(password) || _len(password) < 8 || _len(password) > 128)
    return _bad("Weak/invalid password");
  if (!_isStr(firstName) || _len(firstName) < 1 || _len(firstName) > 64)
    return _bad("Invalid first name");
  if (!_isStr(lastName) || _len(lastName) < 1 || _len(lastName) > 64)
    return _bad("Invalid last name");
  if (!validEmail(email) || _len(email) > 254) return _bad("Invalid email");
  return _ok({
    username: clean(username),
    password,
    firstName: clean(firstName),
    lastName: clean(lastName),
    email: clean(email),
  });
}
function validateUpdateRadiologist(payload) {
  const { firstName, lastName, email } = payload || {};
  if (!_isStr(firstName) || _len(firstName) < 1 || _len(firstName) > 64)
    return _bad("Invalid first name");
  if (!_isStr(lastName) || _len(lastName) < 1 || _len(lastName) > 64)
    return _bad("Invalid last name");
  if (!validEmail(email) || _len(email) > 254) return _bad("Invalid email");
  return _ok({
    firstName: clean(firstName),
    lastName: clean(lastName),
    email: clean(email),
  });
}

const AdminPanel = () => {
  const [radiologists, setRadiologists] = useState([]);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");

  const [editingUser, setEditingUser] = useState(null);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordFeedback, setPasswordFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  // ✅ Hidden-input hardening on mount
  useEffect(() => {
    lockHiddenInputs();
  }, []);

  // ✅ Dev-only tiny fuzzer (optional): window._fuzzAdmin()
  useEffect(() => {
    if (typeof window !== "undefined") {
      window._fuzzAdmin = () => {
        console.log("Add schema", [
          validateAddRadiologist({
            username: "<script>",
            password: "1234567",
            firstName: "",
            lastName: "",
            email: "not",
          }),
          validateAddRadiologist({
            username: "radiol_user",
            password: "StrongPass123!",
            firstName: "A",
            lastName: "B",
            email: "doc@example.com",
          }),
        ]);
        console.log("Update schema", [
          validateUpdateRadiologist({
            firstName: "",
            lastName: "Ok",
            email: "x@y",
          }),
          validateUpdateRadiologist({
            firstName: "Good",
            lastName: "Name",
            email: "good@example.com",
          }),
        ]);
      };
    }
  }, []);

  // --- Fetch Radiologists ---
  const fetchRadiologists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:6060/api/radiologists", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRadiologists(Array.isArray(data) ? data : []);
    } catch {
      alert("Failed to load radiologists.");
      setRadiologists([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchRadiologists();
  }, [fetchRadiologists]);

  // --- Password Strength Check (already in your file — kept)
  const checkPasswordStrength = (password) => {
    let score = 0;
    const feedback = [];

    if (password.length >= 8) score += 25;
    else feedback.push("At least 8 characters");

    if (/[A-Z]/.test(password)) score += 25;
    else feedback.push("Include uppercase letter");

    if (/[0-9]/.test(password)) score += 25;
    else feedback.push("Include a number");

    if (/[^A-Za-z0-9]/.test(password)) score += 25;
    else feedback.push("Include a special character");

    setPasswordStrength(score);
    setPasswordFeedback(
      feedback.length === 0 ? "Strong password" : feedback.join(", ")
    );
  };

  // --- Add Radiologist (now strictly validated)
  const handleAddRadiologist = async () => {
    const v = validateAddRadiologist({
      username: clean(newUsername),
      password: newPassword,
      firstName: clean(firstName),
      lastName: clean(lastName),
      email: clean(email),
    });
    if (!v.ok) {
      alert(v.err);
      return;
    }
    if (passwordStrength < 100) {
      alert("Password does not meet the security requirements.");
      return;
    }

    const res = await fetch("http://localhost:6060/api/radiologists", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(v.val),
    });

    const result = await res.json();
    if (!res.ok) {
      alert(result.message || "Error adding radiologist");
      return;
    }

    setNewUsername("");
    setNewPassword("");
    setFirstName("");
    setLastName("");
    setEmail("");
    setPasswordStrength(0);
    setPasswordFeedback("");
    fetchRadiologists();
  };

  // --- Delete Radiologist (unchanged)
  const handleDelete = async (username) => {
    if (!window.confirm(`Delete radiologist "${username}"?`)) return;
    await fetch(
      `http://localhost:6060/api/radiologists/${encodeURIComponent(username)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    fetchRadiologists();
  };

  // --- Edit Radiologist (unchanged)
  const handleEditClick = (r) => {
    setEditingUser(r.username);
    setEditFirstName(r.firstName || "");
    setEditLastName(r.lastName || "");
    setEditEmail(r.email || "");
  };

  // --- Update Radiologist (now strictly validated)
  const handleUpdate = async () => {
    const v = validateUpdateRadiologist({
      firstName: clean(editFirstName),
      lastName: clean(editLastName),
      email: clean(editEmail),
    });
    if (!v.ok) {
      alert(v.err);
      return;
    }

    const res = await fetch(
      `http://localhost:6060/api/radiologists/${encodeURIComponent(editingUser)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(v.val),
      }
    );

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Update failed");
      return;
    }

    setEditingUser(null);
    fetchRadiologists();
  };

  // --- Logout (unchanged)
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  // --- Render UI (unchanged)
  return (
    <div className="admin-container">
      <h2>Admin Panel</h2>

      <div
        style={{
          margin: "8px 0",
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        <button
          className="admin-button"
          onClick={() => navigate("/admin/logs")}
        >
          Open Audit Log Viewer
        </button>
        <button
          className="admin-button"
          onClick={fetchRadiologists}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh List"}
        </button>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      {/* --- Add Radiologist Section --- */}
      <div className="admin-section">
        <h4>Add New Radiologist</h4>
        <input
          className="admin-input"
          placeholder="Username"
          value={newUsername}
          onChange={(e) => setNewUsername(e.target.value)}
        />
        <input
          className="admin-input"
          type="password"
          placeholder="Password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            checkPasswordStrength(e.target.value);
          }}
        />

        {/* Password Strength Meter */}
        {newPassword && (
          <div style={{ marginTop: "5px" }}>
            <div
              style={{
                height: "8px",
                background: "#ccc",
                borderRadius: "4px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${passwordStrength}%`,
                  height: "100%",
                  background:
                    passwordStrength < 50
                      ? "red"
                      : passwordStrength < 100
                      ? "orange"
                      : "green",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
            <small
              style={{
                color: passwordStrength === 100 ? "green" : "red",
              }}
            >
              {passwordFeedback}
            </small>
          </div>
        )}

        <input
          className="admin-input"
          placeholder="First Name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <input
          className="admin-input"
          placeholder="Last Name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
        <input
          className="admin-input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="admin-button" onClick={handleAddRadiologist}>
          Add Radiologist
        </button>
      </div>

      {/* --- Radiologist List --- */}
      <div className="admin-section">
        <h4>Registered Radiologists</h4>
        {loading ? (
          <p>Loading…</p>
        ) : radiologists.length === 0 ? (
          <p>No radiologists registered.</p>
        ) : (
          <ul className="radiologist-list">
            {radiologists.map((r) => (
              <li key={r.username}>
                {editingUser === r.username ? (
                  <div>
                    <input
                      className="admin-input"
                      placeholder="First Name"
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                    />
                    <input
                      className="admin-input"
                      placeholder="Last Name"
                      value={editLastName}
                      onChange={(e) => setEditLastName(e.target.value)}
                    />
                    <input
                      className="admin-input"
                      type="email"
                      placeholder="Email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                    />
                    <div className="action-buttons">
                      <button className="admin-button" onClick={handleUpdate}>
                        Save
                      </button>
                      <button
                        className="logout-btn"
                        onClick={() => setEditingUser(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <strong>{r.username}</strong> — {r.email}
                    <div className="action-buttons">
                      <button
                        className="edit-btn"
                        onClick={() => handleEditClick(r)}
                      >
                        Edit
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(r.username)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
