"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, MoreHorizontal } from "lucide-react";
import type { Order, Period } from "@/lib/types";
import { compactMoney, filterOrders, money, periodDates, revenue, shortDate } from "@/lib/utils";

function smoothPath(points: [number, number][]) {
  if (!points.length) return "";
  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]; const [x1, y1] = points[i];
    const mid = (x0 + x1) / 2;
    path += ` C ${mid} ${y0}, ${mid} ${y1}, ${x1} ${y1}`;
  }
  return path;
}

export function Sparkline({ color = "#7955ed", variant = 0 }: { color?: string; variant?: number }) {
  const id = useId().replaceAll(":", "");
  const sets = [[26, 25, 29, 18, 21, 13, 17, 8, 12, 3], [29, 22, 25, 18, 21, 10, 14, 7, 11, 3], [27, 25, 28, 19, 21, 14, 17, 8, 11, 5], [27, 21, 25, 17, 20, 12, 16, 8, 11, 5]];
  const points = sets[variant % 4].map((y, i) => [i * 9 + 2, y] as [number, number]);
  const path = smoothPath(points);
  return <svg className="sparkline" viewBox="0 0 86 38" aria-hidden="true"><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".18" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs><path d={`${path} L 83 38 L 2 38 Z`} fill={`url(#${id})`} /><path d={path} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" /></svg>;
}

export function RevenueChart({ orders, period, currency = "USD", expanded = false }: { orders: Order[]; period: Period; currency?: string; expanded?: boolean }) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hover, setHover] = useState<number | null>(null);
  const [compare, setCompare] = useState(true);
  const id = useId().replaceAll(":", "");
  const series = useMemo(() => {
    const { start, end } = periodDates(period);
    const actualEnd = end > new Date() ? new Date() : end;
    const duration = Math.max(actualEnd.getTime() - start.getTime(), 86400000);
    const active = filterOrders(orders, period);
    return Array.from({ length: 12 }, (_, i) => {
      const from = start.getTime() + duration * i / 12;
      const to = start.getTime() + duration * (i + 1) / 12;
      const bucket = active.filter((o) => new Date(o.date).getTime() >= from && new Date(o.date).getTime() < to);
      const previous = orders.filter((o) => new Date(o.date).getTime() >= from - duration && new Date(o.date).getTime() < to - duration);
      return { date: new Date(from), value: metric === "revenue" ? revenue(bucket) : bucket.length, previous: metric === "revenue" ? revenue(previous) : previous.length };
    });
  }, [orders, period, metric]);
  const max = Math.max(...series.map((s) => Math.max(s.value, s.previous)), metric === "revenue" ? 100000 : 20);
  const ceiling = Math.ceil(max / (metric === "revenue" ? 400000 : 40)) * (metric === "revenue" ? 400000 : 40);
  const left = 52, right = 720, top = 15, bottom = 180;
  const points = series.map((s, i) => [left + (right - left) * i / 11, bottom - (s.value / ceiling) * (bottom - top)] as [number, number]);
  const previousPoints = series.map((s, i) => [left + (right - left) * i / 11, bottom - (s.previous / ceiling) * (bottom - top)] as [number, number]);
  const path = smoothPath(points);
  const active = hover ?? 7;
  return <section className={`panel revenue-panel ${expanded ? "expanded" : ""}`}>
    <div className="panel-heading"><div><h2>Revenue overview <span className="info-dot" title="Completed sales, grouped across the selected period">i</span></h2><p>A closer look at your sales performance</p></div><div className="chart-tabs"><button className={metric === "revenue" ? "active" : ""} onClick={() => setMetric("revenue")}>Revenue</button><button className={metric === "orders" ? "active" : ""} onClick={() => setMetric("orders")}>Orders</button></div></div>
    <div className="chart-legend"><button onClick={() => setCompare(!compare)} className={!compare ? "muted" : ""}><i className="legend-dot purple" />This period</button><button onClick={() => setCompare(!compare)} className={!compare ? "muted" : ""}><i className="legend-dot pale" />Previous period</button><span className="chart-period">{period === "year" ? "Yearly" : period === "week" ? "Weekly" : "Monthly"}<ChevronDown size={13} /></span></div>
    <div className="revenue-chart" onMouseLeave={() => setHover(null)}>
      <svg viewBox="0 0 740 215" preserveAspectRatio="none" role="img" aria-label={`${metric === "revenue" ? "Revenue" : "Orders"} chart for the selected period`}>
        <defs><linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b63f5" stopOpacity=".20" /><stop offset="100%" stopColor="#8b63f5" stopOpacity=".015" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map((i) => { const y = top + (bottom - top) * i / 4; return <g key={i}><line x1={left} y1={y} x2={right} y2={y} stroke="#eeedf3" strokeDasharray="4 4" /><text x={left - 12} y={y + 4} textAnchor="end" className="chart-axis">{metric === "revenue" ? compactMoney(ceiling * (1 - i / 4), currency) : Math.round(ceiling * (1 - i / 4))}</text></g>; })}
        <path d={`${path} L ${right} ${bottom} L ${left} ${bottom} Z`} fill={`url(#area-${id})`} />
        {compare && <path d={smoothPath(previousPoints)} stroke="#c8b9f6" strokeWidth="2" strokeDasharray="5 5" fill="none" />}
        <path d={path} stroke="#8252ed" strokeWidth="3" fill="none" strokeLinecap="round" />
        {series.map((s, i) => (i % 2 === 0 || i === 11) && <text key={i} x={points[i][0]} y={205} textAnchor="middle" className="chart-axis">{shortDate(s.date)}</text>)}
        <line x1={points[active][0]} y1={top} x2={points[active][0]} y2={bottom} stroke="#cfc1f3" strokeDasharray="4 4" />
        <circle cx={points[active][0]} cy={points[active][1]} r="5" fill="#8252ed" stroke="white" strokeWidth="3" />
        {points.map((p, i) => <rect key={i} x={p[0] - 28} y={0} width={56} height={bottom} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />)}
      </svg>
      <div className="chart-tooltip" style={{ left: `${Math.min(82, Math.max(14, points[active][0] / 740 * 100))}%`, top: `${Math.max(2, points[active][1] / 215 * 100 - 30)}%` }}><span>{shortDate(series[active].date, true)}</span><strong><i />{metric === "revenue" ? money(series[active].value, currency) : `${series[active].value} orders`}</strong></div>
    </div>
  </section>;
}

