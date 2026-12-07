import React, { useEffect, useState, useCallback } from "react";
import "./index.css";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Zap, Loader2 } from "lucide-react";

import Login from "./components/Login";
import Signup from "./components/Signup";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import PendingPage from "./pages/PendingPage";
import CompletePage from "./pages/CompletePage";
import Profile from "./components/Profile";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers";
import AllTasks from "./pages/admin/AllTasks";
import AdminProfile from "./components/admin/AdminProfile";

const API_URL = "https://taskly-1i5r.onrender.com";
const API_TASKS = `${API_URL}/api/tasks`;
const SESSION_TIMEOUT_MS = 12000;

const isAdminRole = (role) => role === "admin" || role === "superadmin";

const buildUserObject = (rawUser, token) => ({
  id: rawUser.id ?? rawUser._id,
  name: rawUser.name,
  email: rawUser.email,
  role: rawUser.role || "user",
  token,
  avatar:
    rawUser.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(rawUser.name || "User")}&background=random`,
});

const readCachedUser = () => {
  try {
    const token = localStorage.getItem("token");
    const raw = localStorage.getItem("user");
    if (!token || !raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.email ? { ...parsed, token } : null;
  } catch {
    return null;
  }
};

const clearAuthStorage = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("userId");
  localStorage.removeItem("role");
};

const App = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const cachedUser = readCachedUser();

  const [currentUser, setCurrentUser] = useState(cachedUser);
  // Only block the UI when a token exists without a cached user profile
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token") && !cachedUser));
  const [slowBoot, setSlowBoot] = useState(false);
  const [tasks, setTasks] = useState([]);

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const fetchTasks = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const res = await fetch(`${API_TASKS}/gp`, { headers: getAuthHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success || Array.isArray(data)) {
        setTasks(data.tasks || data || []);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error("Failed to fetch tasks:", err);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    const slowTimer = setTimeout(() => {
      if (!cancelled) setSlowBoot(true);
    }, 3000);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SESSION_TIMEOUT_MS);

    const restoreSession = async () => {
      try {
        // Fetch profile and tasks in parallel so there is no request waterfall
        const [meRes] = await Promise.all([
          fetch(`${API_URL}/api/users/me`, {
            headers: getAuthHeaders(),
            signal: controller.signal,
          }),
          fetchTasks(),
        ]);

        const data = await meRes.json();

        if (meRes.ok && data.success && data.user && !cancelled) {
          const user = buildUserObject(data.user, token);
          setCurrentUser(user);
          localStorage.setItem("user", JSON.stringify(user));
          localStorage.setItem("userId", user.id || "");
          localStorage.setItem("role", user.role || "user");

          if (location.pathname === "/login" || location.pathname === "/signup") {
            navigate(isAdminRole(user.role) ? "/admin" : "/", { replace: true });
          }
        } else if (meRes.status === 401 || meRes.status === 403 || meRes.status === 404) {
          clearAuthStorage();
          if (!cancelled) {
            setCurrentUser(null);
            setTasks([]);
          }
        }
      } catch (err) {
        if (err.name === "AbortError") {
          console.warn("Session verification timed out; keeping cached state if available.");
        } else {
          console.error("Session verification error:", err);
        }
        // Only clear session if there was no cached user to recover with
        if (!cachedUser && !cancelled) {
          clearAuthStorage();
          setCurrentUser(null);
          toast.error("Server took too long to respond. Please sign in again.");
        }
      } finally {
        clearTimeout(slowTimer);
        clearTimeout(timeoutId);
        if (!cancelled) {
          setLoading(false);
          setSlowBoot(false);
        }
      }
    };

    restoreSession();
    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
      clearTimeout(timeoutId);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAuthSubmit = (data) => {
    if (!data || !data.user || !data.token) return;

    const user = buildUserObject(data.user, data.token);
    setCurrentUser(user);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("userId", user.id || "");
    localStorage.setItem("role", user.role || "user");

    fetchTasks();

    if (isAdminRole(user.role)) navigate("/admin", { replace: true });
    else navigate("/", { replace: true });
  };

  const handleLogout = () => {
    clearAuthStorage();
    setCurrentUser(null);
    setTasks([]);
    navigate("/login", { replace: true });
  };

  const UserRoute = ({ children }) =>
    !currentUser || (currentUser.role && currentUser.role !== "user") ? (
      <Navigate to="/login" replace />
    ) : (
      children
    );

  const AdminRoute = ({ children }) =>
    !currentUser || !isAdminRole(currentUser.role) ? (
      <Navigate to="/login" replace />
    ) : (
      children
    );

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-50 via-white to-fuchsia-50 px-4">
        <div className="flex flex-col items-center gap-4 text-center max-w-xs animate-fadeInScale">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-fuchsia-500 via-purple-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
            <Zap className="w-7 h-7 text-white" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2 text-gray-800 font-semibold">
              <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />
              <span>Opening your workspace...</span>
            </div>
            <p className="text-xs text-gray-500">
              {slowBoot
                ? "Waking up the server (cold start can take a few seconds)..."
                : "Verifying your session"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastContainer position="top-center" autoClose={3000} hideProgressBar />
      <Routes>
        {/* Public */}
        <Route
          path="/login"
          element={
            !currentUser ? (
              <Login onSubmit={handleAuthSubmit} onSwitchMode={() => navigate("/signup")} />
            ) : (
              <Navigate to={isAdminRole(currentUser.role) ? "/admin" : "/"} replace />
            )
          }
        />
        <Route
          path="/signup"
          element={
            !currentUser ? (
              <Signup onSubmit={handleAuthSubmit} onSwitchMode={() => navigate("/login")} />
            ) : (
              <Navigate to={isAdminRole(currentUser.role) ? "/admin" : "/"} replace />
            )
          }
        />

        {/* User routes with Layout */}
        <Route
          element={
            <UserRoute>
              <Layout user={currentUser} onLogout={handleLogout} tasks={tasks} refreshTasks={fetchTasks} />
            </UserRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/pending" element={<PendingPage />} />
          <Route path="/complete" element={<CompletePage />} />
          <Route path="/profile" element={<Profile user={currentUser} setCurrentUser={setCurrentUser} onLogout={handleLogout} />} />
        </Route>

        {/* Admin routes */}
        <Route path="/admin" element={<AdminRoute><AdminDashboard admin={currentUser} onLogout={handleLogout} /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><ManageUsers admin={currentUser} onLogout={handleLogout} /></AdminRoute>} />
        <Route path="/admin/tasks" element={<AdminRoute><AllTasks admin={currentUser} onLogout={handleLogout} /></AdminRoute>} />
        <Route path="/admin/profile" element={<AdminRoute><AdminProfile admin={currentUser} onLogout={handleLogout} /></AdminRoute>} />

        {/* fallback */}
        <Route
          path="*"
          element={
            <Navigate
              to={currentUser ? (isAdminRole(currentUser.role) ? "/admin" : "/") : "/login"}
              replace
            />
          }
        />
      </Routes>
    </>
  );
};

export default App;
