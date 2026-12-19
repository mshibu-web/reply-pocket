"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Modal } from "./ui/modal";
import { buttonStyles } from "./ui/styles";

// 表示中の画面で、保存していない変更があるか。
// 前の画面は裏に残る（Cache Components）が、隠れるとEffectが片付くため、表示中の画面だけが数に入る。
const unsaved = new Set<object>();

/** 保存していない変更があることを知らせる。閉じる・再読み込みのときもブラウザが確かめる。 */
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const token = {};
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    unsaved.add(token);
    window.addEventListener("beforeunload", warn);
    return () => {
      unsaved.delete(token);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);
}

type Leave = (proceed: () => void) => void;
const LeaveContext = createContext<Leave>((proceed) => proceed());

/** 画面を移る前に呼ぶ。保存していない変更があれば、破棄してよいか確かめてから移る。 */
export const useLeave = () => useContext(LeaveContext);

export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<() => void>();
  const leave = useCallback<Leave>((proceed) => {
    if (unsaved.size === 0) proceed();
    else setPending(() => proceed);
  }, []);

  return (
    <LeaveContext value={leave}>
      {children}
      {pending && (
        <Modal
          title="保存していない変更があります"
          onClose={() => setPending(undefined)}
        >
          <p className="text-sm">
            このまま移動すると、編集中の内容は失われます。
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setPending(undefined)}
              className={buttonStyles.secondary}
            >
              編集を続ける
            </button>
            <button
              type="button"
              onClick={() => {
                unsaved.clear();
                setPending(undefined);
                pending();
              }}
              className={buttonStyles.dangerOutline}
            >
              破棄して移動
            </button>
          </div>
        </Modal>
      )}
    </LeaveContext>
  );
}

/**
 * リンクのonClickに渡す。変更がなければふつうに移り、あれば止めて確かめる。
 * 変更がないときにリンクの動き（先読みなど）を変えないため、必要なときだけ止める。
 */
export function useGuardedLinkClick() {
  const leave = useLeave();
  const router = useRouter();
  return (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (unsaved.size === 0) return;
    event.preventDefault();
    leave(() => router.push(href));
  };
}
