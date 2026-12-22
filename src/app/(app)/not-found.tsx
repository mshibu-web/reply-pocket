import { AppLink } from "@/components/app-navigation";
import { buttonStyles, cardStyles } from "@/components/ui/styles";

export default function TemplateNotFound() {
  return (
    <div className={`${cardStyles} mx-auto max-w-2xl py-10 text-center`}>
      <h1 className="font-bold">定型文が見つかりません</h1>
      <p className="text-ink-sub mt-2 mb-6 text-sm">
        削除されたか、URLが間違っている可能性があります。
      </p>
      <AppLink href="/" className={buttonStyles.primary}>
        ホームに戻る
      </AppLink>
    </div>
  );
}