export function ChannelChart({ orders }: { orders: Order[] }) {
  const [showDetails, setShowDetails] = useState(false);
  const channels = ["Online store", "Marketplace", "Retail store"];
  const colors = ["#8252ed", "#b89bf6", "#e4d8fc"];
  const counts = channels.map((channel) => orders.filter((o) => o.channel === channel).length);
  const total = counts.reduce((a, b) => a + b, 0);
  let offset = 0;
  return <section className="panel channel-panel"><div className="panel-heading"><div><h2>Sales by channel</h2><p>Where your customers shop</p></div><button className="icon-button" aria-label="Show channel details" onClick={() => setShowDetails(!showDetails)}><MoreHorizontal size={20} /></button></div><div className="donut-wrap"><svg viewBox="0 0 160 160" aria-label="Sales by channel donut chart"><circle cx="80" cy="80" r="62" fill="none" stroke="#f3effb" strokeWidth="19" />{counts.map((count, i) => { const length = total ? count / total * 389.56 : 0; const current = offset; offset += length; return <circle key={i} cx="80" cy="80" r="62" fill="none" stroke={colors[i]} strokeWidth="19" strokeDasharray={`${Math.max(0, length - 4)} ${389.56 - Math.max(0, length - 4)}`} strokeDashoffset={-current} transform="rotate(-90 80 80)" />; })}</svg><div className="donut-label"><span>Total orders</span><strong>{total.toLocaleString()}</strong><small><i />All channels</small></div></div><div className="channel-legend">{channels.map((channel, i) => <div key={channel}><span><i style={{ background: colors[i] }} />{channel}</span><strong>{showDetails ? counts[i].toLocaleString() : `${total ? Math.round(counts[i] / total * 100) : 0}%`}</strong></div>)}</div></section>;
}
