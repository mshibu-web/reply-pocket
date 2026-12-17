"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = { title: string; onClose: () => void; children: ReactNode };

/** 表示している間だけ置くダイアログ。 */
export function Modal({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="bg-card text-ink m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl p-5 shadow-xl backdrop:bg-black/40"
    >
      <h2 id={titleId} className="mb-3 text-lg font-bold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
