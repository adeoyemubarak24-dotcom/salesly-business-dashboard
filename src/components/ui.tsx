"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X, ChevronDown, Inbox, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { initials } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export function Avatar({ name, src, size = 34 }: { name: string; src?: string; size?: number }) {
  const colors = ["#eee8ff", "#e6f3ee", "#ffede3", "#e5edff", "#fce7f0"];
  const color = colors[name.charCodeAt(0) % colors.length];
  return <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.32 }}><span>{initials(name)}</span>{src && <img src={src} alt={name} onError={(e) => { e.currentTarget.style.display = "none"; }} />}</span>;
}

export function StatusBadge({ status }: { status: OrderStatus | string }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}><i />{status}</span>;
}

export function Select({ value, onChange, children, label, className = "" }: { value: string; onChange: (v: string) => void; children: ReactNode; label?: string; className?: string }) {
  return <div className={`select-wrap ${className}`}><select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select><ChevronDown size={14} /></div>;
}

export function Trend({ value, compact = false }: { value: number; compact?: boolean }) {
  const positive = value >= 0;
  return <span className={`trend ${positive ? "positive" : "negative"} ${compact ? "compact" : ""}`}>{positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{positive ? "+" : ""}{value.toFixed(1)}%</span>;
}

export function EmptyState({ title = "No results found", description = "Try a different search or adjust your filters.", action }: { title?: string; description?: string; action?: ReactNode }) {
  return <div className="empty-state"><span><Inbox size={28} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Modal({ title, subtitle, children, onClose, wide = false }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab" && ref.current) {
        const focusable = ref.current.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href]');
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", handler);
    const original = document.body.style.overflow; document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("input, button, select")?.focus();
    return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = original; };
  }, [onClose]);
  return <div className="modal-backdrop" onClick={onClose}><div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`modal ${wide ? "modal-wide" : ""}`} onClick={(e) => e.stopPropagation()}><div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20} /></button></div>{children}</div></div>;
}

export function ProductImage({ src, name, color = "#f3f1f7", size = 44 }: { src: string; name: string; color?: string; size?: number }) {
  return <span className="product-image" style={{ background: color, width: size, height: size }}><img src={src} alt={name} onError={(e) => { e.currentTarget.style.display = "none"; }} /></span>;
}
