import { GridLines } from "@/components/chinese/grid-lines";

/** The practice grid that hanzi-writer draws into, with a plain character when stroke data is missing. */
export function GridBox({
  box,
  character,
  label = `Chữ ${character}`,
  size,
  failed,
}: {
  box: React.Ref<HTMLDivElement>;
  character: string;
  label?: string;
  size: number;
  failed: boolean;
}) {
  return (
    <div className="relative rounded-lg border bg-card" style={{ width: size + 2, height: size + 2 }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        <GridLines />
      </svg>
      <div ref={box} role="img" aria-label={label} className="relative" />
      {failed && (
        <span lang="zh-CN" className="absolute inset-0 grid place-items-center" style={{ fontSize: size * 0.6 }}>
          {character}
        </span>
      )}
    </div>
  );
}
