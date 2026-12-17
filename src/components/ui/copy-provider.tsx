"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { Modal } from "./modal";
import { buttonStyles, inputStyles } from "./styles";
import { useToast } from "./toast";

type Copy = (text: string, message: string) => Promise<boolean>;
const CopyContext = createContext<Copy>(async () => false);

/** 文章をコピーする。できない環境では、手動でコピーする画面を開く。 */
export const useCopy = () => useContext(CopyContext);

export function CopyProvider({ children }: { children: ReactNode }) {
  const [manualText, setManualText] = useState<string>();
  const toast = useToast();
  const close = () => setManualText(undefined);

  const copy = useCallback<Copy>(
    async (text, message) => {
      try {
        // HTTPS以外では navigator.clipboard がなく、ここで失敗する。
        await navigator.clipboard.writeText(text);
        toast(message);
        return true;
      } catch {
        setManualText(text);
        return false;
      }
    },
    [toast],
  );

  return (
    <CopyContext value={copy}>
      {children}
      {manualText !== undefined && (
        <Modal title="自動でコピーできませんでした" onClose={close}>
          <p className="mb-3 text-sm">
            下の文章を選択して、手動でコピーしてください。
          </p>
          <textarea
            readOnly
            autoFocus
            aria-label="コピーする文章"
            value={manualText}
            rows={8}
            onFocus={(event) => event.currentTarget.select()}
            className={inputStyles}
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={close}
              className={buttonStyles.secondary}
            >
              閉じる
            </button>
          </div>
        </Modal>
      )}
    </CopyContext>
  );
}
