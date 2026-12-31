import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar, { getFullName } from "./Avatar";
import {
  IconLayoutDashboard,
  IconUsers,
  IconBuilding,
  IconBriefcase,
  IconUser,
  IconLogOut,
  IconMenu,
  IconX,
  IconShield,
} from "./Icons";

function buildNavItems(role) {
  if (role === "ADMIN") {
    return [
      { section: "Management", items: [
        { label: "Overview", to: "/admin", match: (loc) => loc.pathname === "/admin" && !loc.search, icon: IconLayoutDashboard },
        { label: "Employees", to: "/admin?tab=employees", match: (loc) => loc.pathname === "/admin" && loc.search === "?tab=employees", icon: IconUsers },
        { label: "Departments", to: "/admin?tab=departments", match: (loc) => loc.pathname === "/admin" && loc.search === "?tab=departments", icon: IconBuilding },
      ]},
      { section: "Views", items: [
        { label: "Manager View", to: "/manager", match: (loc) => loc.pathname === "/manager", icon: IconBriefcase },
        { label: "My Profile", to: "/employee", match: (loc) => loc.pathname === "/employee", icon: IconUser },
      ]},
    ];
  }
  if (role === "MANAGER") {
    return [
      { section: "Workspace", items: [
        { label: "Team Directory", to: "/manager", match: (loc) => loc.pathname === "/manager", icon: IconUsers },
        { label: "My Profile", to: "/employee", match: (loc) => loc.pathname === "/employee", icon: IconUser },
      ]},
    ];
  }
  return [
    { section: "Workspace", items: [
      { label: "My Profile", to: "/employee", match: (loc) => loc.pathname === "/employee", icon: IconUser },
    ]},
  ];
}

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navGroups = buildNavItems(user?.role);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="app-shell">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <Link to="/" className="brand-link" onClick={() => setSidebarOpen(false)}>
            <div className="brand-mark">
              <IconShield size={20} />
            </div>
            <div>
              <div className="brand-name">EMS Portal</div>
              <div className="brand-tag">Workforce RBAC</div>
            </div>
          </Link>
          <button
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <IconX size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.section} className="nav-group">
              <div className="nav-section-label">{group.section}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.match(location);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`nav-item ${active ? "nav-item-active" : ""}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar user={user} size="sm" />
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{getFullName(user)}</div>
              <div className="sidebar-user-role">
                <span className={`role-dot role-dot-${user?.role}`} />
                {user?.role}
              </div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <IconLogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <IconMenu size={20} />
            </button>
            <div>
              <h1 className="topbar-title">{title}</h1>
              {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="topbar-right">
            <span className="topbar-date">{today}</span>
            <span className={`badge badge-${user?.role}`}>{user?.role}</span>
            {actions}
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
