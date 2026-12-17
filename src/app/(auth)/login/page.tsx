import type { Metadata } from "next";
import Link from "next/link";
import { login } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-5 text-xl font-bold">ログイン</h1>
      <AuthForm
        action={login}
        submitLabel="ログイン"
        destination="/"
        passwordAutoComplete="current-password"
      />
      <p className="mt-6 text-center text-sm">
        はじめての方は{" "}
        <Link href="/signup" className="text-ink-sub font-bold underline">
          アカウント登録
        </Link>
      </p>
    </>
  );
}
