import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  IconShield,
  IconBriefcase,
  IconUser,
  IconEye,
  IconEyeOff,
  IconAlertCircle,
  IconCheck,
  IconArrowRight,
  IconLock,
} from "../components/Icons";

const ROLES = [
  {
    id: "ADMIN",
    label: "Admin",
    short: "Full access",
    description: "Manage employees, roles, salaries, and company departments.",
    icon: IconShield,
    accent: "role-card-admin",
  },
  {
    id: "MANAGER",
    label: "Manager",
    short: "Team view",
    description: "Browse the team directory and update non-admin member details.",
    icon: IconBriefcase,
    accent: "role-card-manager",
  },
  {
    id: "EMPLOYEE",
    label: "Employee",
    short: "Self service",
    description: "View your employment record and keep contact details up to date.",
    icon: IconUser,
    accent: "role-card-employee",
  },
];

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState("ADMIN");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!loading && user) {
    if (user.role === "ADMIN") return <Navigate to="/admin" replace />;
    if (user.role === "MANAGER") return <Navigate to="/manager" replace />;
    return <Navigate to="/employee" replace />;
  }

  const activeRole = ROLES.find((r) => r.id === selectedRole) || ROLES[0];

  const handleRoleSwitch = (roleId) => {
    if (roleId === selectedRole) return;
    setSelectedRole(roleId);
    setUsername("");
    setPassword("");
    setShowPassword(false);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const loggedInUser = await login(username.trim(), password, selectedRole);
      if (loggedInUser.role === "ADMIN") navigate("/admin");
      else if (loggedInUser.role === "MANAGER") navigate("/manager");
      else navigate("/employee");
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot reach the backend server. Make sure Django is running on port 8000."
        );
      } else {
        const detail = err.response.data?.detail;
        const message = Array.isArray(detail) ? detail[0] : detail;
        if (err.response.status === 403 && message) {
          setError(message);
        } else if (message && !message.toLowerCase().includes("no active account")) {
          setError(message);
        } else {
          setError(
            "Invalid username/email or password. Please check your credentials and try again."
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left Brand Showcase */}
      <div className="login-showcase">
        <div className="login-showcase-inner">
          <div className="showcase-brand">
            <div className="brand-mark brand-mark-lg">
              <IconShield size={24} />
            </div>
            <div>
              <div className="showcase-brand-name">EMS Portal</div>
              <div className="showcase-brand-sub">Employee Management System</div>
            </div>
          </div>

          <h1 className="showcase-heading">
            One workspace, tailored to every role in your organization.
          </h1>
          <p className="showcase-copy">
            Secure, role-based access control connecting administrators, managers,
            and employees with the exact tools they need.
          </p>

          <div className="showcase-features">
            {ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <div key={role.id} className="showcase-feature">
                  <div className="showcase-feature-icon">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="showcase-feature-title">{role.label} Portal</div>
                    <div className="showcase-feature-desc">{role.description}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="showcase-footer">
            <IconLock size={14} />
            <span>Protected by JWT authentication &amp; backend RBAC enforcement</span>
          </div>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="login-form-side">
        <div className="login-card">
          <div className="login-card-header">
            <div className="mobile-brand-row">
              <div className="brand-mark">
                <IconShield size={18} />
              </div>
              <span className="mobile-brand-name">EMS Portal</span>
            </div>
            <h2>Welcome back</h2>
            <p>Choose your role first, then enter your credentials to sign in.</p>
          </div>

          {/* Step 1: Role Selector */}
          <div className="role-selector-section">
            <div className="role-selector-label">1. Select your role</div>
            <div className="role-cards-grid" role="radiogroup" aria-label="Select role">
              {ROLES.map((role) => {
                const Icon = role.icon;
                const isSelected = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={submitting}
                    className={`role-card ${role.accent} ${isSelected ? "role-card-active" : ""}`}
                    onClick={() => handleRoleSwitch(role.id)}
                  >
                    {isSelected && (
                      <span className="role-card-check" aria-hidden="true">
                        <IconCheck size={11} />
                      </span>
                    )}
                    <span className="role-card-icon">
                      <Icon size={20} />
                    </span>
                    <span className="role-card-title">{role.label}</span>
                    <span className="role-card-sub">{role.short}</span>
                  </button>
                );
              })}
            </div>
            <div className="role-hint-banner">
              <strong>{activeRole.label}:</strong> {activeRole.description}
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="alert alert-error" role="alert">
              <IconAlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Step 2: Credentials */}
          <form key={selectedRole} onSubmit={handleSubmit} className="login-form">
            <div className="role-selector-label">2. Enter account credentials</div>

            <div className="form-group">
              <label htmlFor="login-username">Username or Email</label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder={`Enter your ${activeRole.label.toLowerCase()} username or email`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <div className="password-field">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <IconEyeOff size={17} /> : <IconEye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className={`btn btn-lg btn-block login-submit-btn login-btn-${selectedRole}`}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In as {activeRole.label}</span>
                  <IconArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="login-footer-note">
            Need an account or forgot your password? Contact your system administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
