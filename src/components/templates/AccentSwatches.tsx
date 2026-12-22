import { Check } from "lucide-react";
import { GALLERY_ACCENT_SWATCHES } from "./types";

interface Props {
  accent: string | null;
  onSelect: (hex: string) => void;
}

export function AccentSwatches({ accent, onSelect }: Props) {
  return GALLERY_ACCENT_SWATCHES.map(({ id, hex, label }) => {
    const selected = accent?.toUpperCase() === hex;
    return (
      <button
        key={id}
        type="button"
        className="grid size-11 place-items-center rounded-full hover:bg-surface-subtle"
        aria-label={`Apply ${label} accent ink`}
        aria-pressed={selected}
        onClick={() => onSelect(hex)}
      >
        <span
          style={{ backgroundColor: hex }}
          className="grid size-7 place-items-center rounded-full text-white ring-1 ring-ink/20"
        >
          {selected && <Check size={17} aria-hidden />}
        </span>
      </button>
    );
  });
}
