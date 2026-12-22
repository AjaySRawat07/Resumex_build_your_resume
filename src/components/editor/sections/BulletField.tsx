import { Fragment, useId } from "react";
import { ArrowDown, ArrowUp, Sparkles, Target, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { GuestActionGate } from "../GuestActionGate";
import { DragHandleButton, type SortableRenderHandleProps } from "../SortablePrimitives";
import { moveItem, type SectionFormBaseProps } from "./helpers";

interface Props {
  kind: "Bullet" | "Highlight";
  mode: SectionFormBaseProps["mode"];
  handle: SortableRenderHandleProps;
  bullets: string[];
  index: number;
  polishing: boolean;
  onChange: (bullets: string[]) => void;
  onPolish: () => void;
  onQuantify: () => void;
}

export function BulletField({
  kind,
  mode,
  handle,
  bullets,
  index,
  polishing,
  onChange,
  onPolish,
  onQuantify,
}: Props) {
  const id = useId();
  const name = `${kind === "Bullet" ? "bullet" : "project highlight"} ${index + 1}`;
  const Gate = mode === "cloud" ? Fragment : GuestActionGate;

  return (
    <div className="space-y-2 border-t border-hairline pt-2">
      <div className="flex flex-wrap items-center justify-between">
        <label htmlFor={id} className="text-sm font-bold">
          {kind} {index + 1}
        </label>
        <div className="ml-auto flex">
          <DragHandleButton {...handle} label={`Drag to reorder ${name}`} />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${name} up`}
            disabled={index === 0}
            onClick={() => onChange(moveItem(bullets, index, -1))}
          >
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${name} down`}
            disabled={index === bullets.length - 1}
            onClick={() => onChange(moveItem(bullets, index, 1))}
          >
            <ArrowDown />
          </Button>
        </div>
      </div>
      <Textarea
        id={id}
        rows={3}
        value={bullets[index]}
        onChange={(event) =>
          onChange(bullets.map((text, i) => (i === index ? event.target.value : text)))
        }
      />
      <div className="flex flex-wrap items-center gap-1">
        <Gate>
          <Button
            variant="outline"
            size="xs"
            className="border-accent-ink/30 bg-accent-tint text-accent-ink"
            loading={polishing}
            onClick={onPolish}
          >
            {!polishing && <Sparkles aria-hidden />} Polish
          </Button>
        </Gate>
        <Gate>
          <Button variant="outline" size="xs" onClick={onQuantify}>
            <Target className="text-accent-ink" aria-hidden /> Quantify
          </Button>
        </Gate>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${name}`}
          onClick={() => onChange(bullets.filter((_, i) => i !== index))}
          className="ml-auto text-ink-muted hover:bg-danger-tint hover:text-danger"
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}
