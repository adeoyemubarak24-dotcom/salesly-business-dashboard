import Dashboard from "@/components/dashboard";
import { getSalesData } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getSalesData();
  return <Dashboard initialData={data} />;
}
