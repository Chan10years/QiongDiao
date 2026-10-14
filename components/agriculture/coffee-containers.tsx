import { useId, type ReactNode } from "react";
import { OriginSprite } from "./origin-art";
import { COFFEE_BASIN_OPENING } from "./coffee-bean-layout";

export function CoffeeOrchard() {
  return (
    <image
      href="/art/agriculture/origins/coffee-orchard.webp"
      width={862}
      height={1824}
      preserveAspectRatio="none"
      pointerEvents="none"
      data-layer="coffee-orchard"
    />
  );
}

export function CoffeeWorkbench({ arriving = false }: { arriving?: boolean }) {
  return (
    <image
      className={arriving ? "coffee-worktable-arrive" : undefined}
      href="/art/agriculture/origins/coffee-workbench-v2.webp"
      width={862}
      height={1824}
      preserveAspectRatio="none"
      pointerEvents="none"
      data-layer="coffee-workbench"
    />
  );
}

/** The tight contact edge touches the basket base; the broad cast shadow recedes right. */
function BasketShadow({ y, width }: { y: number; width: number }) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer="coffee-basket-contact">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#493524" stopOpacity={0.32} />
          <stop offset=".55" stopColor="#62432c" stopOpacity={0.16} />
          <stop offset="1" stopColor="#62432c" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={12} cy={y + 3} rx={width * 0.53} ry={19} fill={`url(#${id})`} />
      <ellipse cy={y - 1} rx={width * 0.42} ry={5} fill="#59402a" opacity={0.23} />
    </g>
  );
}

/** One illustrated pile, with the near rim painted above every newly collected cherry. */
export function CoffeeFruitBasket({ accepted = false }: { accepted?: boolean }) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer="coffee-picking-basket">
      <defs>
        <clipPath id={id}>
          <path d="M-188-43Q0 63 188-43V110H-200V-43Z" />
        </clipPath>
      </defs>
      <BasketShadow y={71} width={380} />
      <image
        href="/art/agriculture/origins/coffee-fruit-basket-v3.webp"
        x={-200}
        y={-145}
        width={400}
        height={222}
      />
      {accepted && (
        <g transform="translate(0 -52)" data-layer="coffee-fruit-in-basket">
          <g className="coffee-picked-fruit-land">
            <ellipse cy={8} rx={12} ry={3} fill="#602b1c" opacity={0.2} />
            <OriginSprite name="coffee-cherry" x={-12.5} y={-14} width={25} height={28} />
          </g>
        </g>
      )}
      <image
        href="/art/agriculture/origins/coffee-fruit-basket-v3.webp"
        x={-200}
        y={-145}
        width={400}
        height={222}
        clipPath={`url(#${id})`}
        data-layer="coffee-picking-basket-front"
      />
    </g>
  );
}

export function CoffeeSeedBasin({
  children,
  tool,
  water,
  frontOnly = false,
}: {
  children?: ReactNode;
  tool?: ReactNode;
  water?: number;
  frontOnly?: boolean;
}) {
  const id = useId();
  const art = (
    <image
      href="/art/agriculture/origins/coffee-seed-basin-v2.webp"
      x={-180}
      y={-118}
      width={360}
      height={200}
      pointerEvents="none"
    />
  );
  return (
    <g data-layer={frontOnly ? "coffee-basin-front" : "coffee-bamboo-container"}>
      <defs>
        <clipPath id={`${id}-floor`}>
          {/* Follow the whole visible inner opening. The floor is a placement surface,
              not an occluder; only the bamboo near rim should hide material. */}
          <ellipse
            cy={COFFEE_BASIN_OPENING.y}
            rx={COFFEE_BASIN_OPENING.rx}
            ry={COFFEE_BASIN_OPENING.ry}
          />
        </clipPath>
        <clipPath id={`${id}-front`}>
          <path d="M-164-26Q0 80 164-26V100H-180V-26Z" />
        </clipPath>
      </defs>
      {!frontOnly && (
        <>
          <BasketShadow y={64} width={342} />
          {art}
          <g clipPath={`url(#${id}-floor)`} data-layer="coffee-contained-material">
            <ellipse
              className="coffee-basin-water"
              cy={-25}
              rx={128}
              ry={39}
              fill="#b4c8b5"
              opacity={water !== undefined ? 0.5 : 0}
              pointerEvents="none"
            />
            {children}
            <path
              className="coffee-basin-water"
              d="M-110-35Q-55-64-10-58M38 6Q87 0 107-18"
              fill="none"
              stroke="#fff4d0"
              strokeWidth={1.5}
              opacity={water !== undefined ? 0.6 : 0}
              pointerEvents="none"
            />
          </g>
          {tool}
        </>
      )}
      <g clipPath={`url(#${id}-front)`} pointerEvents="none">
        {art}
      </g>
    </g>
  );
}

/** The offcut tray shares the basin's camera and horizontal rim. */
export function CoffeePeelBasket({ children }: { children?: ReactNode }) {
  const id = useId();
  const art = (
    <image
      x={-180}
      y={-118}
      width={360}
      height={200}
      href="/art/agriculture/origins/coffee-peel-basket-v2.webp"
      pointerEvents="none"
    />
  );
  return (
    <g>
      <defs>
        <clipPath id={`${id}-near`}>
          <path d="M-164-26Q0 83 164-26V100H-180V-26Z" />
        </clipPath>
      </defs>
      <BasketShadow y={58} width={342} />
      {art}
      {children}
      <g clipPath={`url(#${id}-near)`} pointerEvents="none">
        {art}
      </g>
    </g>
  );
}
