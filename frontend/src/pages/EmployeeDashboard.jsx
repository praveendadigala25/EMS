import React, { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/DashboardLayout";
import Avatar, { getFullName } from "../components/Avatar";
import Toast from "../components/Toast";
import {
  IconShield,
  IconBuilding,
  IconCalendar,
  IconLock,
  IconDollar,
  IconMail,
  IconPhone,
  IconUser,
  IconAlertCircle,
} from "../components/Icons";

function formatSalary(val) {
  if (val === null || val === undefined || val === "") return "Not disclosed";
  const num = Number(val);
  if (Number.isNaN(num)) return "Not disclosed";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(num);
}

export default function EmployeeDashboard() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api
      .get("/auth/me/")
      .then((res) => {
        setProfile(res.data);
        setForm({
          first_name: res.data.first_name || "",
          last_name: res.data.last_name || "",
          email: res.data.email || "",
          phone: res.data.phone || "",
        });
      })
      .catch(() => {
        setToast({ message: "Could not load profile details.", type: "error" });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const res = await api.patch("/auth/me/", {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      setProfile(res.data);
      updateUser(res.data);
      setToast({ message: "Your contact details were updated.", type: "success" });
    } catch (err) {
      const data = err.response?.data;
      setFormError(
        data?.detail || (data ? JSON.stringify(data) : "Failed to save profile.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="View your employment summary and keep your contact information current"
    >
      <Toast toast={toast} onClose={() => setToast(null)} />

      {loading || !profile ? (
        <div className="card loading-card">
          <div className="spinner" />
          <span>Loading your profile...</span>
        </div>
      ) : (
        <>
          {/* Hero Profile Card */}
          <div className="profile-hero-card">
            <div className="profile-hero-banner" />
            <div className="profile-hero-body">
              <div className="profile-hero-left">
                <div className="profile-avatar-ring">
                  <Avatar user={profile} size="lg" />
                </div>
                <div>
                  <h2 className="profile-hero-name">{getFullName(profile)}</h2>
                  <p className="profile-hero-title">
                    {profile.job_title || "Team Member"} &middot; @{profile.username}
                  </p>
                  <div className="profile-hero-badges">
                    <span className={`badge badge-${profile.role}`}>{profile.role}</span>
                    <span className="pill-neutral">
                      {profile.department_name || "Unassigned Department"}
                    </span>
                    <span
                      className={`status-pill ${
                        profile.is_active ? "status-active" : "status-inactive"
                      }`}
                    >
                      {profile.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Info Row */}
          <div className="stats-grid stats-grid-3">
            <div className="stat-card">
              <div className="stat-icon stat-icon-indigo">
                <IconShield size={20} />
              </div>
              <div>
                <div className="stat-label">Access Role</div>
                <div className="stat-value stat-value-sm">{profile.role}</div>
                <div className="stat-meta">Role-based permissions</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon stat-icon-emerald">
                <IconBuilding size={20} />
              </div>
              <div>
                <div className="stat-label">Department</div>
                <div className="stat-value stat-value-sm">
                  {profile.department_name || "Unassigned"}
                </div>
                <div className="stat-meta">Assigned team</div>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon stat-icon-amber">
                <IconCalendar size={20} />
              </div>
              <div>
                <div className="stat-label">Hire Date</div>
                <div className="stat-value stat-value-sm">
                  {profile.hire_date || "Not recorded"}
                </div>
                <div className="stat-meta">Employment start date</div>
              </div>
            </div>
          </div>

          {/* Details + Edit Contact Grid */}
          <div className="two-col-grid">
            {/* Read-only Employment Record */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Employment Details</h2>
                <span className="protected-pill">
                  <IconLock size={12} /> HR Managed
                </span>
              </div>
              <dl className="info-list">
                <div className="info-row">
                  <dt><IconUser size={14} /> Username</dt>
                  <dd>@{profile.username}</dd>
                </div>
                <div className="info-row">
                  <dt><IconShield size={14} /> Role</dt>
                  <dd>{profile.role}</dd>
                </div>
                <div className="info-row">
                  <dt><IconBuilding size={14} /> Department</dt>
                  <dd>{profile.department_name || "Unassigned"}</dd>
                </div>
                <div className="info-row">
                  <dt><IconMail size={14} /> Work Email</dt>
                  <dd>{profile.email || "—"}</dd>
                </div>
                <div className="info-row">
                  <dt><IconPhone size={14} /> Phone</dt>
                  <dd>{profile.phone || "Not provided"}</dd>
                </div>
                <div className="info-row">
                  <dt><IconDollar size={14} /> Compensation</dt>
                  <dd className="tabular-nums">{formatSalary(profile.salary)}</dd>
                </div>
                <div className="info-row">
                  <dt><IconCalendar size={14} /> Hire Date</dt>
                  <dd>{profile.hire_date || "Not recorded"}</dd>
                </div>
              </dl>
              <p className="field-note">
                To update your department, job title, role, or compensation, please contact your HR administrator.
              </p>
            </div>

            {/* Editable Contact Form */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Update Contact Information</h2>
              </div>
              {formError && (
                <div className="alert alert-error">
                  <IconAlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}
              <form onSubmit={handleSave}>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label htmlFor="emp-first">First Name</label>
                    <input
                      id="emp-first"
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="emp-last">Last Name</label>
                    <input
                      id="emp-last"
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="emp-email">Email Address</label>
                  <input
                    id="emp-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="emp-phone">Phone Number</label>
                  <input
                    id="emp-phone"
                    placeholder="e.g. +1 555-0199"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving changes..." : "Save Contact Details"}
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
