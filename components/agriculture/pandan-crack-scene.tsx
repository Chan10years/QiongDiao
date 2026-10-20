import { FarmTapGuide } from "./farm-tap-guide";
import { MaterialDish } from "./origin-art";
import { PandanSprite } from "./pandan-art";
import type { PandanGesture } from "./use-pandan-gesture";
import { PandanMilkArrival } from "./pandan-milk-art";

export function PandanCrackScene({
  gesture: g,
  action,
}: {
  gesture: PandanGesture;
  action: string;
}) {
  return (
    <g
      className={`pandan-crack-scene${g.accepted ? "is-opening" : ""}`}
      data-testid="pandan-crack-scene"
    >
      <defs>
        <radialGradient id="pandan-coconut-contact">
          <stop offset="0" stopColor="#70401b" stopOpacity=".5" />
          <stop offset=".55" stopColor="#8b501e" stopOpacity=".3" />
          <stop offset="1" stopColor="#9c6228" stopOpacity="0" />
        </radialGradient>
      </defs>
      {g.accepted && <PandanMilkArrival />}
      <g className="pandan-juice-tray-entry">
        <g className="pandan-crack-pile" pointerEvents="none">
          {/* The broad tray sits behind and to the left of the single foreground fruit. */}
          <g transform="translate(310 1190) scale(2.25)">
            <MaterialDish />
          </g>
          <ellipse cx={310} cy={1310} rx={174} ry={30} fill="url(#pandan-coconut-contact)" />
          <PandanSprite name="coconut-pile" x={140} y={1070} width={340} height={260} />
        </g>
      </g>
      <g className="pandan-juice-tray-entry">
        {/* The contact shadow stays on the table when the interactive fruit lifts away. */}
        <ellipse
          className="pandan-coconut-table-shadow"
          cx={620}
          cy={1466}
          rx={84}
          ry={19}
          fill="url(#pandan-coconut-contact)"
          pointerEvents="none"
        />
        <g className="pandan-crack-focus">
          <g
            role="button"
            tabIndex={g.accepted ? -1 : 0}
            aria-label={action}
            aria-describedby="pandan-key-help"
            data-testid="pandan-object"
            className="pandan-object"
            {...g.handlers}
          >
            <rect x={-85} y={-100} width={170} height={200} fill="transparent" />
            {/* The single fruit matches the painted pile; keep this node through opening. */}
            <g className="pandan-crack-whole">
              <g transform="translate(0 -12) rotate(-65)">
                <PandanSprite name="coconut" x={-65} y={-78} width={130} height={156} />
              </g>
            </g>
            {g.accepted && (
              <g className="pandan-crack-halves" pointerEvents="none">
                <g className="pandan-half-left">
                  <PandanSprite name="coconut-half" x={-60} y={-65} width={120} height={140} />
                </g>
                <g className="pandan-half-right">
                  <g transform="scale(-1 1)">
                    <PandanSprite name="coconut-half" x={-60} y={-65} width={120} height={140} />
                  </g>
                </g>
              </g>
            )}
          </g>
          <FarmTapGuide x={75} y={45} visible={!g.accepted && !g.holding} />
        </g>
      </g>
    </g>
  );
}
