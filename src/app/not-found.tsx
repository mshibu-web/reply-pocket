import Link from "next/link";
import { buttonStyles } from "@/components/ui/styles";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
      <h1 className="text-lg font-bold">ページが見つかりません</h1>
      <Link href="/" className={buttonStyles.primary}>
        ホームに戻る
      </Link>
    </main>
  );
}
