export type View = "overview" | "orders" | "products" | "customers" | "analytics" | "reports" | "settings";
export type OrderStatus = "Completed" | "Pending" | "Refunded" | "Cancelled";
export type Period = "month" | "last-month" | "week" | "year";

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  color: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  company: string;
  avatar: string;
  createdAt: string;
}

export interface Order {
  id: string;
  customerId: string;
  productId: string;
  quantity: number;
  amount: number;
  status: OrderStatus;
  channel: string;
  date: string;
  createdAt: string;
}

export interface Settings {
  id: string;
  workspace: string;
  name: string;
  email: string;
  currency: string;
  weeklyDigest: boolean;
  plan: string;
}

export interface SalesData {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  settings: Settings;
}

export type Dialog =
  | { type: "add-order"; customerId?: string; productId?: string }
  | { type: "order"; order: Order }
  | { type: "add-product" }
  | { type: "add-customer" }
  | { type: "customer"; customer: Customer }
  | { type: "upgrade" }
  | { type: "help" }
  | { type: "report" }
  | null;
