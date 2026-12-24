import Link from "next/link";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-10">
      <Link href="/" className="text-sm font-medium text-emerald-700 hover:underline">
        ← Ana sayfa
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Yönetici girişi</h1>
      <LoginForm />
    </main>
  );
}
