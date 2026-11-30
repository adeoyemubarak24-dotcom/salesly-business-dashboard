import { db } from "@/db";
import { customers, orders, products, settings } from "@/db/schema";
import { getSalesData, ensureSeeded } from "@/lib/store";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try { return Response.json(await getSalesData()); }
  catch (error) { console.error(error); return Response.json({ error: "Could not load your workspace." }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();
    if (body.kind === "order") {
      if (!body.customerId || !body.productId || !Number.isInteger(Number(body.quantity)) || Number(body.quantity) < 1 || Number(body.quantity) > 1000) return Response.json({ error: "Choose a customer, product, and valid quantity." }, { status: 400 });
      const [product] = await db.select().from(products).where(eq(products.id, body.productId));
      const [customer] = await db.select().from(customers).where(eq(customers.id, body.customerId));
      if (!product || !customer) return Response.json({ error: "Customer or product not found." }, { status: 404 });
      if (Number(body.quantity) > product.stock) return Response.json({ error: "Not enough stock for this quantity." }, { status: 400 });
      const id = `ORD-${Date.now().toString().slice(-7)}`;
      await db.transaction(async (tx) => {
        await tx.insert(orders).values({ id, customerId: body.customerId, productId: body.productId, quantity: Number(body.quantity), amount: product.price * Number(body.quantity), status: ["Completed", "Pending"].includes(body.status) ? body.status : "Completed", channel: ["Online store", "Marketplace", "Retail store"].includes(body.channel) ? body.channel : "Online store", date: body.date && !Number.isNaN(new Date(body.date).getTime()) ? new Date(body.date) : new Date() });
        await tx.update(products).set({ stock: product.stock - Number(body.quantity) }).where(eq(products.id, product.id));
      });
      return Response.json({ success: true, id });
    }
    if (body.kind === "product") {
      if (!body.name?.trim() || !Number.isFinite(Number(body.price)) || Number(body.price) <= 0 || !Number.isInteger(Number(body.stock)) || Number(body.stock) < 0) return Response.json({ error: "Enter a product name, valid price, and stock quantity." }, { status: 400 });
      const [product] = await db.insert(products).values({ id: `p-${crypto.randomUUID()}`, name: body.name.trim(), category: body.category || "Accessories", price: Math.round(Number(body.price) * 100), stock: Number(body.stock), image: body.image || "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=400&q=80", color: "#f1effb" }).returning();
      return Response.json({ success: true, product });
    }
    if (body.kind === "customer") {
      if (!body.name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email ?? "")) return Response.json({ error: "Enter a name and valid email address." }, { status: 400 });
      const [customer] = await db.insert(customers).values({ id: `c-${crypto.randomUUID()}`, name: body.name.trim(), email: body.email.trim(), company: body.company?.trim() || "", avatar: "" }).returning();
      return Response.json({ success: true, customer });
    }
    if (body.kind === "settings") {
      if (!body.workspace?.trim() || !body.name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email ?? "")) return Response.json({ error: "Enter a workspace name, your name, and a valid email." }, { status: 400 });
      await db.insert(settings).values({ id: "workspace", workspace: body.workspace.trim(), name: body.name.trim(), email: body.email.trim(), currency: ["USD", "EUR", "GBP"].includes(body.currency) ? body.currency : "USD", weeklyDigest: !!body.weeklyDigest, plan: body.plan === "Pro" ? "Pro" : "Starter" }).onConflictDoUpdate({ target: settings.id, set: { workspace: body.workspace.trim(), name: body.name.trim(), email: body.email.trim(), currency: ["USD", "EUR", "GBP"].includes(body.currency) ? body.currency : "USD", weeklyDigest: !!body.weeklyDigest, plan: body.plan === "Pro" ? "Pro" : "Starter" } });
      return Response.json({ success: true });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) { console.error(error); return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 }); }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    if (!body.id || !["Completed", "Pending", "Refunded", "Cancelled"].includes(body.status)) return Response.json({ error: "Choose a valid order status." }, { status: 400 });
    const updated = await db.update(orders).set({ status: body.status }).where(eq(orders.id, body.id)).returning();
    if (!updated.length) return Response.json({ error: "Order not found." }, { status: 404 });
    return Response.json({ success: true });
  } catch { return Response.json({ error: "Could not update the order." }, { status: 500 }); }
}

export async function DELETE(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return Response.json({ error: "An order ID is required." }, { status: 400 });
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
    await db.transaction(async (tx) => {
      await tx.delete(orders).where(eq(orders.id, id));
      if (order.status === "Completed" || order.status === "Pending") {
        const [product] = await tx.select().from(products).where(eq(products.id, order.productId));
        if (product) await tx.update(products).set({ stock: product.stock + order.quantity }).where(eq(products.id, product.id));
      }
    });
    return Response.json({ success: true });
  } catch { return Response.json({ error: "Could not delete the order." }, { status: 500 }); }
}
