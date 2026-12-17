"use client";

import { useState } from "react";
import { logout } from "./actions";

export function LogoutButton() {
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function handleClick() {
    setState("pending");
    try {
      if (!(await logout())) {
        setState("failed");
        return;
      }
      // 遷移前の画面は裏に残るため、ページ全体を読み直して個人データを消す。
      window.location.replace("/login");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={state === "pending"}
        className="border-line bg-card min-h-11 rounded-xl border px-5 font-medium disabled:opacity-60"
      >
        {state === "pending" ? "ログアウト中…" : "ログアウト"}
      </button>
      <p role="alert" className="text-danger text-sm">
        {state === "failed" &&
          "ログアウトできませんでした。通信状況を確認して、もう一度お試しください。"}
      </p>
    </div>
  );
}
