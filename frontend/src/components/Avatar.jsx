import React from "react";

const ROLE_GRADIENTS = {
  ADMIN: "linear-gradient(135deg, #ef4444, #b91c1c)",
  MANAGER: "linear-gradient(135deg, #f59e0b, #b45309)",
  EMPLOYEE: "linear-gradient(135deg, #10b981, #047857)",
};

export function getFullName(user) {
  if (!user) return "";
  const full = `${user.first_name || ""} ${user.last_name || ""}`.trim();
  return full || user.username || "User";
}

export function getInitials(user) {
  if (!user) return "?";
  const first = (user.first_name || "").trim();
  const last = (user.last_name || "").trim();
  if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
  if (first) return first.slice(0, 2).toUpperCase();
  return (user.username || "U").slice(0, 2).toUpperCase();
}

export default function Avatar({ user, size = "md" }) {
  const bg = ROLE_GRADIENTS[user?.role] || "linear-gradient(135deg, #6366f1, #4338ca)";
  return (
    <div
      className={`avatar avatar-${size}`}
      style={{ background: bg }}
      title={getFullName(user)}
    >
      {getInitials(user)}
    </div>
  );
}
