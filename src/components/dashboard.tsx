"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LayoutGrid, ShoppingBag, Package, Users, ChartNoAxesCombined, FileChartColumn, Settings2, ChevronDown, ChevronRight, Search, Bell, Plus, CalendarDays, Download, ArrowUpRight, Sparkles, CircleHelp, MoreHorizontal, Menu, X, Check, Command, PanelsTopLeft, LogOut } from "lucide-react";
import type { Dialog, Period, SalesData, View } from "@/lib/types";
import { exportOrders, filterOrders, money, periodLabel, shortDate } from "@/lib/utils";
import Overview from "./overview";
import { OrdersTable } from "./orders";
import { ProductsView, CustomersView } from "./catalog";
import { AnalyticsView, ReportsView, SettingsView } from "./secondary-views";
import DialogHost from "./dialogs";
import { Avatar } from "./ui";

const navigation = [
  { id: "overview" as View, label: "Overview", icon: LayoutGrid },
  { id: "orders" as View, label: "Orders", icon: ShoppingBag },
  { id: "products" as View, label: "Products", icon: Package },
  { id: "customers" as View, label: "Customers", icon: Users },
  { id: "analytics" as View, label: "Analytics", icon: ChartNoAxesCombined },
];
const tools = [{ id: "reports" as View, label: "Reports", icon: FileChartColumn }, { id: "settings" as View, label: "Settings", icon: Settings2 }];
const titles: Record<View, [string, string]> = {
  overview: ["Sales overview", "Here’s what’s happening with your business today."],
  orders: ["Orders", "Every sale, every detail. All in one place."],
  products: ["Products", "A great catalog is the start of a great business."],
  customers: ["Customers", "Get to know the people behind your sales."],
  analytics: ["Sales analytics", "Turn your numbers into your next big move."],
  reports: ["Reports", "The insights you need, ready when you are."],
  settings: ["Workspace settings", "Your business, your way. Make yourself at home."],
};

