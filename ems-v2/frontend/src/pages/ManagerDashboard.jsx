import React, { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import Avatar, { getFullName } from "../components/Avatar";
import Modal from "../components/Modal";
import Toast from "../components/Toast";
import {
  IconUsers,
  IconUserCheck,
  IconBuilding,
  IconEdit,
  IconLock,
  IconSearch,
  IconMail,
  IconPhone,
  IconAlertCircle,
} from "../components/Icons";

export default function ManagerDashboard() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");

  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    job_title: "",
    department: "",
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      const [empRes, deptRes] = await Promise.all([
        api.get("/employees/"),
        api.get("/departments/"),
      ]);
      setEmployees(empRes.data);
      setDepartments(deptRes.data);
    } catch {
      setToast({ message: "Failed to load team directory.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.is_active).length;
    const editable = employees.filter((e) => e.role !== "ADMIN").length;
    return {
      total: employees.length,
      active,
      editable,
      departments: departments.length,
    };
  }, [employees, departments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== "ALL" && String(emp.department || "") !== deptFilter) return false;
      if (!q) return true;
      return (
        emp.username?.toLowerCase().includes(q) ||
        emp.email?.toLowerCase().includes(q) ||
        emp.first_name?.toLowerCase().includes(q) ||
        emp.last_name?.toLowerCase().includes(q) ||
        emp.job_title?.toLowerCase().includes(q)
      );
    });
  }, [employees, search, deptFilter]);

  const openEdit = (emp) => {
    setEditingMember(emp);
    setForm({
      first_name: emp.first_name || "",
      last_name: emp.last_name || "",
      email: emp.email || "",
      phone: emp.phone || "",
      job_title: emp.job_title || "",
      department: emp.department ? String(emp.department) : "",
    });
    setFormError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingMember) return;
    setSaving(true);
    setFormError("");
    try {
      await api.patch(`/employees/${editingMember.id}/`, {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        job_title: form.job_title.trim(),
        department: form.department ? Number(form.department) : null,
      });
      setToast({
        message: `Updated ${getFullName(editingMember)} successfully.`,
        type: "success",
      });
      setEditingMember(null);
      await loadData();
    } catch (err) {
      const data = err.response?.data;
      setFormError(
        data?.detail || (data ? JSON.stringify(data) : "Failed to save changes.")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Team Directory"
      subtitle="View team members and update details for non-admin accounts"
    >
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon stat-icon-indigo">
            <IconUsers size={20} />
          </div>
          <div>
            <div className="stat-label">Team Members</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-meta">Visible in directory</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-emerald">
            <IconUserCheck size={20} />
          </div>
          <div>
            <div className="stat-label">Active Members</div>
            <div className="stat-value">{stats.active}</div>
            <div className="stat-meta">Currently active</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-amber">
            <IconEdit size={20} />
          </div>
          <div>
            <div className="stat-label">Editable Records</div>
            <div className="stat-value">{stats.editable}</div>
            <div className="stat-meta">Admin accounts protected</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-rose">
            <IconBuilding size={20} />
          </div>
          <div>
            <div className="stat-label">Departments</div>
            <div className="stat-value">{stats.departments}</div>
            <div className="stat-meta">Across organization</div>
          </div>
        </div>
      </div>

      {/* Directory Card */}
      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <IconSearch size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search team by name, email, or job title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter by department"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-card">
            <div className="spinner" />
            <span>Loading team directory...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <IconUsers size={30} />
            <h3>No team members found</h3>
            <p>Adjust your search query or department filter.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Contact</th>
                  <th>Department</th>
                  <th>Job Title</th>
                  <th>Role</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <div className="user-cell">
                        <Avatar user={emp} size="sm" />
                        <div>
                          <div className="cell-primary">{getFullName(emp)}</div>
                          <div className="cell-secondary">@{emp.username}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="contact-stack">
                        <span className="contact-line">
                          <IconMail size={13} /> {emp.email || "—"}
                        </span>
                        <span className="contact-line muted-sm">
                          <IconPhone size={13} /> {emp.phone || "Not provided"}
                        </span>
                      </div>
                    </td>
                    <td>
                      {emp.department_name ? (
                        <span className="pill-neutral">{emp.department_name}</span>
                      ) : (
                        <span className="muted-sm">Unassigned</span>
                      )}
                    </td>
                    <td>{emp.job_title || "—"}</td>
                    <td>
                      <span className={`badge badge-${emp.role}`}>{emp.role}</span>
                    </td>
                    <td className="text-right">
                      {emp.role === "ADMIN" ? (
                        <span className="protected-pill" title="Admins can only be edited by Admins">
                          <IconLock size={12} /> Protected
                        </span>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(emp)}
                        >
                          <IconEdit size={14} />
                          <span>Edit</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Team Member Modal */}
      <Modal
        isOpen={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={
          editingMember
            ? `Edit Member: ${getFullName(editingMember)}`
            : "Edit Member"
        }
        subtitle="Managers can update profile, job title, and department details. Role and salary are Admin-only."
        maxWidth={540}
      >
        {formError && (
          <div className="alert alert-error">
            <IconAlertCircle size={16} />
            <span>{formError}</span>
          </div>
        )}
        <form onSubmit={handleSave}>
          <div className="form-grid-2">
            <div className="form-group">
              <label>First Name</label>
              <input
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Job Title</label>
              <input
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditingMember(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
