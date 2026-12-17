"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles, cardStyles } from "@/components/ui/styles";
import { useToast } from "@/components/ui/toast";
import { SAVE_FAILED } from "@/lib/action-result";
import { addStarters } from "./actions";

type Props = {
  starters: { key: string; name: string; description: string }[];
};

export function StarterForm({ starters }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function handleAdd() {
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await addStarters(selected);
        if (result.ok) {
          setSelected([]);
          toast("例文を追加しました");
          router.push("/");
        } else {
          setError(result.formError);
        }
      } catch {
        setError(SAVE_FAILED);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {starters.map(({ key, name, description }) => {
        const active = selected.includes(key);
        return (
          <label
            key={key}
            className={`${cardStyles} flex cursor-pointer items-center gap-4 border-2 ${
              active ? "border-ink-sub" : "border-transparent"
            }`}
          >
            <input
              type="checkbox"
              checked={active}
              onChange={() =>
                setSelected(
                  active
                    ? selected.filter((item) => item !== key)
                    : [...selected, key],
                )
              }
              className="accent-ink-sub size-5 shrink-0"
            />
            <span>
              <span className="block font-bold">{name}</span>
              <span className="text-ink-sub text-sm">{description}</span>
            </span>
          </label>
        );
      })}
      <p role="alert" className="text-danger text-sm">
        {error}
      </p>
      <button
        type="button"
        onClick={handleAdd}
        disabled={pending || selected.length === 0}
        className={buttonStyles.primary}
      >
        {pending ? "追加中…" : "選んだ例文を追加する"}
      </button>
      <Link href="/" className={buttonStyles.secondary}>
        ゼロから作成する
      </Link>
    </div>
  );
}
