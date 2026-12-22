"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { navigate } from "@/lib/app-history";
import { Modal } from "./ui/modal";
import { buttonStyles } from "./ui/styles";

// 表示中の画面で、保存していない変更があるか。
// 前の画面は裏に残る（Cache Components）が、隠れるとEffectが片付くため、表示中の画面だけが数に入る。
const unsaved = new Set<object>();

// 端末の戻るボタン（Android）やブラウザの「戻る」は止められないため、編集中は同じ画面の「見張り」の履歴を
// 1つ積んでおく。戻る操作でそれが外れたら、破棄してよいか確かめる。
const GUARD_KEY = "rpUnsavedGuard";
const isGuardEntry = () =>
  (window.history.state as Record<string, unknown> | null)?.[GUARD_KEY] ===
  true;
let ignoreNextPop: (() => void) | null = null;
// 外している途中なら、その完了を待つ（同時に呼ばれても、履歴を2回戻さない）。
let releasing: Promise<void> | null = null;

function armGuard() {
  if (releasing || isGuardEntry()) return;
  // URLを渡さないと、Next.jsは画面を変えずに、自身の情報を引き継いで履歴を積む。
  window.history.pushState({ [GUARD_KEY]: true }, "");
}

/** 見張りの履歴を外す。保存した後や、確認のうえで移動する前に呼び、終わるまで待つ。 */
export function releaseGuard(): Promise<void> {
  if (releasing) return releasing;
  if (!isGuardEntry()) return Promise.resolve();
  releasing = new Promise<void>((resolve) => {
    ignoreNextPop = () => {
      releasing = null;
      resolve();
    };
    window.history.back();
  });
  return releasing;
}

/** 保存していない変更があることを知らせる。閉じる・再読み込みのときもブラウザが確かめる。 */
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const token = {};
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    unsaved.add(token);
    armGuard();
    window.addEventListener("beforeunload", warn);
    return () => {
      unsaved.delete(token);
      window.removeEventListener("beforeunload", warn);
      if (unsaved.size === 0) void releaseGuard();
    };
  }, [dirty]);
}

type Leave = (proceed: () => void) => void;
const LeaveContext = createContext<Leave>((proceed) => proceed());

/** 画面を移る前に呼ぶ。保存していない変更があれば、破棄してよいか確かめてから移る。 */
export const useLeave = () => useContext(LeaveContext);

type Pending = { proceed: () => void; cancel?: () => void };

export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending>();
  const router = useRouter();
  const leave = useCallback<Leave>((proceed) => {
    if (unsaved.size === 0) proceed();
    else setPending({ proceed });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (ignoreNextPop) {
        const done = ignoreNextPop;
        ignoreNextPop = null;
        done();
        return;
      }
      // 戻る操作で見張りが外れた。編集中なら確かめ、続けるなら見張りを戻す。
      if (unsaved.size > 0 && !isGuardEntry()) {
        setPending({
          proceed: () => navigate(router, "/"),
          cancel: armGuard,
        });
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [router]);

  function close() {
    pending?.cancel?.();
    setPending(undefined);
  }

  return (
    <LeaveContext value={leave}>
      {children}
      {pending && (
        <Modal title="保存していない変更があります" onClose={close}>
          <p className="text-sm">
            このまま移動すると、編集中の内容は失われます。
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={close}
              className={buttonStyles.secondary}
            >
              編集を続ける
            </button>
            <button
              type="button"
              onClick={async () => {
                unsaved.clear();
                setPending(undefined);
                await releaseGuard();
                pending.proceed();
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
