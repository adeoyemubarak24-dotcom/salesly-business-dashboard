"use client";

import { useState } from "react";
import { Plus, Check, ShoppingBag, ArrowRight, Download, Mail, ChevronDown, Copy, Sparkles, ShieldCheck, Trash2, CalendarDays, CreditCard, Package, Users, LifeBuoy } from "lucide-react";
import type { Customer, Dialog, Order, OrderStatus, Period, SalesData } from "@/lib/types";
import { exportCSV, exportOrders, filterOrders, money, revenue, shortDate, topProducts } from "@/lib/utils";
import { Avatar, Modal, ProductImage, Select, StatusBadge } from "./ui";

type Props = { dialog: Dialog; data: SalesData; period: Period; onClose: () => void; onDialog: (dialog: Dialog) => void; onSave: (body: Record<string, unknown>, method?: string) => Promise<void>; onDelete: (id: string) => Promise<void>; notify: (message: string) => void };

export default function DialogHost(props: Props) {
  const { dialog, onClose } = props;
  if (!dialog) return null;
  switch (dialog.type) {
    case "add-order": return <AddOrderDialog {...props} customerId={dialog.customerId} productId={dialog.productId} />;
    case "order": return <OrderDialog {...props} order={dialog.order} />;
    case "add-product": return <AddProductDialog {...props} />;
    case "add-customer": return <AddCustomerDialog {...props} />;
    case "customer": return <CustomerDialog {...props} customer={dialog.customer} />;
    case "upgrade": return <UpgradeDialog {...props} />;
    case "help": return <HelpDialog onClose={onClose} notify={props.notify} />;
    case "report": return <ReportDialog {...props} />;
  }
}

