// RadiologistDashboard.jsx
import { useEffect, useState } from "react";
import "./RadiologistDashboard.css";


// ✅ Sanitizer added
const clean = (v) => (v ?? "").toString().replace(/[<>"'`]/g, "").trim();

// ✅ Hidden-field tamper guard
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

// ✅ Inline strict schemas
const _isStr = (v) => typeof v === "string";
const _len = (v) => (_isStr(v) ? v.length : 0);
const _ok = (val) => ({ ok: true, val });
const _bad = (msg) => ({ ok: false, err: msg });
const _looksEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || "");

function validateUpdateEmail(payload) {
  const { email } = payload || {};
  if (!_looksEmail(email) || _len(email) > 254) return _bad("Invalid email");
  return _ok({ email: clean(email) });
}
function validateChangePassword(payload) {
  const { currentPassword, newPassword } = payload || {};
  if (!_isStr(currentPassword) || _len(currentPassword) < 6)
    return _bad("Invalid current password");
  if (!_isStr(newPassword) || _len(newPassword) < 8)
    return _bad("New password too short");
  return _ok({ currentPassword, newPassword });
}

const RadiologistDashboard = () => {
  const [profile, setProfile] = useState({});
  const [email, setEmail] = useState("");
  const [emailMsg, setEmailMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");

  useEffect(() => {
    lockHiddenInputs(); // ✅ basic hardening on mount
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch("http://localhost:6060/api/profile", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setProfile(data);
        setEmail(data.email);
      })
      .catch((err) => {
        console.error("Failed to load profile:", err);
      });
  }, []);

  // ✅ Dev-only mini fuzzer (optional): window._fuzzRDash()
  useEffect(() => {
    if (typeof window !== "undefined") {
      window._fuzzRDash = () => {
        console.log("validateUpdateEmail", [
          validateUpdateEmail({ email: "bad" }),
          validateUpdateEmail({ email: "doc@example.com" }),
        ]);
        console.log("validateChangePassword", [
          validateChangePassword({ currentPassword: "", newPassword: "short" }),
          validateChangePassword({
            currentPassword: "correct-ish",
            newPassword: "Strong123!",
          }),
        ]);
      };
    }
  }, []);

  const handleEmailUpdate = async () => {
    const token = localStorage.getItem("token");
    const v = validateUpdateEmail({ email: clean(email) });
    if (!v.ok) {
      setEmailMsg(v.err);
      return;
    }

    const res = await fetch("http://localhost:6060/api/update-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(v.val),
    });

    const data = await res.json();
    setEmailMsg(data.message);
  };

  const handlePasswordChange = async () => {
    const token = localStorage.getItem("token");
    const v = validateChangePassword({ currentPassword, newPassword });
    if (!v.ok) {
      setPasswordMsg(v.err);
      return;
    }

    const res = await fetch("http://localhost:6060/api/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(v.val),
    });

    const data = await res.json();
    setPasswordMsg(data.message);
  };

  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const openOrthanc = () => {
    window.open("http://localhost:3899/dashboard", "_blank");
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-title">Radiologist Dashboard</h2>

      <div className="dashboard-section">
        <h4>Profile</h4>
        <p>
          <strong>Username:</strong> {profile.username}
        </p>
        <p>
          <strong>Full Name:</strong> {profile.firstName} {profile.lastName}
        </p>
        <p>
          <strong>Email:</strong> {profile.email}
        </p>
      </div>

      <div className="dashboard-section">
        <h4>Update Email</h4>
        <input
          type="email"
          className="dashboard-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button onClick={handleEmailUpdate} className="dashboard-button">
          Save Email
        </button>
        {emailMsg && <p className="green-text">{emailMsg}</p>}
      </div>

      <div className="dashboard-section">
        <h4>Change Password</h4>
        <input
          type="password"
          placeholder="Current Password"
          className="dashboard-input"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <input
          type="password"
          placeholder="New Password"
          className="dashboard-input"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <button onClick={handlePasswordChange} className="dashboard-button">
          Save Password
        </button>
        {passwordMsg && <p className="green-text">{passwordMsg}</p>}
      </div>

      <div className="dashboard-section">
        <h4>Actions</h4>
        <div className="dashboard-actions">
          <button
            onClick={() => (window.location.href = "/setup-2fa")}
            className="dashboard-button action red"
          >
            Set up 2FA
          </button>
          <button onClick={openOrthanc} className="dashboard-button action green">
            Launch Orthanc Viewer
          </button>
          <button onClick={logout} className="dashboard-button action red">
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default RadiologistDashboard;
