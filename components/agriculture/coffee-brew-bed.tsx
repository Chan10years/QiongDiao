import { useId } from "react";

/** Wetting spreads from the pour point, then the grounds bloom and settle into a saturated bed. */
export function CoffeeBrewBed({
  water,
  pouring,
  grounds = 1,
}: {
  water: number;
  pouring: boolean;
  grounds?: number;
}) {
  const id = useId();
  const wet = Math.min(1, Math.max(0, water) * 2.8);
  const bloom = Math.sin(Math.PI * Math.min(1, water));
  const tint = (dry: number[], saturated: number[]) =>
    `rgb(${dry.map((value, i) => Math.round(value + (saturated[i] - value) * wet)).join(" ")})`;
  return (
    <g
      data-testid="coffee-brew-bed"
      data-wet={wet.toFixed(3)}
      data-bloom={bloom.toFixed(3)}
      data-pouring={pouring}
      data-grounds={grounds.toFixed(3)}
      pointerEvents="none"
    >
      <defs>
        <clipPath id={id}>
          <ellipse cx={300} cy={1102} rx={78} ry={24} />
        </clipPath>
        <radialGradient id={`${id}-coffee`}>
          <stop stopColor={tint([172, 119, 69], [85, 51, 34])} />
          <stop offset="1" stopColor={tint([98, 65, 44], [48, 32, 27])} />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(300 1102) scale(${Math.sqrt(grounds)}) translate(-300 -1102)`}>
          <ellipse
            cx={300}
            cy={1104 - bloom * 5}
            rx={76}
            ry={20 + bloom * 4}
            fill={`url(#${id}-coffee)`}
          />
          {Array.from({ length: 120 }, (_, i) => {
            const theta = i * 2.39996,
              radius = Math.sqrt((i + 0.5) / 120);
            const x = 300 + Math.cos(theta) * radius * 74,
              y = 1103 + Math.sin(theta) * radius * 19 - bloom * 3;
            return (
              <ellipse
                key={i}
                cx={x}
                cy={y}
                rx={1.3 + (i % 3) * 0.35}
                ry={0.65}
                fill={i % 3 ? "#cd9860" : "#45271a"}
                opacity={1 - wet * 0.7}
              />
            );
          })}
          <ellipse
            cx={300}
            cy={1100}
            rx={wet * 76}
            ry={wet * 23}
            fill="#3c291e"
            opacity={wet * 0.65}
          />
          {water > 0 && (
            <>
              <ellipse
                cx={300}
                cy={1102}
                rx={50 + wet * 22}
                ry={13 + wet * 6}
                fill="#b98247"
                opacity={0.13 + bloom * 0.25}
              />
              {Array.from({ length: 14 }, (_, i) => (
                <circle
                  key={i}
                  cx={249 + ((i * 37) % 104)}
                  cy={1093 + ((i * 13) % 21)}
                  r={(1 + (i % 3)) * (0.5 + bloom)}
                  fill="#d1a571"
                  fillOpacity={0.17 + bloom * 0.18}
                  stroke="#af7a47"
                  strokeWidth={0.7}
                  className={pouring ? "coffee-bloom-bubble" : undefined}
                  style={{ animationDelay: `${-i * 0.13}s` }}
                />
              ))}
            </>
          )}
          {pouring && (
            <g className="coffee-brew-ripples">
              <ellipse
                cx={300}
                cy={1100}
                rx={24}
                ry={7}
                fill="none"
                stroke="#e4bd82"
                strokeWidth={1.4}
              />
              <ellipse
                cx={300}
                cy={1100}
                rx={46}
                ry={13}
                fill="none"
                stroke="#d9a367"
                strokeWidth={1}
                opacity={0.6}
              />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}
