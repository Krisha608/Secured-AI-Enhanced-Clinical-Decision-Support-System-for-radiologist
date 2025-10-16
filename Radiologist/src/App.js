import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Login from "./Login";
import AdminPanel from "./AdminPanel";
import AdminLogViewer from "./AdminLogViewer";
import RadiologistDashboard from "./RadiologistDashboard";
import TwoFASetup from "./TwoFASetup";
import Dashboard from "./Dashboard";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import ReportPage from "./ReportPage";   // restored
import Overview from "./Overview";
import Navbar from "./Navbar";


function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [userName, setUserName] = useState("");   //  NEW

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = JSON.parse(atob(token.split(".")[1]));
        const isExpired = decoded.exp * 1000 < Date.now();
        if (!isExpired) {
          setIsAuthenticated(true);
          setUserRole(decoded.role);
          // Try common fields; fall back to email prefix
          const fallback = localStorage.getItem("displayName") || "";
          const name =
            decoded.name ||
            decoded.fullName ||
            decoded.username ||
            fallback ||
            (decoded.email ? decoded.email.split("@")[0] : "");
          setUserName(name || "Radiologist");
          
        } else {
          localStorage.removeItem("token");
        }
      } catch {
        localStorage.removeItem("token");
      }
    }
    setLoading(false);
  }, []);

  const PrivateRoute = ({ children, role }) => {
    if (loading) return null; // or a spinner
    if (!isAuthenticated) return <Navigate to="/" replace />;
    if (role && userRole !== role) return <Navigate to="/" replace />;
    return children;
  };

  return (
    <Router>
      <Routes>
        {/* Public root shows Login */}
        <Route path="/" element={<Login setAuth={setIsAuthenticated} setRole={setUserRole} />} />

        {/* Admin-only */}
        <Route
          path="/admin"
          element={
            <PrivateRoute role="admin">
              <AdminPanel />
            </PrivateRoute>
          }
        />
        <Route
          path="/overview"
          element={
            <PrivateRoute role="radiologist">
              <>
                <Navbar setAuth={setIsAuthenticated}  userName={userName} />
                <Overview />
              </>
            </PrivateRoute>
          }
        />

        <Route
          path="/admin/logs"
          element={
            <PrivateRoute role="admin">
              <AdminLogViewer />
            </PrivateRoute>
          }
        />

        {/* Radiologist-only */}
        <Route
          path="/radiologist"
          element={
            <PrivateRoute role="radiologist">
              <RadiologistDashboard setAuth={setIsAuthenticated}  userName={userName}  />
            </PrivateRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <PrivateRoute role="radiologist">
              <>
                <Navbar setAuth={setIsAuthenticated} />
                <Dashboard />
              </>
            </PrivateRoute>
          }
        />

        <Route
          path="/report"
          element={
            <PrivateRoute role="radiologist">
              <ReportPage />
            </PrivateRoute>
          }
        />

        {/* Public utilities */}
        <Route path="/setup-2fa" element={<TwoFASetup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;