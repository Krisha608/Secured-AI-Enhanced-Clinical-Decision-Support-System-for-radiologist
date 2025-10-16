// Login.js
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./login.css";

//   Sanitizer (you already had this — kept same behavior)
const clean = (v) => (v ?? "").toString().replace(/[<>"'`]/g, "").trim();

//   Tiny schema helpers (inline; no deps)
const _isStr = (v) => typeof v === "string";
const _len = (v) => (_isStr(v) ? v.length : 0);
const _asciiSafe = (v) =>
  /^[\p{L}\p{N}\p{M}\p{Pc}\p{Pd}\s@.\-+!*(),:;'"?\/\\_#&%$^{}\[\]<>`~]*$/u.test(
    v || ""
  );
const _noCtrl = (v) => !/[\u0000-\u001F\u007F]/.test(v || "");
const _ok = (val) => ({ ok: true, val });
const _bad = (msg) => ({ ok: false, err: msg });

//   Strict schemas: step1 + step2
function validateLoginStep1(payload) {
  const { username, password } = payload || {};
  if (!_isStr(username) || _len(username) < 3 || _len(username) > 64)
    return _bad("Invalid username length");
  if (!_asciiSafe(username) || !_noCtrl(username))
    return _bad("Username has disallowed characters");
  if (!_isStr(password) || _len(password) < 6 || _len(password) > 128)
    return _bad("Invalid password length");
  return _ok({ username: clean(username), password });
}
function validateLoginStep2(payload) {
  const { username, password, token } = payload || {};
  const s1 = validateLoginStep1({ username, password });
  if (!s1.ok) return s1;
  if (!_isStr(token) || !/^[0-9]{4,10}$/.test(token.toString().trim()))
    return _bad("Invalid 2FA code format");
  return _ok({ ...s1.val, token: token.toString().trim() });
}

//   Hidden-field tamper guard (best-effort, no UI change)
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

const Login = ({ setAuth, setRole }) => {
  // State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [step, setStep] = useState(1);
  const [tempPayload, setTempPayload] = useState({});
  const [error, setError] = useState("");
  const [selectedRole, setSelectedRole] = useState("radiologist");

  //   From friend's version: toast notifications and password strength
  const [showToast, setShowToast] = useState(false);
  const [toastType, setToastType] = useState("error");
  const [passwordStrength, setPasswordStrength] = useState("");

  const navigate = useNavigate();

  //   Toast auto-hide (already existed in your updated file — kept)
  useEffect(() => {
    if (error) {
      setShowToast(true);
      const timer = setTimeout(() => {
        setShowToast(false);
        setError("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  //   One-time hardening for hidden inputs
  useEffect(() => {
    lockHiddenInputs();
  }, []);

  //   Password strength checker (already present — kept)
  const checkPasswordStrength = (pwd) => {
    if (!pwd) return "";
    const strongPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    const mediumPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
    if (strongPattern.test(pwd)) return "strong";
    if (mediumPattern.test(pwd)) return "medium";
    return "weak";
  };

  const handlePasswordChange = (e) => {
    const pwd = e.target.value;
    setPassword(pwd);
    setPasswordStrength(checkPasswordStrength(pwd));
  };

  //   Dev-only mini fuzzer (optional): call window._fuzzLogin() in console
  useEffect(() => {
    if (typeof window !== "undefined") {
      window._fuzzLogin = () => {
        console.log("Fuzzing login schemas…");
        console.log("Step1", [
          validateLoginStep1({ username: "", password: "" }),
          validateLoginStep1({ username: "<script>", password: "123456" }),
          validateLoginStep1({ username: "valid_user", password: "Passw0rd!" }),
        ]);
        console.log("Step2", [
          validateLoginStep2({
            username: "valid_user",
            password: "Passw0rd!",
            token: "12",
          }),
          validateLoginStep2({
            username: "valid_user",
            password: "Passw0rd!",
            token: "123456",
          }),
        ]);
      };
    }
  }, []);

  //   Your login flow, now gated by schemas
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (step === 1) {
      try {
        const v1 = validateLoginStep1({ username: clean(username), password });
        if (!v1.ok) {
          setToastType("error");
          throw new Error(v1.err);
        }

        const res = await fetch("http://localhost:6060/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(v1.val),
        });

        const data = await res.json();

        if (data.message === "2FA code required") {
          setStep(2);
          setTempPayload({ username: v1.val.username, password });
          return;
        }

        if (!res.ok) throw new Error(data.message);

        const decoded = JSON.parse(atob(data.token.split(".")[1]));

        if (decoded.role !== selectedRole) {
          setToastType("error");
          throw new Error(
            `Incorrect role — you logged in as "${decoded.role}" but selected "${selectedRole}".`
          );
        }

        localStorage.setItem("token", data.token);
        setAuth(true);
        setRole(decoded.role);
        navigate(decoded.role === "admin" ? "/admin" : "/overview");
      } catch (err) {
        setToastType("error");
        setError(err.message || "Login failed. Please try again.");
      }
    } else {
      //   Step 2: 2FA verification
      try {
        const v2 = validateLoginStep2({ ...tempPayload, token });
        if (!v2.ok) {
          setToastType("error");
          throw new Error(v2.err);
        }

        const res = await fetch("http://localhost:6060/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(v2.val),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message);

        const decoded = JSON.parse(atob(data.token.split(".")[1]));
        localStorage.setItem("token", data.token);
        setAuth(true);
        setRole(decoded.role);
        navigate(decoded.role === "admin" ? "/admin" : "/overview");
      } catch (err) {
        setToastType("error");
        setError(err.message || "2FA verification failed.");
      }
    }
  };

  return (
    <div className="login-card">
      {/*   Toast notification UI (already present — kept) */}
      {showToast && <div className={`toast ${toastType}`}>{error}</div>}

      <h2>Login</h2>

      <form onSubmit={handleLogin}>

        {/*   Role selection */}
        <select
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          className="role-select"
        >
          <option value="radiologist">Radiologist</option>
          <option value="admin">Admin</option>
        </select>
        <br />

        {/*   Step 1: Username and password */}
        {step === 1 && (
          <>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={handlePasswordChange}
              required
            />

            {/*   Password strength feedback (already present — kept) */}
            {password && (
              <div className={`password-strength ${passwordStrength}`}>
                {passwordStrength === "strong" && "Strong password"}
                {passwordStrength === "medium" &&
                  "Medium strength — add symbols for better security"}
                {passwordStrength === "weak" &&
                  "Weak password — use upper/lowercase, numbers & symbols"}
              </div>
            )}

              {/* error slot — always present (fixed height) */}
            <div className="error">{error || ""}</div>

            {/*   Forgot password (already present — kept) */}
            <div style={{ textAlign: "right", marginTop: "6px" }}>
              <Link to="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>
          </>
        )}

        {/*  Step 2: 2FA token input */}
        {step === 2 && (
          <input
            type="text"
            placeholder="Enter 2FA Code"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
        )}

        {/*   Submit button */}
        <button type="submit">{step === 1 ? "Next" : "Verify Code"}</button>
      </form>


      
    </div>
  );
};

export default Login;
