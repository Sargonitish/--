import type { Metadata } from "next";
import AdminPanel from "../../studio/AdminPanel";

export const metadata: Metadata = {
  title: "Super Admin | Nitish S",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
