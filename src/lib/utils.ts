
import type { Order, Period, Product, SalesData } from "./types";

export function money(amount: number, currency = "NGN", decimals = 2) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount / 100);
}

export function compactMoney(amount: number, currency = "NGN") {
  const symbol = "₦";
  const value = amount / 100;

  if (value >= 1000000) return `${symbol}${Number((value / 1000000).toFixed(1))}m`;
  if (value >= 1000) return `${symbol}${Number((value / 1000).toFixed(1))}k`;

  return `${symbol}${Number(value.toFixed(1))}`;
}

export function shortDate(date: string | Date, includeYear = false) {
  return new Date(date).toLocaleDateString("en-NG", { month: "short", day: "numeric", ...(includeYear ? { year: "numeric" } : {}) });
}

export function initials(name: string) { return name.split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase(); }

export function periodDates(period: Period) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  if (period === "last-month") { start.setMonth(start.getMonth() - 1); end.setDate(0); }
  if (period === "week") { start.setDate(now.getDate() - 6); end.setTime(now.getTime()); }
  if (period === "year") { start.setMonth(0, 1); end.setMonth(11, 31); }
  return { start, end };
}

export function periodLabel(period: Period) {
  const { start, end } = periodDates(period);
  return `${shortDate(start)} – ${shortDate(end, true)}`;
}

export function filterOrders(orders: Order[], period: Period) {
  const { start, end } = periodDates(period);
  return orders.filter((order) => new Date(order.date) >= start && new Date(order.date) <= end);
}

export function previousOrders(orders: Order[], period: Period) {
  const { start, end } = periodDates(period);
  const duration = end.getTime() - start.getTime();
  return orders.filter((order) => new Date(order.date).getTime() >= start.getTime() - duration && new Date(order.date) < start);
}

export function revenue(orders: Order[]) { return orders.filter((o) => o.status === "Completed").reduce((sum, o) => sum + o.amount, 0); }

export function percentage(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function topProducts(orders: Order[], products: Product[]) {
  return products.map((product) => {
    const sales = orders.filter((order) => order.productId === product.id && order.status === "Completed");
    return { ...product, sales: sales.reduce((sum, order) => sum + order.quantity, 0), revenue: revenue(sales) };
  }).sort((a, b) => b.revenue - a.revenue);
}

export function exportCSV(name: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((row) => headers.map((header) => escape(row[header] ?? "")).join(","))].join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; link.click();
  URL.revokeObjectURL(url);
}

export function exportOrders(orders: Order[], data: SalesData) {
  exportCSV("sales-report", orders.map((order) => ({
    "Order ID": order.id,
    Customer: data.customers.find((c) => c.id === order.customerId)?.name ?? "Customer",
    Product: data.products.find((p) => p.id === order.productId)?.name ?? "Product",
    Quantity: order.quantity,
    Amount: (order.amount / 100).toFixed(2),
    Currency: data.settings.currency,
    Status: order.status,
    Channel: order.channel,
    Date: shortDate(order.date, true),
  })));
}
