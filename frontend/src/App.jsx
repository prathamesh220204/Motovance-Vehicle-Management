import React, { useEffect, useMemo, useState } from "react";
import Operations from "./Operations.jsx";

import {
  LayoutDashboard,
  CarFront,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ShieldCheck,
  Wrench,
  IndianRupee,
  RefreshCw,
  LogOut,
  Bell,
  ChevronRight,
  CalendarDays,
  Gauge,
  Menu,
  LockKeyhole,
  Eye,
  EyeOff,
  CircleUserRound,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  FileText,
} from "lucide-react";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/$/, "");
const API = `${API_BASE}/api/vehicles`;
const SERVICE_API = `${API_BASE}/api/service-records`;
const AUTH_API = `${API_BASE}/api/auth`;
const NOTIFICATION_API = `${API_BASE}/api/notifications`;
const authHeaders = () => ({
  "X-Auth-Token": sessionStorage.getItem("motovance-token") || "",
});
const apiFetch = (url, options = {}) =>
  fetch(url, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) },
  });
const blank = () => ({
  vehicleName: "",
  vehicleNumber: "",
  vehicleType: "Car",
  price: "",
  insurance: { insuranceCompany: "", policyNumber: "", expiryDate: "" },
  serviceRecord: [],
});
const blankService = () => ({
  vehicleId: "",
  serviceDate: new Date().toISOString().slice(0, 10),
  serviceType: "General maintenance",
  serviceCost: "",
  nextServiceDate: "",
});
const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
const dateText = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(
    sessionStorage.getItem("motovance-session") === "yes" &&
      !!sessionStorage.getItem("motovance-token"),
  );
  const [page, setPage] = useState("Dashboard");
  const [mobileNav, setMobileNav] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [modal, setModal] = useState(false);
  const [serviceModal, setServiceModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blank());
  const [serviceForm, setServiceForm] = useState(blankService());
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [registerName, setRegisterName] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState("");
  const [browserAlertStatus, setBrowserAlertStatus] = useState(
    typeof window === "undefined" || !("Notification" in window)
      ? "unsupported"
      : Notification.permission,
  );

  async function loadVehicles() {
    setLoading(true);
    setError("");
    try {
      const r = await apiFetch(API);
      if (!r.ok) throw new Error();
      setVehicles(await r.json());
    } catch {
      setError(
        "We couldn’t reach the vehicle service. Please try again in a moment.",
      );
    } finally {
      setLoading(false);
    }
  }
  async function loadServices() {
    try {
      const r = await apiFetch(SERVICE_API);
      if (r.ok) {
        const data = await r.json();
        setServices(Array.isArray(data) ? data : []);
      }
    } catch {
      /* Service records are shown when the service API is available. */
    }
  }
  async function loadNotifications() {
    try {
      const response = await apiFetch(NOTIFICATION_API);
      if (!response.ok) {
        const message =
          response.status === 401
            ? "Your session has expired. Please sign in again."
            : `Could not load notifications (HTTP ${response.status}).`;
        setNotificationError(message);
        return;
      }
      const data = await response.json();
      const rows = Array.isArray(data) ? data : [];
      const previous = sessionStorage.getItem("motovance-notification-ids");
      const known = previous ? new Set(JSON.parse(previous)) : null;
      if (
        known &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        rows
          .filter((item) => !item.read && !known.has(item.id))
          .forEach((item) => {
            try {
              new Notification(item.title || "Motovance reminder", {
                body: item.message || "A fleet reminder needs your attention.",
              });
            } catch (error) {
              console.warn(
                "Browser notification could not be displayed",
                error,
              );
            }
          });
      }
      sessionStorage.setItem(
        "motovance-notification-ids",
        JSON.stringify(rows.map((item) => item.id)),
      );
      setNotifications(rows);
      setNotificationError("");
    } catch (error) {
      setNotificationError(
        "Unable to connect to the notification service. Please try again.",
      );
      console.error("Notification loading failed:", error);
    }
  }

  async function enableBrowserAlerts() {
    if (!("Notification" in window)) {
      setBrowserAlertStatus("unsupported");
      setNotice("This browser does not support desktop notifications.");
      return;
    }
    try {
      let permission = Notification.permission;
      if (permission === "default")
        permission = await Notification.requestPermission();
      setBrowserAlertStatus(permission);
      if (permission === "granted") {
        new Notification("Motovance alerts enabled", {
          body: "You will see new fleet reminders while Motovance is open.",
        });
        setNotice("Browser alerts enabled successfully.");
      } else if (permission === "denied") {
        setNotice(
          "Browser alerts are blocked. Allow notifications for this site in your browser site settings.",
        );
      } else {
        setNotice("Browser alert permission was not granted.");
      }
    } catch (error) {
      setNotice(
        "Could not enable browser alerts. Check your browser permissions.",
      );
      console.error("Browser notification permission failed:", error);
    }
  }

  async function checkNotificationsNow() {
    try {
      setNotificationError("");
      const response = await apiFetch(`${NOTIFICATION_API}/check`, {
        method: "POST",
      });
      if (!response.ok)
        throw new Error(`Reminder check failed (HTTP ${response.status}).`);
      const result = await response.json();
      setNotice(result.message || "Reminder check completed.");
      await loadNotifications();
    } catch (error) {
      setNotificationError(
        error.message || "Could not check reminders. Please try again.",
      );
    }
  }
  async function markRead(id) {
    await apiFetch(`${NOTIFICATION_API}/${id}/read`, { method: "PUT" });
    await loadNotifications();
  }
  async function markAllRead() {
    await apiFetch(`${NOTIFICATION_API}/read-all`, { method: "PUT" });
    await loadNotifications();
  }
  useEffect(() => {
    if (loggedIn) {
      loadVehicles();
      loadServices();
      loadNotifications();
      const timer = setInterval(() => {
        loadNotifications();
        loadVehicles();
      }, 60000);
      const wsUrl =
        API_BASE.replace(/^http/, "ws") +
        `/ws/notifications?token=${encodeURIComponent(sessionStorage.getItem("motovance-token") || "")}`;
      let socket;
      try {
        socket = new WebSocket(wsUrl);
        socket.onmessage = () => loadNotifications();
      } catch {}
      return () => {
        clearInterval(timer);
        if (socket) socket.close();
      };
    }
  }, [loggedIn]);

  const filtered = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          [v.vehicleName, v.vehicleNumber, v.vehicleType].some((x) =>
            (x || "").toLowerCase().includes(query.toLowerCase()),
          ) &&
          (typeFilter === "All" || v.vehicleType === typeFilter),
      ),
    [vehicles, query, typeFilter],
  );
  const totalValue = vehicles.reduce((sum, v) => sum + Number(v.price || 0), 0);
  const insuranceRows = vehicles
    .filter((v) => v.insurance)
    .map((v) => ({ ...v, ...v.insurance }));
  const serviceRows = services.length
    ? services
    : vehicles.flatMap((v) =>
        (v.serviceRecord || []).map((s) => ({
          ...s,
          vehicleId: v.vehicleId,
          vehicleName: v.vehicleName,
          vehicleNumber: v.vehicleNumber,
        })),
      );
  const expiring = insuranceRows.filter(
    (v) =>
      v.expiryDate &&
      (new Date(v.expiryDate) - new Date()) / 86400000 < 30 &&
      new Date(v.expiryDate) >= new Date(new Date().toDateString()),
  );
  const types = [
    "All",
    ...new Set(vehicles.map((v) => v.vehicleType).filter(Boolean)),
  ];

  async function doLogin(e) {
    e.preventDefault();
    setLoginError("");
    try {
      const response = await fetch(`${AUTH_API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to sign in.");
      sessionStorage.setItem("motovance-session", "yes");
      sessionStorage.setItem("motovance-token", data.token);
      sessionStorage.setItem("motovance-role", data.role || "USER");
      sessionStorage.removeItem("fleetpilot-session");
      sessionStorage.setItem("motovance-user", data.displayName || data.email);
      sessionStorage.removeItem("fleetpilot-user");
      setLoggedIn(true);
      setLoginError("");
    } catch (error) {
      setLoginError(
        error.message ||
          "We couldn’t complete sign-in. Please check your connection and try again.",
      );
    }
  }
  function logout() {
    apiFetch(`${AUTH_API}/logout`, { method: "POST" }).catch(() => {});
    sessionStorage.removeItem("motovance-token");
    sessionStorage.removeItem("motovance-role");
    sessionStorage.removeItem("motovance-session");
    sessionStorage.removeItem("motovance-user");
    sessionStorage.removeItem("fleetpilot-session");
    sessionStorage.removeItem("fleetpilot-user");
    setLoggedIn(false);
    setPage("Dashboard");
  }
  function openAdd() {
    setEditingId(null);
    setForm(blank());
    setModal(true);
  }
  function openEdit(v) {
    setEditingId(v.vehicleId);
    setForm({
      vehicleName: v.vehicleName || "",
      vehicleNumber: v.vehicleNumber || "",
      vehicleType: v.vehicleType || "Car",
      price: v.price ?? "",
      insurance: {
        insuranceCompany: v.insurance?.insuranceCompany || "",
        policyNumber: v.insurance?.policyNumber || "",
        expiryDate: v.insurance?.expiryDate || "",
      },
      serviceRecord: [],
    });
    setModal(true);
  }
  function change(field, value) {
    setForm((old) => ({ ...old, [field]: value }));
  }
  function changeInsurance(field, value) {
    setForm((old) => ({
      ...old,
      insurance: { ...old.insurance, [field]: value },
    }));
  }
  async function saveVehicle(e) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    const payload = {
      ...form,
      price: Number(form.price),
      insurance:
        form.insurance.insuranceCompany ||
        form.insurance.policyNumber ||
        form.insurance.expiryDate
          ? form.insurance
          : null,
    };
    try {
      const r = await apiFetch(editingId ? `${API}/${editingId}` : API, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        let msg = "Could not save vehicle.";
        try {
          const b = await r.json();
          msg = b.message || b.detail || msg;
        } catch {}
        throw new Error(msg);
      }
      setModal(false);
      setNotice(
        editingId
          ? "Vehicle updated successfully."
          : "Vehicle added successfully.",
      );
      await loadVehicles();
    } catch (e) {
      setNotice(e.message || "Unable to save. Check the backend connection.");
    } finally {
      setSaving(false);
    }
  }
  async function remove(v) {
    if (!window.confirm(`Delete ${v.vehicleName} (${v.vehicleNumber})?`))
      return;
    try {
      const r = await apiFetch(`${API}/${v.vehicleId}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      setNotice("Vehicle deleted successfully.");
      await Promise.all([loadVehicles(), loadServices()]);
    } catch {
      setNotice("Could not delete vehicle. Check the backend connection.");
    }
  }
  async function saveService(e) {
    e.preventDefault();
    if (!serviceForm.vehicleId)
      return setNotice("Select a vehicle before saving the service record.");
    setSaving(true);
    try {
      const r = await apiFetch(SERVICE_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...serviceForm,
          vehicleId: Number(serviceForm.vehicleId),
          serviceCost: Number(serviceForm.serviceCost || 0),
          nextServiceDate: serviceForm.nextServiceDate || null,
        }),
      });
      if (!r.ok) {
        let msg = "Could not save service record.";
        try {
          const b = await r.json();
          msg = b.message || b.detail || msg;
        } catch {}
        throw new Error(msg);
      }
      setServiceModal(false);
      setServiceForm(blankService());
      setNotice("Service record saved successfully.");
      await Promise.all([loadVehicles(), loadServices()]);
    } catch (e) {
      setNotice(
        `${e.message || "Could not save service record."} Please verify the service connection and try again.`,
      );
    } finally {
      setSaving(false);
    }
  }
  const currentUser =
    sessionStorage.getItem("motovance-user") ||
    sessionStorage.getItem("fleetpilot-user") ||
    "Fleet Manager";
  const userInitials =
    currentUser
      .split(/[ ._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "FM";
  const nav = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Vehicles", icon: CarFront },
    { name: "Insurance", icon: ShieldCheck },
    { name: "Service records", icon: Wrench },
    { name: "Notifications", icon: Bell },
    { name: "Reports", icon: Gauge },
    { name: "Driver management", icon: CircleUserRound },
    { name: "Vehicle assignment", icon: CarFront },
    { name: "Trip management", icon: ArrowUpRight },
    { name: "Vehicle inspection", icon: CheckCircle2 },
    { name: "Fuel management", icon: IndianRupee },
    { name: "Expense tracking", icon: IndianRupee },
    { name: "Invoice management", icon: FileText },
    { name: "Cost analytics", icon: Gauge },
  ];

  if (!loggedIn)
    return (
      <div className="login-screen">
        <div className="login-art">
          <div className="login-brand">
            <span className="brand-icon">
              <CarFront size={24} />
            </span>
            <span>
              Moto<span className="brand-light">vance</span>
            </span>
          </div>
          <div className="login-copy">
            <span className="live-chip">
              <span /> FLEET OPERATIONS
            </span>
            <h1>
              Every vehicle.
              <br />
              One clear view.
            </h1>
            <p>
              Manage vehicles, insurance and maintenance with clear, up-to-date
              records.
            </p>
            <div className="login-mini-stats">
              <div>
                <b>Vehicle records</b>
                <span>Registration and value</span>
              </div>
              <div>
                <b>Maintenance</b>
                <span>Service and policy history</span>
              </div>
            </div>
          </div>
          <div className="login-art-footer">
            VEHICLE MANAGEMENT <span>·</span> FLEET INTELLIGENCE
          </div>
        </div>
        <div className="login-panel">
          <form
            className="login-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setLoginError("");
              try {
                if (authMode === "register") {
                  const r = await fetch(`${AUTH_API}/register`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      displayName: registerName,
                      email: loginEmail,
                      password: loginPassword,
                    }),
                  });
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.message);
                  setAuthMode("login");
                  setLoginError("Registration successful. Please sign in.");
                } else if (authMode === "forgot") {
                  const r = await fetch(`${AUTH_API}/forgot-password`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: loginEmail }),
                  });
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.message);
                  setAuthMode("reset");
                  setLoginError(d.message);
                } else if (authMode === "reset") {
                  const r = await fetch(`${AUTH_API}/reset-password`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      email: loginEmail,
                      code: resetCode,
                      newPassword,
                    }),
                  });
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.message);
                  setAuthMode("login");
                  setLoginPassword("");
                  setLoginError(d.message);
                } else await doLogin(e);
              } catch (err) {
                setLoginError(err.message || "Request failed.");
              }
            }}
          >
            <div className="mobile-brand">
              <span className="brand-icon">
                <CarFront size={23} />
              </span>
              <b>Motovance</b>
            </div>
            <span className="eyebrow">WELCOME BACK</span>
            <h2>
              {authMode === "register"
                ? "Create your account"
                : authMode === "forgot"
                  ? "Reset your password"
                  : authMode === "reset"
                    ? "Enter reset code"
                    : "Sign in to your account"}
            </h2>
            <p className="login-sub">
              {authMode === "register"
                ? "Create an account to manage your own vehicles."
                : authMode === "forgot"
                  ? "We'll send a one-time code to your registered email."
                  : authMode === "reset"
                    ? "Enter the code sent to your email and choose a new password."
                    : "Sign in to manage your fleet and vehicle records."}
            </p>
            {loginError && <div className="error-banner">{loginError}</div>}
            {authMode === "register" && (
              <label className="field">
                <span>Full name</span>
                <input
                  required
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="Your name"
                />
              </label>
            )}
            <label className="field">
              <span>Email address</span>
              <div className="input-icon">
                <CircleUserRound size={17} />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </div>
            </label>
            {authMode === "reset" && (
              <label className="field">
                <span>6-digit reset code</span>
                <input
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  maxLength={6}
                  placeholder="Enter code"
                />
              </label>
            )}
            {authMode !== "forgot" && (
              <label className="field">
                <span>
                  {authMode === "reset" ? "New password" : "Password"}
                </span>
                <div className="input-icon">
                  <LockKeyhole size={17} />
                  <input
                    required
                    minLength={
                      authMode === "register" || authMode === "reset" ? 8 : 6
                    }
                    type={showPassword ? "text" : "password"}
                    value={authMode === "reset" ? newPassword : loginPassword}
                    onChange={(e) =>
                      authMode === "reset"
                        ? setNewPassword(e.target.value)
                        : setLoginPassword(e.target.value)
                    }
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="show-password"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>
            )}
            <button className="button primary login-submit" type="submit">
              {authMode === "register"
                ? "Create account"
                : authMode === "forgot"
                  ? "Send reset code"
                  : authMode === "reset"
                    ? "Change password"
                    : "Sign in"}{" "}
              <ChevronRight size={17} />
            </button>
            <div className="auth-links">
              {authMode === "login" ? (
                <>
                  <button type="button" onClick={() => setAuthMode("forgot")}>
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setLoginError("");
                    }}
                  >
                    Create new account
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setLoginError("");
                  }}
                >
                  Back to sign in
                </button>
              )}
            </div>
            <div className="login-hint">
              <ShieldCheck size={16} />
              <span>
                Your account gives you access to fleet records and maintenance
                details.
              </span>
            </div>
          </form>
          <div className="login-foot">
            © {new Date().getFullYear()} Motovance{" "}
            <span>Made for smarter fleet management</span>
          </div>
        </div>
      </div>
    );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "nav-open" : ""}`}>
        <div className="brand">
          <span className="brand-icon">
            <CarFront size={23} />
          </span>
          <span>
            Moto<span className="brand-light">vance</span>
            <small>FLEET OPERATIONS</small>
          </span>
          <button className="mobile-close" onClick={() => setMobileNav(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="nav-label">OPERATIONS</div>
        {nav.map((n) => (
          <button
            key={n.name}
            className={`nav-item ${page === n.name ? "active" : ""}`}
            onClick={() => {
              setPage(n.name);
              setMobileNav(false);
            }}
          >
            <n.icon size={18} />
            {n.name}
            {n.name === "Vehicles" && (
              <span className="nav-count">{vehicles.length}</span>
            )}
            {n.name === "Service records" && (
              <span className="nav-count">{serviceRows.length}</span>
            )}
            {n.name === "Notifications" &&
              notifications.some((x) => !x.read) && (
                <span className="nav-count">
                  {notifications.filter((x) => !x.read).length}
                </span>
              )}
          </button>
        ))}
        <div className="sidebar-promo">
          <div className="promo-icon">
            <Gauge size={19} />
          </div>
          <b>Your fleet overview</b>
          <p>
            Review fleet records, renewals and maintenance activity from one
            place.
          </p>
          <small>FLEET OPERATIONS</small>
        </div>
        <div className="sidebar-bottom">
          <span
            className={`status-dot ${error ? "status-offline" : loading ? "status-pending" : ""}`}
          />
          {error ? "Connection issue" : loading ? "Connecting…" : "Connected"}
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileNav(!mobileNav)}
          >
            <Menu size={20} />
          </button>
          <div>
            <div className="eyebrow">
              OPERATIONS <span>/</span> {page.toUpperCase()}
            </div>
            <h1>{page === "Dashboard" ? "Good to see you again." : page}</h1>
            <p className="subheading">
              {page === "Dashboard"
                ? "Your current fleet position and items requiring attention."
                : page === "Vehicles"
                  ? "Manage your registered vehicles and their details."
                  : page === "Insurance"
                    ? "Track policy information and upcoming renewals."
                    : page === "Notifications"
                      ? "Review automatic service, insurance and overdue alerts."
                      : page === "Reports"
                        ? "Review and export your fleet performance summary."
                        : "Manage drivers, trips, inspections, fuel and fleet finances."}
            </p>
          </div>
          <div className="topbar-actions">
            <div className="today-chip">
              <CalendarDays size={15} />
              {new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
            <button
              className="notification-button"
              title="Notifications"
              onClick={() => setPage("Notifications")}
            >
              <Bell size={18} />
              {notifications.some((n) => !n.read) && <i />}
            </button>
            <button className="profile-chip" onClick={logout}>
              <span className="profile-avatar">{userInitials}</span>
              <span>
                <b>{currentUser}</b>
                <small>
                  {sessionStorage.getItem("motovance-role") === "ADMIN"
                    ? "Administrator"
                    : "Vehicle owner"}
                </small>
              </span>
              <LogOut size={15} />
            </button>
          </div>
        </header>
        {notice && (
          <div className="notice" role="status">
            <CheckCircle2 size={17} />
            {notice}
            <button aria-label="Dismiss message" onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}
        {error && (
          <div className="error-banner">
            {error}
            <button className="button small" onClick={loadVehicles}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}
        {page === "Dashboard" && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="welcome-kicker">FLEET OVERVIEW</span>
                <h2>Fleet operations, at a glance.</h2>
                <p>
                  {vehicles.length} vehicle{vehicles.length === 1 ? "" : "s"} on
                  record · {insuranceRows.length} with insurance details ·{" "}
                  {serviceRows.length} service record
                  {serviceRows.length === 1 ? "" : "s"}.
                </p>
                <button
                  className="button light-button"
                  onClick={() => setPage("Vehicles")}
                >
                  Explore vehicles <ArrowUpRight size={16} />
                </button>
              </div>
              <div className="banner-illustration">
                <div className="banner-orbit orbit-one" />
                <div className="banner-orbit orbit-two" />
                <CarFront size={112} strokeWidth={1.1} />
                <span className="banner-tag">
                  <span className="status-dot" /> Fleet status
                </span>
              </div>
            </section>
            <section className="stats-grid">
              <Stat
                icon={<CarFront />}
                label="Total vehicles"
                value={vehicles.length}
                hint="Vehicles on record"
                tone="blue"
              />
              <Stat
                icon={<IndianRupee />}
                label="Fleet value"
                value={money(totalValue)}
                hint="Combined listed purchase value"
                tone="violet"
              />
              <Stat
                icon={<ShieldCheck />}
                label="Insured vehicles"
                value={insuranceRows.length}
                hint="Vehicles with policy details"
                tone="green"
              />
              <Stat
                icon={<Wrench />}
                label="Service records"
                value={serviceRows.length}
                hint="Maintenance entries available"
                tone="orange"
              />
            </section>
            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Recently registered vehicles</h2>
                    <p>Recently added to your fleet.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setPage("Vehicles")}
                  >
                    View all <ChevronRight size={15} />
                  </button>
                </div>
                {vehicles.length ? (
                  <VehicleTable
                    rows={[...vehicles]
                      .sort(
                        (a, b) =>
                          Number(b.vehicleId || 0) - Number(a.vehicleId || 0),
                      )
                      .slice(0, 5)}
                    onEdit={openEdit}
                    onDelete={remove}
                    compact
                  />
                ) : (
                  <Empty
                    title="No vehicles recorded yet"
                    message="Add the first vehicle to start building your fleet register."
                    action={openAdd}
                  />
                )}{" "}
              </section>
              <section className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Fleet reminders</h2>
                    <p>Things that may need attention.</p>
                  </div>
                  <span className="heading-icon">
                    <Bell size={17} />
                  </span>
                </div>
                <div className="reminder-item">
                  <span className="reminder-icon amber">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <b>Insurance renewals</b>
                    <p>
                      {expiring.length
                        ? `${expiring.length} policy/policies expire within 30 days.`
                        : "No upcoming expiry found in the next 30 days."}
                    </p>
                  </div>
                  <ChevronRight size={16} />
                </div>
                <div className="reminder-item">
                  <span className="reminder-icon blue">
                    <Wrench size={18} />
                  </span>
                  <div>
                    <b>Service history</b>
                    <p>
                      {serviceRows.length} service record(s) currently
                      available.
                    </p>
                  </div>
                  <ChevronRight size={16} />
                </div>
                <div className="quick-actions">
                  <span className="eyebrow">QUICK ACTIONS</span>
                  <button onClick={openAdd}>
                    <Plus size={16} /> Add a vehicle <ChevronRight size={15} />
                  </button>
                  <button
                    onClick={() => {
                      setServiceForm(blankService());
                      setServiceModal(true);
                    }}
                  >
                    <Wrench size={16} /> Log a service{" "}
                    <ChevronRight size={15} />
                  </button>
                </div>
              </section>
            </div>
          </>
        )}
        {page === "Reports" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Fleet reports</h2>
                <p>
                  Live summary calculated from your accessible vehicle records.
                </p>
              </div>
              <button
                className="button primary"
                onClick={() => {
                  const rows = [
                    [
                      "Vehicle",
                      "Registration",
                      "Type",
                      "Value",
                      "Insurance expiry",
                      "Service records",
                    ],
                    ...vehicles.map((v) => [
                      v.vehicleName,
                      v.vehicleNumber,
                      v.vehicleType,
                      v.price || 0,
                      v.insurance?.expiryDate || "",
                      (v.serviceRecord || []).length,
                    ]),
                  ];
                  const csv = rows
                    .map((r) =>
                      r
                        .map(
                          (x) => `"${String(x ?? "").replaceAll('"', '""')}"`,
                        )
                        .join(","),
                    )
                    .join("\n");
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([csv], { type: "text/csv" }),
                  );
                  a.download = "motovance-fleet-report.csv";
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
              >
                Export CSV
              </button>
            </div>
            <div className="stats-grid">
              <Stat
                icon={<CarFront />}
                label="Vehicles"
                value={vehicles.length}
                hint="Accessible vehicle records"
                tone="blue"
              />
              <Stat
                icon={<IndianRupee />}
                label="Fleet value"
                value={money(totalValue)}
                hint="Combined listed value"
                tone="violet"
              />
              <Stat
                icon={<ShieldCheck />}
                label="Policies"
                value={insuranceRows.length}
                hint="Insurance records"
                tone="green"
              />
              <Stat
                icon={<Wrench />}
                label="Service entries"
                value={serviceRows.length}
                hint="Recorded maintenance"
                tone="orange"
              />
            </div>
            <div className="panel-heading">
              <div>
                <h2>Vehicle summary</h2>
                <p>Export this report for offline review.</p>
              </div>
            </div>
            <VehicleTable rows={vehicles} onEdit={openEdit} onDelete={remove} />
          </section>
        )}
        {page === "Notifications" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Fleet notifications</h2>
                <p>
                  Automatic service and insurance reminders for your vehicles.
                </p>
              </div>
              <div className="panel-actions">
                <button
                  className="button secondary"
                  onClick={enableBrowserAlerts}
                >
                  {browserAlertStatus === "granted"
                    ? "Browser alerts enabled"
                    : "Enable browser alerts"}
                </button>
                <button className="button secondary" onClick={markAllRead}>
                  Mark all as read
                </button>
                <button
                  className="button secondary"
                  onClick={checkNotificationsNow}
                >
                  Check reminders now
                </button>
              </div>
            </div>
            {browserAlertStatus === "denied" && (
              <p className="notification-permission-note">
                Browser alerts are blocked for this site. Click the lock icon
                beside the website address, open Site settings, and allow
                Notifications.
              </p>
            )}
            {browserAlertStatus === "unsupported" && (
              <p className="notification-permission-note">
                This browser does not support desktop notifications. You can
                still view alerts here.
              </p>
            )}
            {notificationError && (
              <p className="notification-permission-note">
                {notificationError}
              </p>
            )}
            {notifications.length === 0 ? (
              <Empty
                title="No reminders yet"
                message={
                  vehicles.length === 0
                    ? "Add a vehicle with its insurance expiry date or next service date to start receiving reminders."
                    : "No vehicle is currently inside a reminder window. Use Check reminders now to check your saved dates."
                }
                action={() => {
                  if (vehicles.length === 0) setPage("Vehicles");
                  else checkNotificationsNow();
                }}
              />
            ) : (
              <div className="notification-list">
                {notifications.map((n) => (
                  <article
                    className={`notification-row ${n.read ? "is-read" : ""}`}
                    key={n.id}
                  >
                    <span
                      className={`notification-symbol ${n.type === "INSURANCE" ? "insurance" : "service"}`}
                    >
                      {n.type === "INSURANCE" ? (
                        <ShieldCheck size={19} />
                      ) : (
                        <Wrench size={19} />
                      )}
                    </span>
                    <div className="notification-content">
                      <b>{n.title}</b>
                      <p>{n.message}</p>
                      <small>
                        {n.createdAt
                          ? new Date(n.createdAt).toLocaleString("en-IN")
                          : ""}{" "}
                        · {n.read ? "Read" : "Unread"}
                      </small>
                    </div>
                    {!n.read && (
                      <button
                        className="button secondary"
                        onClick={() => markRead(n.id)}
                      >
                        Mark read
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {![
          "Dashboard",
          "Vehicles",
          "Insurance",
          "Service records",
          "Notifications",
          "Reports",
        ].includes(page) && <Operations page={page} vehicles={vehicles} />}
        {page === "Vehicles" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Vehicle inventory</h2>
                <p>{vehicles.length} vehicles on record.</p>
              </div>
              <button className="button primary" onClick={openAdd}>
                <Plus size={17} /> Add vehicle
              </button>
            </div>
            <div className="toolbar">
              <div className="searchbox">
                <Search size={17} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, registration or type..."
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filter vehicle type"
              >
                {types.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <span className="result-count">
                {filtered.length} result{filtered.length === 1 ? "" : "s"}
              </span>
            </div>
            {loading ? (
              <Loading />
            ) : filtered.length === 0 ? (
              <Empty
                title={
                  vehicles.length === 0
                    ? "Your vehicle list is empty"
                    : "No matching vehicles"
                }
                message="Add a vehicle to begin building your fleet register, or adjust your search."
                action={openAdd}
              />
            ) : (
              <VehicleTable
                rows={filtered}
                onEdit={openEdit}
                onDelete={remove}
              />
            )}
          </section>
        )}
        {page === "Insurance" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Insurance policies</h2>
                <p>Policy details connected to your vehicles.</p>
              </div>
              <span className="heading-icon">
                <ShieldCheck size={20} />
              </span>
            </div>
            <div className="insurance-summary">
              <div>
                <span>Policies recorded</span>
                <b>{insuranceRows.length}</b>
              </div>
              <div>
                <span>Renewals within 30 days</span>
                <b className={expiring.length ? "warning-number" : ""}>
                  {expiring.length}
                </b>
              </div>
              <div>
                <span>Vehicles without policy details</span>
                <b>{vehicles.length - insuranceRows.length}</b>
              </div>
            </div>
            {insuranceRows.length === 0 ? (
              <Empty
                title="No insurance details yet"
                message="Add insurance details from a vehicle's edit form."
                action={() => {
                  setPage("Vehicles");
                }}
              />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>VEHICLE</th>
                      <th>POLICY NUMBER</th>
                      <th>INSURANCE COMPANY</th>
                      <th>EXPIRY DATE</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {insuranceRows.map((v) => {
                      const expired =
                        v.expiryDate &&
                        new Date(v.expiryDate) <
                          new Date(new Date().toDateString());
                      const soon =
                        v.expiryDate &&
                        !expired &&
                        (new Date(v.expiryDate) - new Date()) / 86400000 < 30;
                      return (
                        <tr key={v.vehicleId}>
                          <td>
                            <div className="vehicle-cell">
                              <span className="vehicle-avatar">
                                <CarFront size={19} />
                              </span>
                              <span>
                                <b>{v.vehicleName}</b>
                                <small>{v.vehicleNumber}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className="registration">
                              {v.policyNumber || "—"}
                            </span>
                          </td>
                          <td>{v.insuranceCompany || "—"}</td>
                          <td>{dateText(v.expiryDate)}</td>
                          <td>
                            <span
                              className={
                                expired
                                  ? "status-pill expired"
                                  : soon
                                    ? "status-pill warning"
                                    : v.expiryDate
                                      ? "status-pill good"
                                      : "status-pill"
                              }
                            >
                              {expired
                                ? "Expired"
                                : soon
                                  ? "Renew soon"
                                  : v.expiryDate
                                    ? "Active"
                                    : "Expiry not recorded"}
                            </span>
                          </td>
                          <td>
                            <button
                              className="icon-button"
                              title="Edit vehicle insurance"
                              onClick={() => {
                                openEdit(v);
                                setPage("Vehicles");
                              }}
                            >
                              <Pencil size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        {page === "Service records" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Maintenance history</h2>
                <p>Review and record vehicle service activity.</p>
              </div>
              <button
                className="button primary"
                onClick={() => {
                  setServiceForm(blankService());
                  setServiceModal(true);
                }}
              >
                <Plus size={17} /> Add service record
              </button>
            </div>
            <div className="service-banner">
              <span className="service-banner-icon">
                <Wrench size={22} />
              </span>
              <div>
                <b>Keep maintenance up to date</b>
                <p>
                  Log each service with the date, type and cost to build a
                  reliable history.
                </p>
              </div>
              <span className="service-total">
                <small>RECORDS</small>
                <b>{serviceRows.length}</b>
              </span>
            </div>
            {serviceRows.length === 0 ? (
              <Empty
                title="No service records found"
                message="Add the first service record for a vehicle."
                action={() => {
                  setServiceForm(blankService());
                  setServiceModal(true);
                }}
              />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>SERVICE</th>
                      <th>VEHICLE</th>
                      <th>SERVICE DATE</th>
                      <th>COST</th>
                      <th>RECORD ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceRows.map((s, i) => (
                      <tr key={s.serviceId || `${s.vehicleId}-${i}`}>
                        <td>
                          <div className="service-title">
                            <span className="service-row-icon">
                              <Wrench size={16} />
                            </span>
                            <span>
                              <b>{s.serviceType || "Maintenance"}</b>
                              <small>Vehicle maintenance</small>
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className="registration">
                            {s.vehicleName ||
                              vehicles.find(
                                (v) =>
                                  String(v.vehicleId) === String(s.vehicleId),
                              )?.vehicleName ||
                              `Vehicle #${s.vehicleId || "—"}`}
                          </span>
                          <small className="table-subline">
                            {s.vehicleNumber ||
                              vehicles.find(
                                (v) =>
                                  String(v.vehicleId) === String(s.vehicleId),
                              )?.vehicleNumber ||
                              ""}
                          </small>
                        </td>
                        <td>{dateText(s.serviceDate)}</td>
                        <td className="price-cell">{money(s.serviceCost)}</td>
                        <td>#{s.serviceId || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        <footer>
          <span>
            Motovance <b>·</b> Fleet operations
          </span>
          <span>
            <span
              className={`status-dot ${error ? "status-offline" : loading ? "status-pending" : ""}`}
            />
            {error
              ? "Connection issue"
              : loading
                ? "Connecting…"
                : "Live records"}
          </span>
        </footer>
      </main>
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal(false);
          }}
        >
          <section className="modal">
            <div className="modal-head">
              <div>
                <div className="eyebrow">VEHICLE DETAILS</div>
                <h2>{editingId ? "Edit vehicle" : "Add a vehicle"}</h2>
                <p>Enter the vehicle information below.</p>
              </div>
              <button
                className="icon-button"
                onClick={() => setModal(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>
            <form onSubmit={saveVehicle}>
              <div className="form-section">
                <h3>Basic information</h3>
                <div className="form-grid">
                  <Field label="Vehicle name" required>
                    <input
                      required
                      value={form.vehicleName}
                      onChange={(e) => change("vehicleName", e.target.value)}
                      placeholder="e.g. Hyundai Creta"
                    />
                  </Field>
                  <Field label="Registration number" required>
                    <input
                      required
                      value={form.vehicleNumber}
                      onChange={(e) =>
                        change("vehicleNumber", e.target.value.toUpperCase())
                      }
                      placeholder="e.g. MH 12 AB 1234"
                    />
                  </Field>
                  <Field label="Vehicle type" required>
                    <select
                      value={form.vehicleType}
                      onChange={(e) => change("vehicleType", e.target.value)}
                    >
                      <option>Car</option>
                      <option>Bike</option>
                      <option>Scooter</option>
                      <option>Truck</option>
                      <option>Bus</option>
                      <option>Van</option>
                      <option>Other</option>
                    </select>
                  </Field>
                  <Field label="Price (₹)" required>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => change("price", e.target.value)}
                      placeholder="e.g. 850000"
                    />
                  </Field>
                </div>
              </div>
              <div className="form-section">
                <h3>
                  <ShieldCheck size={17} /> Insurance details{" "}
                  <span className="optional">Optional</span>
                </h3>
                <div className="form-grid">
                  <Field label="Insurance company">
                    <input
                      value={form.insurance.insuranceCompany}
                      onChange={(e) =>
                        changeInsurance("insuranceCompany", e.target.value)
                      }
                      placeholder="Company name"
                    />
                  </Field>
                  <Field label="Policy number">
                    <input
                      value={form.insurance.policyNumber}
                      onChange={(e) =>
                        changeInsurance("policyNumber", e.target.value)
                      }
                      placeholder="Policy number"
                    />
                  </Field>
                  <Field label="Expiry date">
                    <input
                      type="date"
                      value={form.insurance.expiryDate}
                      onChange={(e) =>
                        changeInsurance("expiryDate", e.target.value)
                      }
                    />
                  </Field>
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="button primary"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      {editingId ? "Save changes" : "Save vehicle"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {serviceModal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setServiceModal(false);
          }}
        >
          <section className="modal service-modal">
            <div className="modal-head">
              <div>
                <div className="eyebrow">MAINTENANCE LOG</div>
                <h2>Add service record</h2>
                <p>Link this service entry to a vehicle in your fleet.</p>
              </div>
              <button
                className="icon-button"
                onClick={() => setServiceModal(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>
            <form onSubmit={saveService}>
              <div className="form-section">
                <div className="form-grid">
                  <Field label="Vehicle" required>
                    <select
                      required
                      value={serviceForm.vehicleId}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          vehicleId: e.target.value,
                        })
                      }
                    >
                      <option value="">Select a vehicle</option>
                      {vehicles.map((v) => (
                        <option key={v.vehicleId} value={v.vehicleId}>
                          {v.vehicleName} — {v.vehicleNumber}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Service date" required>
                    <input
                      required
                      type="date"
                      value={serviceForm.serviceDate}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          serviceDate: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Service type / description" required>
                    <input
                      required
                      value={serviceForm.serviceType}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          serviceType: e.target.value,
                        })
                      }
                      placeholder="e.g. Oil change, brake inspection"
                    />
                  </Field>
                  <Field label="Next service due date (optional)">
                    <input
                      type="date"
                      value={serviceForm.nextServiceDate}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          nextServiceDate: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Service cost (₹)" required>
                    <input
                      required
                      min="0"
                      type="number"
                      step="0.01"
                      value={serviceForm.serviceCost}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          serviceCost: e.target.value,
                        })
                      }
                      placeholder="e.g. 2500"
                    />
                  </Field>
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setServiceModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="button primary"
                  type="submit"
                  disabled={saving || !vehicles.length}
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <CheckCircle2 size={16} /> Save service
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
function Stat({ icon, label, value, hint, tone = "blue" }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon ${tone}`}>{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-hint">{hint}</div>
    </div>
  );
}
function Field({ label, required, children }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <i> *</i>}
      </span>
      {children}
    </label>
  );
}
function Loading() {
  return (
    <div className="empty-state">
      <RefreshCw className="spin" />
      <b>Loading vehicles...</b>
    </div>
  );
}
function Empty({ title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <CarFront size={27} />
      </div>
      <b>{title}</b>
      <p>{message}</p>
      <button className="button secondary" onClick={action}>
        <Plus size={16} /> Get started
      </button>
    </div>
  );
}
function VehicleTable({ rows, onEdit, onDelete, compact = false }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>VEHICLE</th>
            <th>REGISTRATION</th>
            <th>TYPE</th>
            <th>PRICE</th>
            <th>INSURANCE</th>
            <th>SERVICE</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((v) => (
            <tr key={v.vehicleId}>
              <td>
                <div className="vehicle-cell">
                  <span className="vehicle-avatar">
                    <CarFront size={19} />
                  </span>
                  <span>
                    <b>{v.vehicleName}</b>
                    <small>ID #{v.vehicleId}</small>
                  </span>
                </div>
              </td>
              <td>
                <span className="registration">{v.vehicleNumber}</span>
              </td>
              <td>
                <span className="type-pill">{v.vehicleType}</span>
              </td>
              <td className="price-cell">{money(v.price)}</td>
              <td>
                {v.insurance ? (
                  <span className="good-pill">
                    <ShieldCheck size={13} /> Added
                  </span>
                ) : (
                  <span className="muted-pill">Not added</span>
                )}
              </td>
              <td>
                <span className="service-count">
                  <Wrench size={14} />
                  {v.serviceRecord?.length || 0} records
                </span>
              </td>
              <td>
                <div className="actions">
                  <button
                    className="icon-button"
                    title="Edit vehicle"
                    onClick={() => onEdit(v)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="icon-button danger"
                    title="Delete vehicle"
                    onClick={() => onDelete(v)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
