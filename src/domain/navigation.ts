/** 画面の「戻る」で移る、1つ上の画面。ホームではnull。 */
export function parentPath(pathname: string): string | null {
  if (pathname === "/") return null;
  if (pathname === "/categories") return "/settings";
  const edit = /^\/templates\/([^/]+)\/edit$/.exec(pathname);
  if (edit) return `/templates/${edit[1]}`;
  return "/";
}
