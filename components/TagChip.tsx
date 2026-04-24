import type { Tag } from "@/lib/types";

export function TagChip({
  tag,
  onRemove,
  weight,
}: {
  tag: Tag;
  onRemove?: () => void;
  weight?: number;
}) {
  return (
    <span className={`chip chip-${tag.kind}`}>
      <span className="opacity-70">{tag.kind}:</span>
      <span>{tag.value}</span>
      {typeof weight === "number" && weight !== 1 && (
        <span className="opacity-60">×{weight}</span>
      )}
      {onRemove && (
        <button
          type="button"
          className="ml-1 opacity-60 hover:opacity-100"
          onClick={onRemove}
          aria-label="Retirer"
        >
          ×
        </button>
      )}
    </span>
  );
}
