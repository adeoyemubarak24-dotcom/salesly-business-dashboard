import { pgTable, text, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  price: integer("price").notNull(),
  stock: integer("stock").notNull().default(100),
  image: text("image").notNull(),
  color: text("color").notNull().default("#f3f0ff"),
});

export const customers = pgTable("customers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company").notNull().default(""),
  avatar: text("avatar").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  customerId: text("customer_id").references(() => customers.id).notNull(),
  productId: text("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull().default(1),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("Completed"),
  channel: text("channel").notNull().default("Online store"),
  date: timestamp("date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const settings = pgTable("settings", {
  id: text("id").primaryKey().default("workspace"),
  workspace: text("workspace").notNull().default("Acme Inc."),
  name: text("name").notNull().default("Alex Morgan"),
  email: text("email").notNull().default("alex@acme.com"),
  currency: text("currency").notNull().default("USD"),
  weeklyDigest: boolean("weekly_digest").notNull().default(true),
  plan: text("plan").notNull().default("Starter"),
});
