import { useEffect, useId, useRef } from "react";
import Icon from "./icons.jsx";

export const STATUS = {
    active: { label: "Active", tone: "green" },
    invited: { label: "Invited", tone: "blue" },
    locked: { label: "Locked", tone: "orange" },
    disabled: { label: "Disabled", tone: "grey" },
    open: { label: "Open", tone: "green" },
    closed: { label: "Closed", tone: "grey" },
    unknown: { label: "No hours", tone: "orange" },
    error: { label: "Error", tone: "red" },
    warning: { label: "Warning", tone: "orange" },
    info: { label: "Info", tone: "blue" },
};

/** A rounded status label with a dot, as in the Back Office grids. */
export function Pill({ status, label, tone }) {
    const known = STATUS[status] ?? {};
    return (
        <span className={`pill pill-${tone ?? known.tone ?? "grey"}`}>
            <span className="pill-dot" aria-hidden="true" />
            {label ?? known.label ?? status}
        </span>
    );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : "");
export const formatDateTime = (value) => (value ? dateTimeFormat.format(new Date(value)) : "");

export function Field({ label, hint, error, children, className = "" }) {
    const id = useId();
    const child = typeof children === "function" ? children(id) : children;
    return (
        <div className={`field${error ? " field-error" : ""} ${className}`}>
            <label htmlFor={id}>{label}</label>
            {child}
            {error ? <p className="field-message">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
        </div>
    );
}

export function Modal({ title, onClose, children, width = 480 }) {
    const ref = useRef(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const previous = document.activeElement;
        ref.current?.querySelector("input, select, textarea, button:not(.modal-close)")?.focus();
        const onKey = (event) => event.key === "Escape" && closeRef.current();
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            previous?.focus?.();
        };
    }, []);
    return (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }} ref={ref}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
                        <Icon name="close" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export function Notice({ kind = "error", children, onClose }) {
    if (!children) return null;
    return (
        <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : "status"}>
            <span>{children}</span>
            {onClose && (
                <button type="button" className="notice-close" onClick={onClose} aria-label="Dismiss">
                    <Icon name="close" size={14} />
                </button>
            )}
        </div>
    );
}

/** A toolbar button: icon + label, optionally red. */
export function ToolButton({ icon, children, danger, ...props }) {
    return (
        <button type="button" className={`tool${danger ? " tool-danger" : ""}`} {...props}>
            {icon && <Icon name={icon} size={15} />}
            {children}
        </button>
    );
}

export function Toolbar({ children }) {
    return <div className="toolbar" role="toolbar">{children}</div>;
}

export const ToolSeparator = () => <span className="tool-separator" aria-hidden="true" />;

export function Tabs({ tabs, active, onChange }) {
    return (
        <div className="tabs" role="tablist">
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active === tab.id}
                    className={active === tab.id ? "tab tab-active" : "tab"}
                    onClick={() => onChange(tab.id)}
                >
                    {tab.label}
                    {tab.count ? <span className="tab-count">{tab.count}</span> : null}
                </button>
            ))}
        </div>
    );
}

export function Empty({ children, icon = "inbox" }) {
    return (
        <div className="empty">
            <Icon name={icon} size={22} />
            <span>{children}</span>
        </div>
    );
}

/** Downloads rows as a CSV file that Excel opens directly. */
export function exportCsv(filename, columns, rows) {
    const cell = (value) => {
        const text = String(value ?? "");
        return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const lines = [columns.map((c) => cell(c.label)).join(",")];
    for (const row of rows) lines.push(columns.map((c) => cell(c.value ? c.value(row) : row[c.key])).join(","));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
