/** 本文の中の位置で表したブロック。原文を変えずに、部分コピーに使う。 */
export type Block = { start: number; end: number; text: string };

const isBlank = (line: string) => line.trim() === "";

/**
 * 空行（空白だけの行を含む）で区切ったときの、新しいブロックが始まる行の番号。
 * 最初のブロックの行は含まない。
 */
export function autoBreaks(body: string): number[] {
  const lines = body.split("\n");
  const breaks: number[] = [];
  let started = false;
  lines.forEach((line, index) => {
    if (isBlank(line)) return;
    if (started && isBlank(lines[index - 1])) breaks.push(index);
    started = true;
  });
  return breaks;
}

/**
 * 本文をブロックに分ける。breaksは手動で決めた区切り（行の番号）で、nullなら空行で分ける。
 * 各ブロックの前後の空行は含めず、空行だけのブロックは作らない。
 */
export function splitBlocks(
  body: string,
  breaks: number[] | null = null,
): Block[] {
  const starts = new Set(breaks ?? autoBreaks(body));
  const blocks: Block[] = [];
  let position = 0;
  let current: { start: number; end: number } | null = null;

  const close = () => {
    if (current) {
      blocks.push({ ...current, text: body.slice(current.start, current.end) });
    }
    current = null;
  };

  body.split("\n").forEach((line, index) => {
    if (starts.has(index)) close();
    if (!isBlank(line)) {
      current = {
        start: current?.start ?? position,
        end: position + line.length,
      };
    }
    position += line.length + 1;
  });
  close();
  return blocks;
}

/**
 * 選んだブロックを、選んだ順ではなく元の順序で結合する。
 * 隣り合うブロックの間は原文の改行をそのまま使い、離れたブロックの間は空行1つにする。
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
