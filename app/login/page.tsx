import "../admin.css";
import { redirect } from "next/navigation";
import { isAdmin, passwordProblem } from "@/lib/session";
import { LoginForm } from "@/components/LoginForm";

export const metadata = { title: "כניסה · My/Hub", robots: { index: false } };

export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return <LoginForm problem={passwordProblem()} />;
}
