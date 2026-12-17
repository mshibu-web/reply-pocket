/** 本文の中の位置で表したブロック。原文を変えずに、部分コピーに使う。 */
export type Block = { start: number; end: number; text: string };

/** 空行（空白だけの行を含む）で本文を分ける。 */
export function splitBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  let position = 0;
  let start: number | null = null;
  let end = 0;

  const close = () => {
    if (start !== null) {
      blocks.push({ start, end, text: body.slice(start, end) });
    }
    start = null;
  };

  for (const line of body.split("\n")) {
    if (line.trim() === "") {
      close();
    } else {
      start ??= position;
      end = position + line.length;
    }
    position += line.length + 1;
  }
  close();
  return blocks;
}

/**
 * 選んだブロックを、選んだ順ではなく元の順序で結合する。
 * 隣り合うブロックの間は原文の空行をそのまま使い、離れたブロックの間は空行1つにする。
 */
export function joinBlocks(
  body: string,
  blocks: Block[],
  selected: ReadonlySet<number>,
): string {
  let result = "";
  let previous: number | null = null;
  blocks.forEach((block, index) => {
    if (!selected.has(index)) return;
    if (previous !== null) {
      result +=
        previous === index - 1
          ? body.slice(blocks[previous].end, block.start)
          : "\n\n";
    }
    result += block.text;
    previous = index;
  });
  return result;
}