function AddOrderDialog({ data, onClose, onSave, notify, customerId: initialCustomer, productId: initialProduct }: Props & { customerId?: string; productId?: string }) {
  const [customerId, setCustomer] = useState(initialCustomer ?? data.customers[0]?.id ?? "");
  const [productId, setProduct] = useState(initialProduct ?? data.products[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState("Completed");
  const [channel, setChannel] = useState("Online store");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const product = data.products.find((p) => p.id === productId);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setBusy(true); setError(""); try { await onSave({ kind: "order", customerId, productId, quantity, status, channel, date: `${date}T12:00:00` }); notify("New sale added successfully"); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Could not add sale."); } finally { setBusy(false); } };
  return <Modal title="Add a new sale" subtitle="Record a sale and keep your business up to date." onClose={onClose}><form onSubmit={submit}><div className="modal-body"><label>Customer<select required value={customerId} onChange={(e) => setCustomer(e.target.value)}>{data.customers.map((c) => <option value={c.id} key={c.id}>{c.name} — {c.email}</option>)}</select></label><label>Product<select required value={productId} onChange={(e) => setProduct(e.target.value)}>{data.products.map((p) => <option value={p.id} key={p.id}>{p.name} — {money(p.price, data.settings.currency)}</option>)}</select></label>{product && <div className="selected-product"><ProductImage src={product.image} name={product.name} color={product.color} /><div><strong>{product.name}</strong><small>{product.stock} units in stock</small></div><strong>{money(product.price, data.settings.currency)}</strong></div>}<div className="form-grid"><label>Quantity<input type="number" min="1" max={product?.stock ?? 1000} required value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} /></label><label>Sale date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>Completed</option><option>Pending</option></select></label><label>Sales channel<select value={channel} onChange={(e) => setChannel(e.target.value)}><option>Online store</option><option>Marketplace</option><option>Retail store</option></select></label></div><div className="order-total"><span>Order total</span><strong>{money((product?.price ?? 0) * quantity, data.settings.currency)}</strong></div>{error && <p className="form-error">{error}</p>}</div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}><Plus size={16} />{busy ? "Adding sale..." : "Add sale"}</button></div></form></Modal>;
}

function OrderDialog({ data, order, onClose, onSave, onDelete, notify }: Props & { order: Order }) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const customer = data.customers.find((c) => c.id === order.customerId);
  const product = data.products.find((p) => p.id === order.productId);
  const save = async () => { setBusy(true); try { await onSave({ id: order.id, status }, "PATCH"); notify("Order status updated"); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Could not update order."); } finally { setBusy(false); } };
  const remove = async () => { setBusy(true); try { await onDelete(order.id); notify("Order deleted"); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete order."); } finally { setBusy(false); } };
  return <Modal title={`Order #${order.id}`} subtitle={`Placed ${shortDate(order.date, true)} · ${order.channel}`} onClose={onClose}><div className="modal-body"><div className="order-detail-customer"><Avatar name={customer?.name ?? "Customer"} src={customer?.avatar} size={42} /><div><strong>{customer?.name}</strong><p>{customer?.email}</p></div><StatusBadge status={order.status} /></div><div className="order-product"><ProductImage src={product?.image ?? ""} name={product?.name ?? "Product"} color={product?.color} size={58} /><div><strong>{product?.name}</strong><p>Quantity: {order.quantity}</p></div><strong>{money(order.amount, data.settings.currency)}</strong></div><div className="order-detail-row"><span><CreditCard size={16} />Payment status</span><strong>{order.status === "Completed" ? "Paid" : order.status === "Refunded" ? "Refunded" : order.status === "Cancelled" ? "Cancelled" : "Awaiting payment"}</strong></div><div className="order-detail-row"><span><CalendarDays size={16} />Order date</span><strong>{shortDate(order.date, true)}</strong></div><label>Update order status<select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}><option>Completed</option><option>Pending</option><option>Refunded</option><option>Cancelled</option></select></label><div className="order-total"><span>Total amount</span><strong>{money(order.amount, data.settings.currency)}</strong></div>{error && <p className="form-error">{error}</p>}{confirmDelete && <div className="delete-confirm"><p>Delete this order? This action cannot be undone.</p><button className="button danger small" disabled={busy} onClick={remove}>Yes, delete order</button><button className="button secondary small" onClick={() => setConfirmDelete(false)}>Keep order</button></div>}</div><div className="modal-actions split"><button className="button text-danger" onClick={() => setConfirmDelete(true)}><Trash2 size={15} />Delete order</button><button className="button primary" disabled={busy || status === order.status} onClick={save}>{busy ? "Saving..." : "Save changes"}</button></div></Modal>;
}

function AddProductDialog({ data, onClose, onSave, notify }: Props) {
  const [form, setForm] = useState({ name: "", category: "Accessories", price: "", stock: "100", image: "" });
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { await onSave({ kind: "product", ...form, price: Number(form.price), stock: Number(form.stock) }); notify("Product added to your catalog"); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Could not add product."); } finally { setBusy(false); } };
  return <Modal title="Add a product" subtitle="Grow your catalog with something new." onClose={onClose}><form onSubmit={submit}><div className="modal-body"><label>Product name<input required placeholder="e.g. Everyday Canvas Tote" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option>Accessories</option><option>Electronics</option><option>Footwear</option><option>Home & Living</option><option>Clothing</option></select></label><div className="form-grid"><label>Price ({data.settings.currency})<input type="number" min="0.01" step="0.01" required placeholder="49.00" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label><label>Stock quantity<input type="number" min="0" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label></div><label>Image URL <span className="optional">(optional)</span><input type="url" placeholder="https://images.unsplash.com/..." value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /></label>{error && <p className="form-error">{error}</p>}</div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}><Plus size={16} />{busy ? "Adding..." : "Add product"}</button></div></form></Modal>;
}

function AddCustomerDialog({ onClose, onSave, notify }: Props) {
  const [form, setForm] = useState({ name: "", email: "", company: "" }); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); try { await onSave({ kind: "customer", ...form }); notify("Customer added successfully"); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Could not add customer."); } finally { setBusy(false); } };
  return <Modal title="Add a customer" subtitle="Start a new relationship with your business." onClose={onClose}><form onSubmit={submit}><div className="modal-body"><label>Full name<input required placeholder="e.g. Jordan Smith" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label>Email address<input type="email" required placeholder="jordan@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label><label>Company <span className="optional">(optional)</span><input placeholder="Company name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></label>{error && <p className="form-error">{error}</p>}</div><div className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}><Plus size={16} />{busy ? "Adding..." : "Add customer"}</button></div></form></Modal>;
}

function CustomerDialog({ data, customer, onClose, onDialog }: Props & { customer: Customer }) {
  const orders = data.orders.filter((o) => o.customerId === customer.id);
  return <Modal title="Customer profile" subtitle="A complete picture of your customer relationship." onClose={onClose}><div className="modal-body"><div className="customer-profile"><Avatar name={customer.name} src={customer.avatar} size={64} /><h3>{customer.name}</h3><p>{customer.email}</p><span>{customer.company || "Individual customer"}</span></div><div className="customer-profile-stats"><div><span>Total orders</span><strong>{orders.length}</strong></div><div><span>Lifetime value</span><strong>{money(revenue(orders), data.settings.currency)}</strong></div></div><h4 className="section-label">Recent orders</h4>{orders.slice(0, 4).map((order) => <button className="customer-order" key={order.id} onClick={() => onDialog({ type: "order", order })}><div><strong>#{order.id}</strong><small>{shortDate(order.date, true)}</small></div><StatusBadge status={order.status} /><strong>{money(order.amount, data.settings.currency)}</strong></button>)}{!orders.length && <p className="muted-text">No orders yet. Create their first sale below.</p>}</div><div className="modal-actions"><button className="button secondary" onClick={onClose}>Close</button><button className="button primary" onClick={() => onDialog({ type: "add-order", customerId: customer.id })}><Plus size={16} />Create order</button></div></Modal>;
}

function UpgradeDialog({ data, onClose, onSave, notify }: Props) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const upgrade = async () => { setBusy(true); try { await onSave({ kind: "settings", ...data.settings, plan: "Pro" }); notify("Your 14-day Pro trial is now active!"); onClose(); } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); } finally { setBusy(false); } };
  return <Modal title="A little boost for your business" subtitle="Unlock deeper insights and more room to grow." onClose={onClose}><div className="modal-body"><div className="upgrade-hero"><span><Sparkles size={30} /></span><h3>Salesly Pro</h3><p><strong>$19</strong> / month</p><small>14 days free. No credit card required.</small></div><ul className="feature-list">{["Unlimited orders and customers", "Advanced revenue analytics", "Custom reports and CSV exports", "Priority support for your team"].map((f) => <li key={f}><Check size={17} />{f}</li>)}</ul>{error && <p className="form-error">{error}</p>}</div><div className="modal-actions"><button className="button secondary" onClick={onClose}>Maybe later</button><button className="button primary" disabled={busy || data.settings.plan === "Pro"} onClick={upgrade}><Sparkles size={16} />{data.settings.plan === "Pro" ? "Pro trial active" : busy ? "Activating..." : "Start free trial"}</button></div></Modal>;
}

function HelpDialog({ onClose, notify }: { onClose: () => void; notify: (message: string) => void }) {
  const [open, setOpen] = useState(0);
  const faqs = [{ q: "How do I add a sale?", a: "Click Add sale at the top of your dashboard. Choose a customer and product, enter the quantity, and select a status. Your analytics update automatically." }, { q: "Can I export my sales data?", a: "Yes! Open Reports to download sales, customer, or product reports as CSV files. You can also export filtered orders from the Orders page." }, { q: "How do I update an order?", a: "Click any order to open its details. Choose a new status and click Save changes. You can also delete an order from this panel." }];
  return <Modal title="Here to help you grow" subtitle="A little guidance, whenever you need it." onClose={onClose}><div className="modal-body"><div className="help-intro"><LifeBuoy size={28} /><div><strong>Salesly support</strong><p>Find quick answers below or get in touch.</p></div></div><div className="faq-list">{faqs.map((faq, i) => <div key={faq.q}><button onClick={() => setOpen(open === i ? -1 : i)}>{faq.q}<ChevronDown size={16} className={open === i ? "rotated" : ""} /></button>{open === i && <p>{faq.a}</p>}</div>)}</div><div className="support-contact"><Mail size={18} /><span>support@salesly.app</span><button className="icon-button" aria-label="Copy support email" onClick={() => { navigator.clipboard?.writeText("support@salesly.app"); notify("Support email copied"); }}><Copy size={16} /></button></div></div><div className="modal-actions"><button className="button secondary" onClick={onClose}>Close</button><a className="button primary" href="mailto:support@salesly.app"><Mail size={16} />Email support</a></div></Modal>;
}

function ReportDialog({ data, period, onClose, notify }: Props) {
  const [type, setType] = useState("Sales report");
  const download = () => {
    if (type === "Sales report") exportOrders(filterOrders(data.orders, period), data);
    if (type === "Customer report") exportCSV("customer-report", data.customers.map((c) => ({ Name: c.name, Email: c.email, Company: c.company, Orders: data.orders.filter((o) => o.customerId === c.id).length })));
    if (type === "Product performance") exportCSV("product-report", topProducts(filterOrders(data.orders, period), data.products).map((p) => ({ Product: p.name, Category: p.category, Stock: p.stock, Sales: p.sales, Revenue: (p.revenue / 100).toFixed(2) })));
    notify(`${type} downloaded`); onClose();
  };
  return <Modal title="Create a report" subtitle="Take your business data wherever you need it." onClose={onClose}><div className="modal-body"><label>Report type<select value={type} onChange={(e) => setType(e.target.value)}><option>Sales report</option><option>Customer report</option><option>Product performance</option></select></label><div className="report-format"><FileFormat /><div><strong>CSV spreadsheet</strong><p>Compatible with Excel, Google Sheets, and Numbers.</p></div><Check size={19} /></div><p className="muted-text">Sales and product reports use your selected date range. Customer reports include all customers.</p></div><div className="modal-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" onClick={download}><Download size={16} />Download report</button></div></Modal>;
}

function FileFormat() { return <span className="file-icon"><Download size={22} /></span>; }
