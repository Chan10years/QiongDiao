/** A growing granular mound: both footprint and height change as material is added. */
export function CoffeeGrounds({
  progress,
  x = 580,
  baseline = 1350,
}: {
  progress: number;
  x?: number;
  baseline?: number;
}) {
  const amount = Math.max(0, Math.min(1, progress));
  const width = Math.sqrt(amount) * 55;
  const height = Math.sqrt(amount) * 82;
  const count = Math.ceil(amount * 380);
  const fraction = (v: number) => v - Math.floor(v);
  return (
    <g
      data-testid="coffee-grounds-mound"
      data-particles={count}
      data-width={width.toFixed(2)}
      data-height={height.toFixed(2)}
      pointerEvents="none"
    >
      {amount > 0 && (
        <>
          <path
            d={`M${x - width} ${baseline}Q${x - width * 0.62} ${baseline - height * 0.22} ${x - width * 0.28} ${baseline - height * 0.65}Q${x - width * 0.07} ${baseline - height * 1.08} ${x + width * 0.13} ${baseline - height * 0.91}Q${x + width * 0.55} ${baseline - height * 0.42} ${x + width} ${baseline}Q${x} ${baseline + 10 * amount} ${x - width} ${baseline}Z`}
            fill="#6f462c"
          />
          <path
            d={`M${x - width * 0.28} ${baseline - height * 0.65}Q${x - width * 0.07} ${baseline - height * 1.08} ${x + width * 0.13} ${baseline - height * 0.91}L${x + width} ${baseline}Q${x + width * 0.1} ${baseline - height * 0.12} ${x - width * 0.28} ${baseline - height * 0.65}Z`}
            fill="#98613a"
            opacity={0.55}
          />
          {Array.from({ length: count }, (_, i) => {
            const dx = (fraction(i * 0.61803398875 + 0.29) * 2 - 1) * width;
            const envelope = Math.max(0, 1 - Math.abs(dx / width));
            const y = baseline - height * envelope * fraction(i * 0.41421356237 + 0.17);
            return (
              <ellipse
                key={i}
                cx={x + dx}
                cy={y}
                rx={0.6 + fraction(i * 0.37) * 1.3}
                ry={0.5 + fraction(i * 0.23) * 0.8}
                fill={["#bd8950", "#4e3020", "#925e37", "#d19b61"][i % 4]}
              />
            );
          })}
        </>
      )}
    </g>
  );
}
