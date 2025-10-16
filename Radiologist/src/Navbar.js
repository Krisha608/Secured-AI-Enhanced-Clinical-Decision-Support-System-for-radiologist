// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { User } from "lucide-react"; // ✅ neat icon library

// const THEME_KEY = "app-theme"; // 'light' | 'dark'

// const Navbar = ({ setAuth }) => {
//   const navigate = useNavigate();
//   const [mode, setMode] = useState("light");

//   // === Theme initialization ===
//   useEffect(() => {
//     const saved = localStorage.getItem(THEME_KEY);
//     if (saved === "light" || saved === "dark") {
//       setMode(saved);
//       document.documentElement.setAttribute("data-theme", saved);
//       return;
//     }
//     const prefersDark =
//       window.matchMedia &&
//       window.matchMedia("(prefers-color-scheme: dark)").matches;
//     const initial = prefersDark ? "dark" : "light";
//     setMode(initial);
//     document.documentElement.setAttribute("data-theme", initial);
//     localStorage.setItem(THEME_KEY, initial);
//   }, []);

//   const toggleTheme = () => {
//     const next = mode === "dark" ? "light" : "dark";
//     setMode(next);
//     document.documentElement.setAttribute("data-theme", next);
//     localStorage.setItem(THEME_KEY, next);
//   };

//   const handleLogout = () => {
//     setAuth(false);
//     navigate("/");
//   };

//   const goToOverview = () => navigate("/overview");
//   const goToDashboard = () => navigate("/dashboard");
//   const goToProfile = () => navigate("/radiologist"); // ✅ your profile page

//   return (
//     <nav
//       style={{
//         display: "flex",
//         justifyContent: "space-between",
//         alignItems: "center",
//         padding: "12px 24px",
//         borderBottom: "1px solid var(--border, #2d2d2d)",
//       }}
//     >
//       {/* === Left Section === */}
//       <h1 style={{ fontSize: "1.3rem", margin: 0 }}>Orthanc Client Dashboard</h1>

//       {/* === Center Buttons === */}
//       <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
//         <button className="primary" onClick={goToOverview}>
//           Overview
//         </button>
//         <button onClick={goToDashboard}>Dashboard</button>

//         {/* Dark/Light Toggle */}
//         <button
//           className="theme-switch"
//           onClick={toggleTheme}
//           role="switch"
//           aria-checked={mode === "dark"}
//           title={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
//           data-mode={mode}
//         >
//           <span className="switch-icon">{mode === "dark" ? "🌙" : "☀️"}</span>
//           <span className="switch-track">
//             <span className="switch-knob" />
//           </span>
//         </button>

//         {/* Logout */}
//         <button onClick={handleLogout}>Logout</button>
//       </div>

//       {/* === Right Profile Icon === */}
//       <div
//         style={{
//           cursor: "pointer",
//           padding: "8px",
//           borderRadius: "50%",
//           background: "var(--panel, #1e1e1e)",
//           display: "flex",
//           alignItems: "center",
//           justifyContent: "center",
//         }}
//         onClick={goToProfile}
//         title="View Profile"
//       >
//         <User size={22} color={mode === "dark" ? "#fff" : "#000"} />
//       </div>
//     </nav>
//   );
// };

// export default Navbar;
// Navbar.jsx
// src/Navbar.jsx
// Navbar.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const THEME_KEY = "app-theme";

export default function Navbar({ setAuth, userName = "Radiologist" }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("light");

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      setMode(saved);
      document.documentElement.setAttribute("data-theme", saved);
      return;
    }
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = prefersDark ? "dark" : "light";
    setMode(initial);
    document.documentElement.setAttribute("data-theme", initial);
    localStorage.setItem(THEME_KEY, initial);
  }, []);

  const toggleTheme = () => {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  };

  const handleLogout = () => {
    setAuth(false);
    navigate("/");
  };

  // initials in the round avatar
  const initials = (userName || "R").trim().split(/\s+/).map(s => s[0]).slice(0,2).join("").toUpperCase();

  return (
    <header className="navbar" >
      <div className="nav-inner">
        {/* LEFT: clickable name/avatar -> radiologist profile */}
        <button
          className="brand-line"
          onClick={() => navigate("/radiologist")}
          title="Open profile"
        >
          <div className="avatar">{initials}</div>
          <div className="brand-text">
            <div className="brand-name">{userName}</div>
            <div className="brand-sub">Radiologist</div>
          </div>
        </button>

        {/* CENTER: page links */}
        <div className="nav-center">
          <button className="btn primary" onClick={() => navigate("/overview")}>
            Overview
          </button>
          <button className="btn" onClick={() => navigate("/dashboard")}>
            Dashboard
          </button>
        </div>

        {/* RIGHT: theme / logout / explicit profile icon */}
        <div className="nav-right">
          <button
            type="button"
            className="theme-switch"
            onClick={toggleTheme}
            role="switch"
            aria-checked={mode === "dark"}
            title={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}
            data-mode={mode}
          >
            <span className="switch-icon" aria-hidden="true">
              {mode === "dark" ? "🌙" : "☀️"}
            </span>
            <span className="switch-track">
              <span className="switch-knob" />
            </span>
          </button>

          <button className="btn" onClick={handleLogout}>Logout</button>        </div>
      </div>
    </header>
  );
}   