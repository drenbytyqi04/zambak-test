import type { Metadata } from "next";
import { AdminPanel } from "./AdminPanel";

export const metadata: Metadata = {
  title: "Paneli i adminit",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
