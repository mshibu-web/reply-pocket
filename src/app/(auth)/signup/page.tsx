import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "アカウント登録" };

export default function SignupPage() {
  return (
    <>
      <h1 className="mb-5 text-xl font-bold">アカウント登録</h1>
      <AuthForm
        action={signup}
        submitLabel="登録してはじめる"
        destination="/welcome"
        passwordHint="8文字以上。メールでの再設定はできないため、忘れないように保管してください。"
        passwordAutoComplete="new-password"
      />
      <p className="mt-6 text-center text-sm">
        登録済みの方は{" "}
        <Link href="/login" className="text-ink-sub font-bold underline">
          ログイン
        </Link>
      </p>
    </>
  );
}
