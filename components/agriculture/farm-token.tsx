import type { FarmAction, PresetId } from "@/src/domain/agriculture/presets";

/** Separate SVG objects make picking, moving and processing visible without moving the backdrop. */
export function FarmToken({
  preset,
  kind,
  processed = false,
}: {
  preset: PresetId;
  kind: FarmAction;
  processed?: boolean;
}) {
  const leaves = preset === "tea" || preset === "pandan";
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="farm-token-svg">
      {processed && kind === "process" ? (
        <g stroke="#286653" strokeWidth="3">
          <path
            d="M24 25H68L73 82Q48 94 24 82Z"
            fill={preset === "pandan" ? "#cadc9b" : "#fff3dd"}
          />
          <ellipse cx="46" cy="25" rx="22" ry="5" fill="#fffced" />
          <path d="M70 40Q97 38 92 61Q89 72 73 70" fill="none" />
          <path d="M35 39L35 76" stroke="#fffef3" />
        </g>
      ) : preset === "lychee" ? (
        <g stroke="#934534" strokeWidth="2.5">
          <path d="M49 37Q50 19 69 12" fill="none" stroke="#486b3c" strokeWidth="5" />
          <ellipse cx="67" cy="22" rx="18" ry="8" fill="#76a34c" transform="rotate(-25 67 22)" />
          <circle cx="39" cy="58" r="25" fill="#de5b53" />
          <circle
            cx="70"
            cy="64"
            r="20"
            fill={kind === "extract" || processed ? "#fff1d8" : "#ef7970"}
          />
          <path d="M23 48l6-5m7 25l5-4m-17-8l5-4m15-8l5-4m-9 19l5-4" stroke="#ffb1a0" />
        </g>
      ) : preset === "coffee" ? (
        <g
          fill={
            kind === "harvest" || (kind === "select" && !processed)
              ? "#cc4137"
              : processed && kind === "roast"
                ? "#704127"
                : "#a7b484"
          }
          stroke="#634335"
          strokeWidth="3"
        >
          <ellipse cx="35" cy="43" rx="18" ry="23" transform="rotate(-24 35 43)" />
          <ellipse cx="67" cy="59" rx="18" ry="23" transform="rotate(22 67 59)" />
          <path
            d="M31 26Q44 40 37 62M69 39Q57 63 63 78"
            fill="none"
            stroke="#efd5a4"
            strokeWidth="3"
          />
        </g>
      ) : leaves && ((kind === "roll" && processed) || (preset === "tea" && kind === "dry")) ? (
        <g>
          <circle cx="50" cy="50" r="31" fill="#668044" stroke="#235b43" strokeWidth="3" />
          <path
            d="M20 48Q50 24 79 49M22 62Q52 35 78 61"
            fill="none"
            stroke="#b9bf7e"
            strokeWidth="3"
          />
          <path d="M49 19L54 81M20 49L80 53" stroke="#dbbd7c" strokeWidth="4" />
        </g>
      ) : (
        <g fill={processed ? "#849152" : "#5caa63"} stroke="#1c684f" strokeWidth="3">
          <path
            d={
              preset === "pandan"
                ? "M48 90Q7 34 24 8Q50 30 48 90M51 89Q51 16 86 5Q77 55 51 89"
                : "M47 85Q8 70 12 20Q57 22 47 85M48 82Q39 28 88 15Q91 66 48 82"
            }
          />
          <path d="M48 87L25 32M50 87L76 31" fill="none" stroke="#d0dc91" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