export default function Dashboard({ initialData }: { initialData: SalesData }) {
  const [data, setData] = useState(initialData);
  const [view, setView] = useState<View>("overview");
  const [period, setPeriod] = useState<Period>("month");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotifications, setReadNotifications] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [toast, setToast] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("view") as View | null;
    if (query && titles[query]) setView(query);
    try { setReadNotifications(JSON.parse(localStorage.getItem("salesly-read-notifications") ?? "[]")); } catch { /* Keep default notification state. */ }
    const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key === "k") { event.preventDefault(); searchRef.current?.focus(); setSearchOpen(true); } if (event.key === "Escape") { setSearchOpen(false); setDateOpen(false); setNotificationsOpen(false); } };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const notify = useCallback((message: string) => { setToast(message); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 4500); }, []);
  const navigate = useCallback((next: View) => { setView(next); setMobileOpen(false); setSearchOpen(false); setNotificationsOpen(false); if (next !== "orders") setOrderSearch(""); window.history.replaceState(null, "", next === "overview" ? "/" : `/?view=${next}`); }, []);
  const refresh = async () => { const response = await fetch("/api/sales", { cache: "no-store" }); if (!response.ok) throw new Error("Could not refresh your workspace."); setData(await response.json()); };
  const save = async (body: Record<string, unknown>, method = "POST") => { const response = await fetch("/api/sales", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Something went wrong."); await refresh(); };
  const remove = async (id: string) => { const response = await fetch(`/api/sales?id=${encodeURIComponent(id)}`, { method: "DELETE" }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not delete order."); await refresh(); };
  const markRead = (id?: string) => { const next = id ? [...new Set([...readNotifications, id])] : data.orders.slice(0, 4).map((o) => o.id); setReadNotifications(next); localStorage.setItem("salesly-read-notifications", JSON.stringify(next)); };
  const onProductSearch = (query: string) => { setOrderSearch(query); navigate("orders"); setSearch(""); };
  const orders = filterOrders(data.orders, period);
  const pending = data.orders.filter((o) => o.status === "Pending").length;
  const searchResults = search.trim() ? { orders: data.orders.filter((o) => `${o.id} ${data.customers.find((c) => c.id === o.customerId)?.name}`.toLowerCase().includes(search.toLowerCase())).slice(0, 3), customers: data.customers.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(search.toLowerCase())).slice(0, 2), products: data.products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 2) } : null;
  const unread = data.orders.slice(0, 4).filter((o) => !readNotifications.includes(o.id)).length;

  return <div className="app-shell">
    {mobileOpen && <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
      <button className="brand" onClick={() => navigate("overview")} aria-label="Salesly home"><span className="brand-mark"><svg viewBox="0 0 32 32" fill="none"><path d="M16 2L29 9.5V24L16 31V18L4 11V5L16 12V2Z" fill="currentColor" /><path d="M3 15L13 21V30L3 24V15Z" fill="currentColor" opacity=".65" /></svg></span><span>salesly<span className="brand-dot">.</span></span></button>
      <button className="workspace-switcher" onClick={() => navigate("settings")}><span className="workspace-avatar">{data.settings.workspace.slice(0, 1)}</span><span><strong>{data.settings.workspace}</strong><small>Your workspace</small></span><ChevronDown size={15} /></button>
      <div className="nav-section-label">WORKSPACE</div>
      <nav className="main-nav">{navigation.map((item) => <button className={view === item.id ? "active" : ""} key={item.id} onClick={() => navigate(item.id)}><item.icon size={19} strokeWidth={1.8} /><span>{item.label}</span>{item.id === "orders" && <span className="nav-badge">{pending}</span>}{view === item.id && <i className="nav-active-dot" />}</button>)}</nav>
      <div className="nav-section-label tools-label">TOOLS</div><nav className="main-nav">{tools.map((item) => <button className={view === item.id ? "active" : ""} key={item.id} onClick={() => navigate(item.id)}><item.icon size={19} strokeWidth={1.8} /><span>{item.label}</span>{view === item.id && <i className="nav-active-dot" />}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><span className="upgrade-spark"><Sparkles size={21} /></span><div className="upgrade-decoration" /><h3>{data.settings.plan === "Pro" ? "You’re growing with Pro" : "A little boost for your business"}</h3><p>{data.settings.plan === "Pro" ? "Your 14-day Pro trial is active. Make the most of it." : "Unlock powerful insights and grow with Salesly Pro."}</p><button onClick={() => setDialog({ type: "upgrade" })}>{data.settings.plan === "Pro" ? "Explore your plan" : "Explore Pro"}<ArrowUpRight size={15} /></button></div><button className="help-button" onClick={() => setDialog({ type: "help" })}><CircleHelp size={18} />Help & support<ArrowUpRight size={15} /></button><button className="sidebar-profile" onClick={() => navigate("settings")}><Avatar name={data.settings.name} src="https://i.pravatar.cc/80?img=11" size={35} /><span><strong>{data.settings.name}</strong><small>Workspace admin</small></span><MoreHorizontal size={19} /></button></div>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="breadcrumb"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21} /></button><PanelsTopLeft size={17} /><span>Workspace</span><ChevronRight size={13} /><strong>{[...navigation, ...tools].find((n) => n.id === view)?.label}</strong></div><div className="topbar-actions"><div className="global-search"><Search size={17} /><input ref={searchRef} aria-label="Search workspace" placeholder="Search anything..." value={search} onFocus={() => setSearchOpen(true)} onChange={(e) => { setSearch(e.target.value); setSearchOpen(true); }} onKeyDown={(e) => { if (e.key === "Enter" && search.trim()) { setOrderSearch(search); navigate("orders"); setSearchOpen(false); } }} /><kbd>⌘ K</kbd>{searchOpen && search && <div className="search-results"><div className="search-results-title">Search results</div>{searchResults?.orders.map((o) => <button key={o.id} onClick={() => { setDialog({ type: "order", order: o }); setSearchOpen(false); }}><ShoppingBag size={17} /><span><strong>#{o.id}</strong><small>{data.customers.find((c) => c.id === o.customerId)?.name}</small></span><span>{money(o.amount, data.settings.currency)}</span></button>)}{searchResults?.customers.map((c) => <button key={c.id} onClick={() => { setDialog({ type: "customer", customer: c }); setSearchOpen(false); }}><Users size={17} /><span><strong>{c.name}</strong><small>{c.email}</small></span></button>)}{searchResults?.products.map((p) => <button key={p.id} onClick={() => onProductSearch(p.name)}><Package size={17} /><span><strong>{p.name}</strong><small>{p.category}</small></span></button>)}{!searchResults?.orders.length && !searchResults?.customers.length && !searchResults?.products.length && <p className="search-empty">No results for “{search}”</p>}<div className="search-hint">Press Enter to search all orders</div></div>}</div><div className="notification-wrap"><button className={`icon-button notification-button ${notificationsOpen ? "active" : ""}`} aria-label="Notifications" onClick={() => { setNotificationsOpen(!notificationsOpen); setDateOpen(false); }}><Bell size={20} />{unread > 0 && <i />}</button>{notificationsOpen && <div className="notifications-popover"><div className="popover-heading"><h3>Notifications <span>{unread}</span></h3><button onClick={() => markRead()}>Mark all read</button></div>{data.orders.slice(0, 4).map((order) => { const customer = data.customers.find((c) => c.id === order.customerId); return <button className={`notification-item ${readNotifications.includes(order.id) ? "read" : ""}`} key={order.id} onClick={() => { markRead(order.id); setDialog({ type: "order", order }); setNotificationsOpen(false); }}><span className="notification-icon"><ShoppingBag size={17} /></span><span><strong>New order from {customer?.name.split(" ")[0]}</strong><p>#{order.id} · {money(order.amount, data.settings.currency)}</p><small>{shortDate(order.date)}</small></span>{!readNotifications.includes(order.id) && <i />}</button>; })}<button className="notification-footer" onClick={() => navigate("orders")}>View all orders <ArrowUpRight size={14} /></button></div>}</div><span className="topbar-divider" /><button className="topbar-profile" onClick={() => navigate("settings")} aria-label="Open profile settings"><Avatar name={data.settings.name} src="https://i.pravatar.cc/80?img=11" size={34} /><ChevronDown size={14} /></button></div></header>
      <main className="main-content"><div className="page-heading"><div><h1>{titles[view][0]}</h1><p>{titles[view][1]}</p></div><div className="page-actions">{view !== "settings" && <div className="date-picker"><button className={`button secondary date-button ${dateOpen ? "filter-active" : ""}`} onClick={() => { setDateOpen(!dateOpen); setNotificationsOpen(false); }}><CalendarDays size={16} /><span>{periodLabel(period)}</span><ChevronDown size={14} /></button>{dateOpen && <div className="date-menu"><span>Date range</span>{([{ id: "month", label: "This month" }, { id: "last-month", label: "Last month" }, { id: "week", label: "Last 7 days" }, { id: "year", label: "This year" }] as { id: Period; label: string }[]).map((option) => <button key={option.id} onClick={() => { setPeriod(option.id); setDateOpen(false); }}><span>{option.label}<small>{periodLabel(option.id)}</small></span>{period === option.id && <Check size={16} />}</button>)}</div>}</div>}{["overview", "orders", "analytics"].includes(view) && <button className="button secondary export-button" onClick={() => { exportOrders(orders, data); notify("Sales report exported successfully"); }}><Download size={16} /><span>Export</span></button>}{["overview", "orders"].includes(view) && <button className="button primary" onClick={() => setDialog({ type: "add-order" })}><Plus size={17} />Add sale</button>}{view === "products" && <button className="button primary" onClick={() => setDialog({ type: "add-product" })}><Plus size={17} />Add product</button>}{view === "customers" && <button className="button primary" onClick={() => setDialog({ type: "add-customer" })}><Plus size={17} />Add customer</button>}{view === "reports" && <button className="button primary" onClick={() => setDialog({ type: "report" })}><Plus size={17} />Create report</button>}</div></div>
        {view === "overview" && <Overview data={data} period={period} onView={navigate} onDialog={setDialog} />}
        {view === "orders" && <OrdersTable data={data} orders={orders} initialSearch={orderSearch} onDialog={setDialog} />}
        {view === "products" && <ProductsView data={data} period={period} onSearch={onProductSearch} />}
        {view === "customers" && <CustomersView data={data} period={period} onDialog={setDialog} />}
        {view === "analytics" && <AnalyticsView data={data} period={period} />}
        {view === "reports" && <ReportsView data={data} period={period} notify={notify} />}
        {view === "settings" && <SettingsView data={data} onSave={save} />}
      </main>
    </div>
    {(dateOpen || notificationsOpen || searchOpen) && <div className="popover-dismiss" onClick={() => { setDateOpen(false); setNotificationsOpen(false); setSearchOpen(false); }} />}
    <DialogHost dialog={dialog} data={data} period={period} onClose={() => setDialog(null)} onDialog={setDialog} onSave={save} onDelete={remove} notify={notify} />
    {toast && <div className="toast" role="status"><span><Check size={17} /></span><p>{toast}</p><button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={16} /></button></div>}
  </div>;
}
