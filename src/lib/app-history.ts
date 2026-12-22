/**
 * 画面移動と、ブラウザの履歴の形をそろえる。
 *
 * 履歴は「ホーム」の上に、ほかの画面を1つだけ積む形にする。
 * Androidの戻るボタンやブラウザの「戻る」を1回押せば、ホーム（定型文の一覧）に戻れるようにするため。
 * - ホームからほかの画面へは、履歴に積む（push）
 * - ほかの画面どうし（詳細→編集、保存後の移動など）は、今の画面を置き換える（replace）
 * - ホームへは、すぐ下がホームなら履歴で戻る（検索などの状態が残る）。そうでなければ置き換える
 */

type Router = {
  push: (href: string) => void;
  replace: (href: string) => void;
  back: () => void;
};

type NavigationEntryLike = {
  url: string | null;
  index: number;
  sameDocument: boolean;
};
type NavigationLike = {
  currentEntry: NavigationEntryLike | null;
  entries: () => NavigationEntryLike[];
};

const HOME = "/";

// Navigation APIが使えないブラウザ向けに、すぐ下がホームかどうかを覚えておく。
// この値はページを読み込むたびに初期化されるため、ページをまたぐ履歴は数に入らない。
let homeBelowFallback = false;
let lastPathname: string | null = null;

/** 表示中の画面が変わったときに呼ぶ。直前の画面を返す（最初はnull）。 */
export function trackPathname(pathname: string): string | null {
  const previous = lastPathname;
  if (pathname === HOME) homeBelowFallback = false;
  else if (lastPathname === HOME) homeBelowFallback = true;
  // 最初に開いた画面（URLを直接開いた、再読み込みした）は、下がわからないため false のまま。
  // ほかの画面どうしの移動は置き換えなので、下の画面は変わらない。
  lastPathname = pathname;
  return previous;
}

/**
 * 履歴で、今の画面のすぐ下がこのアプリのホームで、ページを読み込み直さずに戻れるか。
 * URLを直接開いた後などは、下のホームが別の読み込み（ページをまたぐ履歴）になる。そこへ戻ると、
 * ブラウザが保存していた古いページを表示することがある（本番で、一覧に追加が出なかった）ため、使わない。
 */
export function entryBelowIsHome(): boolean {
  const navigation = (window as Window & { navigation?: NavigationLike })
    .navigation;
  const current = navigation?.currentEntry;
  if (navigation && current && typeof navigation.entries === "function") {
    const below = navigation.entries()[current.index - 1];
    if (!below?.url || !below.sameDocument) return false;
    const url = new URL(below.url);
    return url.origin === window.location.origin && url.pathname === HOME;
  }
  return homeBelowFallback;
}

/** アプリ内の画面移動。リンク・ボタン・保存後の移動で、この関数を使う。 */
export function navigate(router: Router, href: string) {
  const current = window.location.pathname;
  if (href === HOME) {
    if (current === HOME) return;
    if (entryBelowIsHome()) router.back();
    else router.replace(HOME);
    return;
  }
  if (current === HOME) router.push(href);
  else router.replace(href);
}
