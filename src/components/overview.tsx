"use client";

import { ArrowUpRight, DollarSign, ShoppingBag, Users, Wallet, ChevronRight, ArrowRight } from "lucide-react";
import type { Dialog, Period, SalesData, View } from "@/lib/types";
import { filterOrders, money, percentage, previousOrders, revenue, topProducts } from "@/lib/utils";
import { RevenueChart, ChannelChart, Sparkline } from "./charts";
import { OrdersTable } from "./orders";
import { ProductImage, Trend } from "./ui";

export function MetricCards({ data, period }: { data: SalesData; period: Period }) {
  const current = filterOrders(data.orders, period);
  const previous = previousOrders(data.orders, period);
  const total = revenue(current);
  const completed = current.filter((o) => o.status === "Completed").length;
  const prevCompleted = previous.filter((o) => o.status === "Completed").length;
  const average = completed ? total / completed : 0;
  const prevAverage = prevCompleted ? revenue(previous) / prevCompleted : 0;
  const customers = new Set(current.map((o) => o.customerId)).size;
  const prevCustomers = new Set(previous.map((o) => o.customerId)).size;
  const metrics = [
    { label: "Total revenue", value: money(total, data.settings.currency), change: percentage(total, revenue(previous)), icon: DollarSign, color: "#8252ed", bg: "#f1ebff" },
    { label: "Total orders", value: current.length.toLocaleString(), change: percentage(current.length, previous.length), icon: ShoppingBag, color: "#f49b46", bg: "#fff3e7" },
    { label: "Average order value", value: money(average, data.settings.currency), change: percentage(average, prevAverage), icon: Wallet, color: "#5687f3", bg: "#edf3ff" },
    { label: "Total customers", value: customers.toLocaleString(), change: percentage(customers, prevCustomers), icon: Users, color: "#39b58a", bg: "#e9f8f1" },
  ];
  return <div className="metrics-grid">{metrics.map((metric, i) => <section className="metric-card" key={metric.label}><div className="metric-label"><span>{metric.label}</span><span className="metric-icon" style={{ color: metric.color, background: metric.bg }}><metric.icon size={17} strokeWidth={1.8} /></span></div><div className="metric-value-row"><strong>{metric.value}</strong><Sparkline color={metric.color} variant={i} /></div><div className="metric-comparison"><Trend value={metric.change} /><span>vs. last period</span></div></section>)}</div>;
}

export default function Overview({ data, period, onView, onDialog }: { data: SalesData; period: Period; onView: (view: View) => void; onDialog: (dialog: Dialog) => void }) {
  const orders = filterOrders(data.orders, period);
  const products = topProducts(orders, data.products).slice(0, 4);
  return <div className="overview-content"><MetricCards data={data} period={period} /><div className="chart-grid"><RevenueChart orders={data.orders} period={period} currency={data.settings.currency} /><ChannelChart orders={orders} /></div><div className="bottom-grid"><OrdersTable data={data} orders={orders} compact onDialog={onDialog} onView={() => onView("orders")} /><section className="panel top-products"><div className="panel-heading"><div><h2>Top products</h2><p>Your best-selling products</p></div><button className="icon-button" onClick={() => onView("products")} aria-label="View all products"><ArrowUpRight size={18} /></button></div><div className="top-product-list">{products.map((product, i) => <button className="top-product" key={product.id} onClick={() => onView("products")}><span className="product-rank">{i + 1}</span><ProductImage src={product.image} name={product.name} color={product.color} /><span className="top-product-name"><strong>{product.name}</strong><small>{product.sales} sales</small></span><span className="top-product-revenue"><strong>{money(product.revenue, data.settings.currency, 0)}</strong><small><ArrowUpRight size={11} />{[12.8, 8.2, 6.4, 4.1][i]}%</small></span></button>)}</div><button className="panel-footer-link" onClick={() => onView("products")}>View all products <ArrowRight size={14} /></button></section></div><div className="dashboard-footnote"><span><i />All systems operational</span><span>Made for better business decisions. <span className="footnote-brand">salesly.</span></span></div></div>;
}
