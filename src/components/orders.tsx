"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, ArrowRight, MoreHorizontal, Download, ArrowUpDown, X } from "lucide-react";
import type { Dialog, Order, SalesData } from "@/lib/types";
import { exportOrders, money, shortDate } from "@/lib/utils";
import { Avatar, EmptyState, Select, StatusBadge } from "./ui";

export function OrdersTable({ data, orders, compact = false, initialSearch = "", onDialog, onView }: { data: SalesData; orders: Order[]; compact?: boolean; initialSearch?: string; onDialog: (dialog: Dialog) => void; onView?: () => void }) {
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState("All statuses");
  const [channel, setChannel] = useState("All channels");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [sortAsc, setSortAsc] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const pageSize = compact ? 5 : 10;
  useEffect(() => { setSearch(initialSearch); setPage(1); }, [initialSearch]);
  useEffect(() => { setPage(1); }, [status, channel, search]);
  const filtered = useMemo(() => orders.filter((order) => {
    const customer = data.customers.find((c) => c.id === order.customerId);
    const product = data.products.find((p) => p.id === order.productId);
    const matchesSearch = `${order.id} ${customer?.name} ${customer?.email} ${product?.name}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (status === "All statuses" || order.status === status) && (channel === "All channels" || order.channel === channel);
  }).sort((a, b) => sortAsc ? new Date(a.date).getTime() - new Date(b.date).getTime() : new Date(b.date).getTime() - new Date(a.date).getTime()), [orders, data, search, status, channel, sortAsc]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const allSelected = visible.length > 0 && visible.every((o) => selected.includes(o.id));
  const toggle = (id: string) => setSelected((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  const toggleAll = () => setSelected(allSelected ? selected.filter((id) => !visible.some((o) => o.id === id)) : [...new Set([...selected, ...visible.map((o) => o.id)])]);
  return <section className={`panel orders-panel ${compact ? "compact" : ""}`}>
    <div className="panel-heading"><div><h2>{compact ? "Recent orders" : "All orders"}<span className="count-badge">{orders.length.toLocaleString()}</span></h2><p>{compact ? "Keep track of your latest transactions" : "Manage and track all your customer orders"}</p></div>{compact ? <button className="text-button" onClick={onView}>View all <ArrowRight size={14} /></button> : <button className="button secondary small" onClick={() => exportOrders(selected.length ? filtered.filter((o) => selected.includes(o.id)) : filtered, data)}><Download size={15} />{selected.length ? `Export ${selected.length} selected` : "Export orders"}</button>}</div>
    {!compact && <div className="table-toolbar"><div className="table-search"><Search size={17} /><input placeholder="Search orders, customers..." value={search} onChange={(e) => setSearch(e.target.value)} />{search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={15} /></button>}</div><div className="table-filters"><Select value={status} onChange={setStatus} label="Filter by order status"><option>All statuses</option><option>Completed</option><option>Pending</option><option>Refunded</option><option>Cancelled</option></Select><button className={`button secondary small ${showFilters ? "filter-active" : ""}`} onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={15} />Filters{channel !== "All channels" && <i className="filter-dot" />}</button></div></div>}
    {showFilters && !compact && <div className="expanded-filters"><span>Sales channel</span><Select value={channel} onChange={setChannel} label="Filter by sales channel"><option>All channels</option><option>Online store</option><option>Marketplace</option><option>Retail store</option></Select><button className="text-button" onClick={() => { setChannel("All channels"); setStatus("All statuses"); setSearch(""); }}>Reset filters</button></div>}
    <div className="table-scroll"><table className="orders-table"><thead><tr><th className="checkbox-cell"><input type="checkbox" aria-label="Select all orders" checked={allSelected} onChange={toggleAll} /></th><th><button onClick={() => setSortAsc(!sortAsc)}>Order ID <ArrowUpDown size={12} /></button></th><th>Customer</th>{!compact && <th>Product</th>}<th>Status</th>{!compact && <th>Date</th>}<th className="amount-cell">Amount</th><th className="menu-cell" /></tr></thead><tbody>{visible.map((order) => { const customer = data.customers.find((c) => c.id === order.customerId); const product = data.products.find((p) => p.id === order.productId); return <tr key={order.id} className={selected.includes(order.id) ? "selected-row" : ""} onClick={() => onDialog({ type: "order", order })}><td className="checkbox-cell" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${order.id}`} checked={selected.includes(order.id)} onChange={() => toggle(order.id)} /></td><td><span className="order-id">#{order.id}</span></td><td><div className="customer-cell"><Avatar name={customer?.name ?? "Customer"} src={customer?.avatar} size={30} /><div><strong>{customer?.name ?? "Customer"}</strong>{!compact && <small>{customer?.email}</small>}</div></div></td>{!compact && <td className="product-cell">{product?.name}</td>}<td><StatusBadge status={order.status} /></td>{!compact && <td className="date-cell">{shortDate(order.date, true)}</td>}<td className="amount-cell"><strong>{money(order.amount, data.settings.currency)}</strong></td><td className="menu-cell"><button className="icon-button" aria-label={`Manage ${order.id}`} onClick={(e) => { e.stopPropagation(); onDialog({ type: "order", order }); }}><MoreHorizontal size={18} /></button></td></tr>; })}</tbody></table></div>
    {!visible.length && <EmptyState title="No orders found" description="Try another search or clear your filters." action={<button className="button secondary small" onClick={() => { setSearch(""); setStatus("All statuses"); setChannel("All channels"); }}>Clear filters</button>} />}
    <div className="table-footer"><span>{selected.length ? `${selected.length} selected` : `Showing ${filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–${Math.min(currentPage * pageSize, filtered.length)} of ${filtered.length.toLocaleString()} orders`}</span><div className="pagination"><button aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></button>{Array.from({ length: Math.min(3, pages) }, (_, i) => i + 1).map((n) => <button key={n} className={currentPage === n ? "active" : ""} onClick={() => setPage(n)}>{n}</button>)}{pages > 3 && <><span>…</span><button className={currentPage > 3 ? "active" : ""} onClick={() => setPage(pages)}>{currentPage > 3 ? currentPage : pages}</button></>}<button aria-label="Next page" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></button></div></div>
  </section>;
}
