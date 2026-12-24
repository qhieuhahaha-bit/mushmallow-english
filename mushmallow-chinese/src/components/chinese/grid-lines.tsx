/** Dashed 米字格 guides for a 100×100 box. */
export function GridLines() {
  return (
    <path
      d="M50 3V97M3 50H97M4 4L96 96M96 4L4 96"
      className="stroke-seal/45"
      strokeWidth="1"
      vectorEffect="non-scaling-stroke"
      strokeDasharray="5 4"
      fill="none"
    />
  );
}
