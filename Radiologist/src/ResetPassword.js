import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

const API = process.env.REACT_APP_API_BASE_URL || "http://localhost:6060";

async function postJSON(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

function ResetPassword() {
  const params = new URLSearchParams(useLocation().search);
  const token = params.get("token") || "";

  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState("");
  const [passwordStrength, setPasswordStrength] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (msg) {
      const timer = setTimeout(() => setMsg(""), 7000);
      return () => clearTimeout(timer);
    }
  }, [msg]);

  const checkPasswordStrength = (pwd) => {
    if (!pwd) return "";
    const strongPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{10,}$/;
    const mediumPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (strongPattern.test(pwd)) return "strong";
    if (mediumPattern.test(pwd)) return "medium";
    return "weak";
  };

  const handlePwChange = (e) => {
    const val = e.target.value;
    setPw(val);
    setPasswordStrength(checkPasswordStrength(val));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (pw !== pw2) return setMsg("Passwords do not match.");
    if (passwordStrength === "weak")
      return setMsg(
        "Password is too weak. Use at least 10 characters including uppercase, lowercase, number, and symbol."
      );

    const res = await postJSON("/auth/reset-password", { token, newPassword: pw });
    setMsg(res.message || "Password reset successfully.");
  };

  const getStrengthColor = () => {
    switch (passwordStrength) {
      case "strong":
        return "#2e7d32";
      case "medium":
        return "#ed6c02";
      case "weak":
        return "#d32f2f";
      default:
        return "#ccc";
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Arial, sans-serif",
        padding: 20,
      }}
    >
      <div
        style={{
          background: "rgba(255,255,255,0.95)",
          padding: "40px 30px",
          borderRadius: 12,
          boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
          width: 360,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <h2 style={{ textAlign: "center", margin: 0, color: "#333" }}>Reset Password</h2>

        <div style={{ position: "relative" }}>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="New password"
            value={pw}
            onChange={handlePwChange}
            required
            style={{
              width: "100%",
              padding: "12px",
              fontSize: 14,
              borderRadius: 6,
              border: "1px solid #ccc",
              outline: "none",
              transition: "border 0.3s",
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: "absolute",
              right: 12,
              top: "50%",
              transform: "translateY(-50%)",
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#555",
              fontWeight: "bold",
            }}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        {/* Password strength bar */}
        <div style={{ height: 6, background: "#eee", borderRadius: 3, overflow: "hidden" }}>
          <div
            style={{
              width:
                passwordStrength === "strong"
                  ? "100%"
                  : passwordStrength === "medium"
                  ? "60%"
                  : passwordStrength === "weak"
                  ? "30%"
                  : "0%",
              height: "100%",
              background: getStrengthColor(),
              transition: "width 0.3s",
            }}
          />
        </div>

        <input
          type={showPassword ? "text" : "password"}
          placeholder="Confirm password"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          required
          style={{
            width: "100%", // ensures same size as new password
            padding: "12px",
            fontSize: 14,
            borderRadius: 6,
            border: "1px solid #ccc",
            outline: "none",
          }}
        />

        <button
          type="submit"
          onClick={onSubmit}
          disabled={passwordStrength === "weak"}
          style={{
            padding: 12,
            backgroundColor: passwordStrength === "weak" ? "#ccc" : "#1976d2",
            color: "#fff",
            fontSize: 15,
            borderRadius: 6,
            border: "none",
            cursor: passwordStrength === "weak" ? "not-allowed" : "pointer",
            fontWeight: "bold",
          }}
        >
          Reset
        </button>

        {msg && (
          <div
            style={{
              backgroundColor: "#fdecea",
              color: "#b71c1c",
              padding: 10,
              fontSize: 13,
              borderRadius: 6,
              textAlign: "center",
            }}
          >
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}

export default ResetPassword;