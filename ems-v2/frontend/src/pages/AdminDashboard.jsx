import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import Avatar, { getFullName } from "../components/Avatar";
import Modal from "../components/Modal";
import Toast from "../components/Toast";
import {
  IconUsers,
  IconShield,
  IconBriefcase,
  IconBuilding,
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconAlertCircle,
} from "../components/Icons";

const EMPTY_EMP_FORM = {
  username: "",
  email: "",
  password: "",
  first_name: "",
  last_name: "",
  role: "EMPLOYEE",
  department: "",
  job_title: "",
  phone: "",
  salary: "",
  hire_date: "",
  is_active: true,
};

const EMPTY_DEPT_FORM = {
  name: "",
  description: "",
};

function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(num);
}

function formatApiError(err, fallback) {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (data.detail) return Array.isArray(data.detail) ? data.detail[0] : data.detail;
  const entries = Object.entries(data)
    .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(" ") : val}`)
    .join(" | ");
  return entries || fallback;
}

export default function AdminDashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  const tabParam = new URLSearchParams(location.search).get("tab");
  const activeTab =
    tabParam === "employees" || tabParam === "departments" ? tabParam : "overview";

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");

  // Employee Modal
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState(EMPTY_EMP_FORM);
  const [empFormError, setEmpFormError] = useState("");
  const [savingEmp, setSavingEmp] = useState(false);

  // Department Modal
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState(EMPTY_DEPT_FORM);
  const [deptFormError, setDeptFormError] = useState("");
  const [savingDept, setSavingDept] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: "employee" | "department", item }
  const [deleting, setDeleting] = useState(false);

  const showToast = (message, type = "success") => setToast({ message, type });

  const loadData = async () => {
    try {
      const [empRes, deptRes] = await Promise.all([
        api.get("/employees/"),
        api.get("/departments/"),
      ]);
      setEmployees(empRes.data);
      setDepartments(deptRes.data);
    } catch (err) {
      showToast(formatApiError(err, "Failed to load dashboard data."), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const total = employees.length;
    const admins = employees.filter((e) => e.role === "ADMIN").length;
    const managers = employees.filter((e) => e.role === "MANAGER").length;
    const staff = employees.filter((e) => e.role === "EMPLOYEE").length;
    const active = employees.filter((e) => e.is_active).length;
    return { total, admins, managers, staff, active, departments: departments.length };
  }, [employees, departments]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (roleFilter !== "ALL" && emp.role !== roleFilter) return false;
      if (deptFilter !== "ALL" && String(emp.department || "") !== deptFilter) return false;
      if (!q) return true;
      return (
        emp.username?.toLowerCase().includes(q) ||
        emp.email?.toLowerCase().includes(q) ||
        emp.first_name?.toLowerCase().includes(q) ||
        emp.last_name?.toLowerCase().includes(q) ||
        emp.job_title?.toLowerCase().includes(q) ||
        emp.department_name?.toLowerCase().includes(q)
      );
    });
  }, [employees, search, roleFilter, deptFilter]);

  const openTab = (tab) => {
    if (tab === "overview") navigate("/admin");
    else navigate(`/admin?tab=${tab}`);
  };

  const openCreateEmployee = () => {
    setEditingEmp(null);
    setEmpForm(EMPTY_EMP_FORM);
    setEmpFormError("");
    setEmpModalOpen(true);
  };

  const openEditEmployee = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      username: emp.username || "",
      email: emp.email || "",
      password: "",
      first_name: emp.first_name || "",
      last_name: emp.last_name || "",
      role: emp.role || "EMPLOYEE",
      department: emp.department ? String(emp.department) : "",
      job_title: emp.job_title || "",
      phone: emp.phone || "",
      salary: emp.salary !== null && emp.salary !== undefined ? String(emp.salary) : "",
      hire_date: emp.hire_date || "",
      is_active: emp.is_active !== false,
    });
    setEmpFormError("");
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setEmpFormError("");
    setSavingEmp(true);

    try {
      const payload = {
        username: empForm.username.trim(),
        email: empForm.email.trim(),
        first_name: empForm.first_name.trim(),
        last_name: empForm.last_name.trim(),
        role: empForm.role,
        department: empForm.department ? Number(empForm.department) : null,
        job_title: empForm.job_title.trim(),
        phone: empForm.phone.trim(),
        salary: empForm.salary === "" ? null : empForm.salary,
        hire_date: empForm.hire_date || null,
        is_active: empForm.is_active,
      };
      if (empForm.password) {
        payload.password = empForm.password;
      }

      if (editingEmp) {
        await api.patch(`/employees/${editingEmp.id}/`, payload);
        showToast(`Updated ${payload.username} successfully.`);
      } else {
        await api.post("/employees/", payload);
        showToast(`Created ${payload.username} successfully.`);
      }
      setEmpModalOpen(false);
      await loadData();
    } catch (err) {
      setEmpFormError(formatApiError(err, "Could not save employee record."));
    } finally {
      setSavingEmp(false);
    }
  };

  const handleQuickRoleChange = async (emp, newRole) => {
    try {
      await api.patch(`/employees/${emp.id}/`, { role: newRole });
      showToast(`Changed ${emp.username}'s role to ${newRole}.`);
      await loadData();
    } catch (err) {
      showToast(formatApiError(err, "Failed to update role."), "error");
    }
  };

  const openCreateDept = () => {
    setEditingDept(null);
    setDeptForm(EMPTY_DEPT_FORM);
    setDeptFormError("");
    setDeptModalOpen(true);
  };

  const openEditDept = (dept) => {
    setEditingDept(dept);
    setDeptForm({ name: dept.name || "", description: dept.description || "" });
    setDeptFormError("");
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    setDeptFormError("");
    setSavingDept(true);
    try {
      const payload = {
        name: deptForm.name.trim(),
        description: deptForm.description.trim(),
      };
      if (editingDept) {
        await api.patch(`/departments/${editingDept.id}/`, payload);
        showToast(`Updated department "${payload.name}".`);
      } else {
        await api.post("/departments/", payload);
        showToast(`Added department "${payload.name}".`);
      }
      setDeptModalOpen(false);
      await loadData();
    } catch (err) {
      setDeptFormError(formatApiError(err, "Could not save department."));
    } finally {
      setSavingDept(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "employee") {
        await api.delete(`/employees/${deleteTarget.item.id}/`);
        showToast(`Removed employee "${deleteTarget.item.username}".`);
      } else {
        await api.delete(`/departments/${deleteTarget.item.id}/`);
        showToast(`Deleted department "${deleteTarget.item.name}".`);
      }
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(formatApiError(err, "Delete action failed."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const pct = (count) => (stats.total ? Math.round((count / stats.total) * 100) : 0);

  return (
    <DashboardLayout
      title={
        activeTab === "employees"
          ? "Employees"
          : activeTab === "departments"
          ? "Departments"
          : "Admin Overview"
      }
      subtitle={
        activeTab === "employees"
          ? "Manage accounts, roles, departments, and salaries"
          : activeTab === "departments"
          ? "Organize teams and view headcount per department"
          : "Organization snapshot and quick RBAC controls"
      }
      actions={
        activeTab === "departments" ? (
          <button className="btn btn-primary" onClick={openCreateDept}>
            <IconPlus size={16} />
            <span>Add Department</span>
          </button>
        ) : (
          <button className="btn btn-primary" onClick={openCreateEmployee}>
            <IconPlus size={16} />
            <span>Add Employee</span>
          </button>
        )
      }
    >
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* In-page Tab Switcher */}
      <div className="tabs-bar">
        <button
          className={`tab-btn ${activeTab === "overview" ? "tab-btn-active" : ""}`}
          onClick={() => openTab("overview")}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === "employees" ? "tab-btn-active" : ""}`}
          onClick={() => openTab("employees")}
        >
          Employees ({stats.total})
        </button>
        <button
          className={`tab-btn ${activeTab === "departments" ? "tab-btn-active" : ""}`}
          onClick={() => openTab("departments")}
        >
          Departments ({stats.departments})
        </button>
      </div>

      {/* KPI Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon stat-icon-indigo">
            <IconUsers size={20} />
          </div>
          <div>
            <div className="stat-label">Total Employees</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-meta">{stats.active} active accounts</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-rose">
            <IconShield size={20} />
          </div>
          <div>
            <div className="stat-label">Admins</div>
            <div className="stat-value">{stats.admins}</div>
            <div className="stat-meta">Full system access</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-amber">
            <IconBriefcase size={20} />
          </div>
          <div>
            <div className="stat-label">Managers</div>
            <div className="stat-value">{stats.managers}</div>
            <div className="stat-meta">Team directory editors</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-icon-emerald">
            <IconBuilding size={20} />
          </div>
          <div>
            <div className="stat-label">Departments</div>
            <div className="stat-value">{stats.departments}</div>
            <div className="stat-meta">{stats.staff} staff employees</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card loading-card">
          <div className="spinner" />
          <span>Loading organization records...</span>
        </div>
      ) : activeTab === "overview" ? (
        <>
          <div className="two-col-grid">
            {/* Role Distribution */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Role Distribution</h2>
                <span className="muted-sm">{stats.total} total</span>
              </div>
              <div className="breakdown-list">
                <div className="breakdown-item">
                  <div className="breakdown-row">
                    <span>Admins</span>
                    <strong>
                      {stats.admins} ({pct(stats.admins)}%)
                    </strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill progress-admin"
                      style={{ width: `${pct(stats.admins)}%` }}
                    />
                  </div>
                </div>
                <div className="breakdown-item">
                  <div className="breakdown-row">
                    <span>Managers</span>
                    <strong>
                      {stats.managers} ({pct(stats.managers)}%)
                    </strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill progress-manager"
                      style={{ width: `${pct(stats.managers)}%` }}
                    />
                  </div>
                </div>
                <div className="breakdown-item">
                  <div className="breakdown-row">
                    <span>Employees</span>
                    <strong>
                      {stats.staff} ({pct(stats.staff)}%)
                    </strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill progress-employee"
                      style={{ width: `${pct(stats.staff)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Department Headcount */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Department Headcount</h2>
                <button
                  className="btn-link"
                  onClick={() => openTab("departments")}
                >
                  Manage
                </button>
              </div>
              {departments.length === 0 ? (
                <p className="muted-sm">No departments added yet.</p>
              ) : (
                <div className="dept-mini-list">
                  {departments.map((d) => (
                    <div key={d.id} className="dept-mini-row">
                      <span className="dept-mini-name">{d.name}</span>
                      <span className="pill-neutral">
                        {d.employee_count || 0} member{d.employee_count === 1 ? "" : "s"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Directory Preview */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">People Directory</h2>
              <button
                className="btn-link"
                onClick={() => openTab("employees")}
              >
                View all &amp; filter
              </button>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Job Title</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.slice(0, 6).map((emp) => (
                    <tr key={emp.id}>
                      <td>
                        <div className="user-cell">
                          <Avatar user={emp} size="sm" />
                          <div>
                            <div className="cell-primary">{getFullName(emp)}</div>
                            <div className="cell-secondary">{emp.email}</div>
                          </div>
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
                      <td>
                        <span
                          className={`status-pill ${
                            emp.is_active ? "status-active" : "status-inactive"
                          }`}
                        >
                          {emp.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="row-actions">
                          <button
                            className="icon-btn"
                            title="Edit employee"
                            onClick={() => openEditEmployee(emp)}
                          >
                            <IconEdit size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : activeTab === "employees" ? (
        <div className="card">
          <div className="toolbar">
            <div className="search-box">
              <IconSearch size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search name, username, email, or title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
              >
                <option value="ALL">All Roles</option>
                <option value="ADMIN">Admin</option>
                <option value="MANAGER">Manager</option>
                <option value="EMPLOYEE">Employee</option>
              </select>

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

          {filteredEmployees.length === 0 ? (
            <div className="empty-state">
              <IconUsers size={30} />
              <h3>No matching employees</h3>
              <p>Try clearing your search or adjusting the role/department filters.</p>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSearch("");
                  setRoleFilter("ALL");
                  setDeptFilter("ALL");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Job Title</th>
                    <th>Salary</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id}>
                      <td>
                        <div className="user-cell">
                          <Avatar user={emp} size="sm" />
                          <div>
                            <div className="cell-primary">{getFullName(emp)}</div>
                            <div className="cell-secondary">
                              @{emp.username} &middot; {emp.email}
                            </div>
                          </div>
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
                      <td className="tabular-nums">{formatCurrency(emp.salary)}</td>
                      <td>
                        <select
                          className={`inline-role-select inline-role-${emp.role}`}
                          value={emp.role}
                          onChange={(e) => handleQuickRoleChange(emp, e.target.value)}
                          aria-label={`Change role for ${emp.username}`}
                        >
                          <option value="EMPLOYEE">EMPLOYEE</option>
                          <option value="MANAGER">MANAGER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            emp.is_active ? "status-active" : "status-inactive"
                          }`}
                        >
                          {emp.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="row-actions">
                          <button
                            className="icon-btn"
                            title="Edit employee"
                            onClick={() => openEditEmployee(emp)}
                          >
                            <IconEdit size={15} />
                          </button>
                          <button
                            className="icon-btn icon-btn-danger"
                            title="Delete employee"
                            onClick={() =>
                              setDeleteTarget({ type: "employee", item: emp })
                            }
                          >
                            <IconTrash size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Departments Tab */
        <div className="dept-cards-grid">
          {departments.map((dept) => (
            <div key={dept.id} className="card dept-card">
              <div className="dept-card-top">
                <div className="stat-icon stat-icon-indigo">
                  <IconBuilding size={18} />
                </div>
                <div className="row-actions">
                  <button
                    className="icon-btn"
                    title="Edit department"
                    onClick={() => openEditDept(dept)}
                  >
                    <IconEdit size={15} />
                  </button>
                  <button
                    className="icon-btn icon-btn-danger"
                    title="Delete department"
                    onClick={() =>
                      setDeleteTarget({ type: "department", item: dept })
                    }
                  >
                    <IconTrash size={15} />
                  </button>
                </div>
              </div>
              <h3 className="dept-card-title">{dept.name}</h3>
              <p className="dept-card-desc">
                {dept.description || "No description provided yet."}
              </p>
              <div className="dept-card-footer">
                <span className="pill-neutral">
                  {dept.employee_count || 0} employee{dept.employee_count === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          ))}

          <button className="dept-add-card" onClick={openCreateDept}>
            <IconPlus size={22} />
            <span>Add New Department</span>
          </button>
        </div>
      )}

      {/* Add / Edit Employee Modal */}
      <Modal
        isOpen={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title={editingEmp ? `Edit Employee: @${editingEmp.username}` : "Add New Employee"}
        subtitle={
          editingEmp
            ? "Update role assignment, department, or profile fields."
            : "Create a new account and assign its RBAC role."
        }
        maxWidth={640}
      >
        {empFormError && (
          <div className="alert alert-error">
            <IconAlertCircle size={16} />
            <span>{empFormError}</span>
          </div>
        )}
        <form onSubmit={handleSaveEmployee}>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Username *</label>
              <input
                value={empForm.username}
                onChange={(e) => setEmpForm({ ...empForm, username: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                value={empForm.email}
                onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>First Name</label>
              <input
                value={empForm.first_name}
                onChange={(e) => setEmpForm({ ...empForm, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input
                value={empForm.last_name}
                onChange={(e) => setEmpForm({ ...empForm, last_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>
                {editingEmp ? "New Password (leave blank to keep)" : "Password (min 6 chars) *"}
              </label>
              <input
                type="password"
                minLength={6}
                value={empForm.password}
                onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                required={!editingEmp}
              />
            </div>
            <div className="form-group">
              <label>Role *</label>
              <select
                value={empForm.role}
                onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
              >
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Department</label>
              <select
                value={empForm.department}
                onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Job Title</label>
              <input
                placeholder="e.g. Software Engineer"
                value={empForm.job_title}
                onChange={(e) => setEmpForm({ ...empForm, job_title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                placeholder="e.g. +1 555-0100"
                value={empForm.phone}
                onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Annual Salary (USD)</label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 75000"
                value={empForm.salary}
                onChange={(e) => setEmpForm({ ...empForm, salary: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Hire Date</label>
              <input
                type="date"
                value={empForm.hire_date}
                onChange={(e) => setEmpForm({ ...empForm, hire_date: e.target.value })}
              />
            </div>
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={empForm.is_active}
                  onChange={(e) => setEmpForm({ ...empForm, is_active: e.target.checked })}
                />
                <span>Account is Active</span>
              </label>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEmpModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingEmp}>
              {savingEmp ? "Saving..." : editingEmp ? "Save Changes" : "Create Employee"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Department Modal */}
      <Modal
        isOpen={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        title={editingDept ? "Edit Department" : "Add Department"}
        subtitle="Departments help organize teams and filter employees."
        maxWidth={460}
      >
        {deptFormError && (
          <div className="alert alert-error">
            <IconAlertCircle size={16} />
            <span>{deptFormError}</span>
          </div>
        )}
        <form onSubmit={handleSaveDept}>
          <div className="form-group">
            <label>Department Name *</label>
            <input
              placeholder="e.g. Marketing"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              rows={3}
              placeholder="Short summary of what this team handles..."
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
            />
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDeptModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingDept}>
              {savingDept ? "Saving..." : editingDept ? "Save Changes" : "Add Department"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteTarget?.type === "employee"
            ? "Delete Employee Account"
            : "Delete Department"
        }
        maxWidth={440}
      >
        <p className="confirm-text">
          Are you sure you want to permanently remove{" "}
          <strong>
            {deleteTarget?.type === "employee"
              ? getFullName(deleteTarget.item)
              : deleteTarget?.item?.name}
          </strong>
          ?
          {deleteTarget?.type === "department"
            ? " Employees assigned to this department will become Unassigned."
            : " This action cannot be undone."}
        </p>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
