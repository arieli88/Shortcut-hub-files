import "../admin.css";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/session";
import { Admin } from "@/components/Admin";

export const metadata = { title: "ניהול · My/Hub", robots: { index: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/login");
  return <Admin />;
}
