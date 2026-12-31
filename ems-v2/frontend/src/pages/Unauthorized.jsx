import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { IconLock, IconLogOut, IconArrowRight } from "../components/Icons";

export default function Unauthorized() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const homePath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "MANAGER"
      ? "/manager"
      : "/employee";

  const handleSwitchAccount = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="center-state-page">
      <div className="center-state-card">
        <div className="state-icon-circle">
          <IconLock size={28} />
        </div>
        <div className="state-code">403 &middot; ACCESS RESTRICTED</div>
        <h1>You don&apos;t have permission for this page</h1>
        <p>
          You are currently signed in as{" "}
          <span className={`badge badge-${user?.role}`}>{user?.role || "GUEST"}</span>.
          This area requires a different role level.
        </p>
        <div className="state-actions">
          <Link to={homePath} className="btn btn-primary">
            <span>Go to My Dashboard</span>
            <IconArrowRight size={15} />
          </Link>
          <button className="btn btn-secondary" onClick={handleSwitchAccount}>
            <IconLogOut size={15} />
            <span>Switch Account</span>
          </button>
        </div>
      </div>
    </div>
  );
}
