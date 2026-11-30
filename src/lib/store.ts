import { db } from "@/db";
import { customers, orders, products, settings } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import type { SalesData, OrderStatus } from "./types";

const productSeeds = [
  { id: "p-headphones", name: "Studio Headphones", category: "Electronics", price: 12900, stock: 184, image: "https://images.pexels.com/photos/9058883/pexels-photo-9058883.jpeg?auto=compress&cs=tinysrgb&w=160&h=160&fit=crop", color: "#f0f0f2" },
  { id: "p-sneakers", name: "Nike Air Max 270", category: "Footwear", price: 8900, stock: 92, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=160&h=160&q=80", color: "#fff0ee" },
  { id: "p-backpack", name: "Classic Backpack", category: "Accessories", price: 6400, stock: 126, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=160&h=160&q=80", color: "#f1eae2" },
  { id: "p-watch", name: "Minimalist Watch", category: "Accessories", price: 11900, stock: 68, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=160&h=160&q=80", color: "#edf0f3" },
  { id: "p-keyboard", name: "Wireless Keyboard", category: "Electronics", price: 7900, stock: 145, image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=160&h=160&q=80", color: "#f0f0f2" },
  { id: "p-mug", name: "Ceramic Coffee Mug", category: "Home & Living", price: 2400, stock: 240, image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=160&h=160&q=80", color: "#f4ece5" },
  { id: "p-tote", name: "Everyday Tote", category: "Accessories", price: 3900, stock: 210, image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=160&h=160&q=80", color: "#eee9e3" },
  { id: "p-lamp", name: "Arc Desk Lamp", category: "Home & Living", price: 5900, stock: 74, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=160&h=160&q=80", color: "#eeeae1" },
];

const people = [
  ["Olivia Rhye", "olivia@acme.com", "Layers", "47"],
  ["Phoenix Baker", "phoenix@catalog.com", "Catalog", "12"],
  ["Lana Steiner", "lana@sisyphus.com", "Sisyphus", "44"],
  ["Demi Wilkinson", "demi@hourglass.com", "Hourglass", "49"],
  ["Drew Cano", "drew@circooles.com", "Circooles", "13"],
  ["Natali Craig", "natali@quotient.com", "Quotient", "45"],
  ["Orlando Diggs", "orlando@layers.com", "Layers", "11"],
  ["Andi Lane", "andi@catalog.com", "Catalog", "48"],
  ["Kate Morrison", "kate@sisyphus.com", "Sisyphus", "46"],
  ["Noah Williams", "noah@hourglass.com", "Hourglass", "14"],
  ["Emma Wilson", "emma@circooles.com", "Circooles", "43"],
  ["James Miller", "james@quotient.com", "Quotient", "15"],
  ["Sophia Chen", "sophia@layers.com", "Layers", "41"],
  ["Liam Davis", "liam@catalog.com", "Catalog", "33"],
  ["Ava Thompson", "ava@sisyphus.com", "Sisyphus", "40"],
  ["Ethan Brooks", "ethan@hourglass.com", "Hourglass", "53"],
];

let seedPromise: Promise<void> | undefined;

export async function ensureSeeded() {
  if (!seedPromise) seedPromise = seed().catch((error) => { seedPromise = undefined; throw error; });
  await seedPromise;
}

async function seed() {
  const existing = await db.select({ id: products.id }).from(products).limit(1);
  if (existing.length) return;
  await db.transaction(async (tx) => {
    await tx.insert(products).values(productSeeds).onConflictDoNothing();
    await tx.insert(customers).values(people.map(([name, email, company, avatar], index) => ({ id: `c-${index + 1}`, name, email, company, avatar: `https://i.pravatar.cc/80?img=${avatar}`, createdAt: new Date(Date.UTC(2026, 0, index + 1)) }))).onConflictDoNothing();
    await tx.insert(settings).values({ id: "workspace" }).onConflictDoNothing();
    const now = new Date();
    const dayCount = Math.max(now.getDate(), 1);
    const weightedProducts = [0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 7];
    const rows: typeof orders.$inferInsert[] = [];
    for (let month = 0; month < 2; month++) {
      const count = month === 0 ? 1248 : 1106;
      const days = month === 0 ? dayCount : new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      const weights = Array.from({ length: days }, (_, day) => 0.65 + day / days * 0.8 + Math.sin(day * 1.1 + month) * 0.28 + Math.cos(day * 2.3) * 0.12);
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      for (let i = 0; i < count; i++) {
        const p = productSeeds[weightedProducts[(i * 7 + month * 3) % weightedProducts.length]];
        const personIndex = i % (month === 0 ? people.length : people.length - 2);
        const quantity = i % 13 === 0 ? 2 : 1;
        let target = (i / count) * totalWeight;
        let day = 0;
        while (day < days - 1 && target >= weights[day]) { target -= weights[day]; day++; }
        const dayStart = new Date(now.getFullYear(), now.getMonth() - month, day + 1);
        const dayEnd = month === 0 && day === days - 1 ? now.getTime() : dayStart.getTime() + 86400000;
        const date = new Date(dayStart.getTime() + (target / weights[day]) * Math.max(dayEnd - dayStart.getTime(), 0));
        const status = i % 17 === 0 ? "Pending" : i % 23 === 0 ? "Refunded" : i % 41 === 0 ? "Cancelled" : "Completed";
        rows.push({ id: `ORD-${month === 0 ? 10000 + i : 8000 + i}`, customerId: `c-${personIndex + 1}`, productId: p.id, quantity, amount: p.price * quantity, status, channel: i % 10 < 6 ? "Online store" : i % 10 < 9 ? "Marketplace" : "Retail store", date });
      }
    }
    const latest = rows.filter((row) => row.id.startsWith("ORD-1")).slice(-6);
    latest.forEach((row, index) => { row.customerId = `c-${6 - index}`; row.status = ["Pending", "Refunded", "Completed", "Completed", "Pending", "Completed"][index]; row.productId = productSeeds[[4, 2, 3, 1, 0, 2][index]].id; row.amount = productSeeds[[4, 2, 3, 1, 0, 2][index]].price; row.quantity = 1; });
    // Keep the newest order at the top, with varied realistic statuses.
    for (let i = 0; i < rows.length; i += 400) await tx.insert(orders).values(rows.slice(i, i + 400)).onConflictDoNothing();
  });
}

export async function getSalesData(): Promise<SalesData> {
  await ensureSeeded();
  const [productRows, customerRows, orderRows, settingsRows] = await Promise.all([
    db.select().from(products),
    db.select().from(customers),
    db.select().from(orders).orderBy(desc(orders.date)),
    db.select().from(settings).where(eq(settings.id, "workspace")),
  ]);
  return {
    products: productRows,
    customers: customerRows.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
    orders: orderRows.map((o) => ({ ...o, status: o.status as OrderStatus, date: o.date.toISOString(), createdAt: o.createdAt.toISOString() })),
    settings: settingsRows[0] ?? { id: "workspace", workspace: "Acme Inc.", name: "Alex Morgan", email: "alex@acme.com", currency: "USD", weeklyDigest: true, plan: "Starter" },
  };
}
