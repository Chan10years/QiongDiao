import { useId } from "react";
import { CoffeeGrounds } from "./coffee-grounds";

/** The same receiving cup travels from the grinder to the filter. */
export function CoffeeGroundCup({ progress }: { progress: number }) {
  const id = useId();
  return (
    <g data-layer="coffee-ground-cup" pointerEvents="none">
      <defs>
        <clipPath id={id}>
          <path d="M-62-45H62L53 44Q0 60-53 44Z" />
        </clipPath>
      </defs>
      <ellipse cy={57} rx={72} ry={12} fill="#72533b" opacity={0.18} />
      <path d="M-68-50H68L58 53Q0 73-58 53Z" fill="#fff8e4" stroke="#ab9673" strokeWidth={4} />
      <g clipPath={`url(#${id})`}>
        <CoffeeGrounds progress={progress} x={0} baseline={40} />
      </g>
      <path d="M-57 44Q0 60 57 44L58 53Q0 73-58 53Z" fill="#f1e6cc" />
      <path d="M-68-50H68L58 53Q0 73-58 53Z" fill="none" stroke="#ab9673" strokeWidth={4} />
      <ellipse cy={-50} rx={68} ry={12} fill="none" stroke="#e5d8b5" strokeWidth={5} />
    </g>
  );
}
