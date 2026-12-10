"use client";

import type { ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "cn";

interface SortableListContainerProps {
  ids: string[];
  onReorder: (activeId: string, overId: string) => void;
  ariaLabel?: string;
  children: ReactNode;
}

/**
 * Shared accessible drag-and-drop list container supporting mouse/touch pointer
 * drag AND full keyboard sorting (Space/Enter to pick up, Arrow keys to move,
 * Space/Enter to drop, Escape to cancel).
 */
export function SortableListContainer({
  ids,
  onReorder,
  ariaLabel = "Reorderable list",
  children,
}: SortableListContainerProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onReorder(String(active.id), String(over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Press space or enter to pick up, use up and down arrow keys to reorder, then press space or enter to drop.",
        },
        announcements: {
          onDragStart({ active }) {
            return `Picked up item ${active.id} in ${ariaLabel}. Use arrow keys to move.`;
          },
          onDragOver({ active, over }) {
            return over
              ? `Item ${active.id} moved over ${over.id}.`
              : `Item ${active.id} is no longer over a drop target.`;
          },
          onDragEnd({ active, over }) {
            return over
              ? `Dropped item ${active.id} at position of ${over.id}.`
              : `Dropped item ${active.id}.`;
          },
          onDragCancel({ active }) {
            return `Cancelled reordering item ${active.id}.`;
          },
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

type SortableListeners = ReturnType<typeof useSortable>["listeners"];

export interface SortableRenderHandleProps {
  attributes: DraggableAttributes;
  listeners: SortableListeners;
  isDragging: boolean;
}

interface SortableItemWrapperProps {
  id: string;
  className?: string;
  children: (handle: SortableRenderHandleProps) => ReactNode;
}

export function SortableItemWrapper({
  id,
  className,
  children,
}: SortableItemWrapperProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        isDragging && "relative z-20 opacity-90 shadow-e3",
        className
      )}
    >
      {children({ attributes, listeners, isDragging })}
    </div>
  );
}

export function DragHandleButton({
  attributes,
  listeners,
  label,
  className,
}: {
  attributes: DraggableAttributes;
  listeners: SortableListeners;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={`${label} (drag or press Space + Arrow keys)`}
      className={cn(
        "inline-flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-[var(--radius-xs)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink active:cursor-grabbing",
        className
      )}
      {...attributes}
      {...listeners}
    >
      <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}
