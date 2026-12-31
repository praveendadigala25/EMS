import React, { useEffect } from "react";
import { IconCheck, IconAlertCircle, IconX } from "./Icons";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3800);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div className={`toast ${isError ? "toast-error" : "toast-success"}`} role="status">
      <span className="toast-icon">
        {isError ? <IconAlertCircle size={16} /> : <IconCheck size={16} />}
      </span>
      <span className="toast-message">{toast.message}</span>
      <button className="toast-close" onClick={onClose} aria-label="Close notification">
        <IconX size={14} />
      </button>
    </div>
  );
}
