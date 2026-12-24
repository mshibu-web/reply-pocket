"use client";

import {
  closestCenter,
  DndContext,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  useEffect,
  useId,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";

// ☆・コピー・「⋯」などのボタンからは、ドラッグを始めない。
const NO_DRAG = "button, [data-no-drag]";
const canStart = (target: EventTarget | null) =>
  !(target instanceof Element && target.closest(NO_DRAG));

/** PC：左ボタンで押したまま動かすと始まる。 */
class CardMouseSensor extends MouseSensor {
  static activators = [
    {
      eventName: "onMouseDown" as const,
      handler: ({ nativeEvent: event }: ReactMouseEvent) =>
        event.button === 0 && canStart(event.target),
    },
  ];
}

/** スマホ：長押しで始まる。すぐ指を動かしたときはスクロールになる。 */
class CardTouchSensor extends TouchSensor {
  static activators = [
    {
      eventName: "onTouchStart" as const,
      handler: ({ nativeEvent: event }: ReactTouchEvent) =>
        event.touches.length === 1 && canStart(event.target),
    },
  ];
}

// ドラッグを終えた直後のクリックで、詳細画面が開かないようにする時間。
const CLICK_GUARD_MS = 400;

type ListProps = {
  ids: string[];
  enabled: boolean;
  titleOf: (id: string) => string;
  /** 表示中の一覧で、id を toIndex 番目へ動かす。 */
  onMove: (id: string, toIndex: number) => void;
  children: ReactNode;
};

/** ホームの定型文を、ドラッグ（PC）と長押し（スマホ）で並び替える。 */
export function SortableList({
  ids,
  enabled,
  titleOf,
  onMove,
  children,
}: ListProps) {
  const id = useId();
  const sensors = useSensors(
    useSensor(CardMouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(CardTouchSensor, {
      activationConstraint: { delay: 400, tolerance: 8 },
    }),
  );
  const lastDrag = useRef({ id: "", at: 0 });

  // ドラッグを終えたときのクリックは、ライブラリが画面の部品には届けないが、リンクの移動は止めない。
  // そのため、ここで既定の動き（リンクを開く）も止める。動かしたカードの上のクリックだけを対象にする。
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const { id, at } = lastDrag.current;
      const card =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-card-id]")
          : null;
      if (card?.dataset.cardId === id && Date.now() - at < CLICK_GUARD_MS) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  const position = (overId: string | number | undefined) =>
    overId === undefined ? "" : `${ids.indexOf(String(overId)) + 1}番目`;
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `「${titleOf(String(active.id))}」を持ち上げました。`,
    onDragOver: ({ over }) =>
      over ? `${position(over.id)}に移動しています。` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `「${titleOf(String(active.id))}」を${position(over.id)}に置きました。`
        : "並び替えをやめました。",
    onDragCancel: () => "並び替えをやめました。",
  };

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "「⋯」のメニューからも、1つ上・1つ下へ動かせます。",
        },
      }}
      onDragStart={({ activatorEvent }) => {
        // Androidでは短く振動して、持ち上がったことを知らせる（iPhoneは振動の機能がない）。
        if (typeof TouchEvent !== "undefined" && activatorEvent instanceof TouchEvent) {
          try {
            navigator.vibrate?.(15);
          } catch {}
        }
      }}
      onDragEnd={({ active, over }) => {
        lastDrag.current = { id: String(active.id), at: Date.now() };
        if (!over || active.id === over.id) return;
        onMove(String(active.id), ids.indexOf(String(over.id)));
      }}
      onDragCancel={({ active }) => {
        lastDrag.current = { id: String(active.id), at: Date.now() };
      }}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy} disabled={!enabled}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

type CardProps = {
  id: string;
  enabled: boolean;
  className: string;
  children: ReactNode;
};

/** 並び替えできるカード。長押しで出るリンクのプレビューや文字の選択は止める。 */
export function SortableCard({ id, enabled, className, children }: CardProps) {
  const { setNodeRef, listeners, transform, transition, isDragging } =
    useSortable({ id, disabled: !enabled });
  return (
    <li
      ref={setNodeRef}
      data-testid="template-card"
      data-card-id={id}
      {...(enabled ? listeners : {})}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${className} ${
        enabled ? "select-none [-webkit-touch-callout:none] [&_*]:[-webkit-touch-callout:none]" : ""
      } ${isDragging ? "ring-main z-20 shadow-lg ring-2" : ""}`}
    >
      {children}
    </li>
  );
}
