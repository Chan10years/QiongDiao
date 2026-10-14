import { useEffect, useState } from "react";
import { TeaTableSetting, TeaTableForeground } from "./tea-table-setting";
import { CoffeeProcessingScene } from "./coffee-processing-scene";
import { CoffeeBrewingScene } from "./coffee-brewing-scene";
import type { CoffeeProcessing } from "./use-coffee-processing";
import { CoffeeHarvestScene } from "./coffee-harvest-scene";
import type { CoffeeHarvest } from "./use-coffee-harvest";
import { CoffeePickingScene } from "./coffee-picking-scene";
import type { OriginGesture } from "./use-origin-gesture";
import { CoffeeOrchard, CoffeeFruitBasket } from "./coffee-containers";

export function CoffeeScene({
  index,
  completed,
  gesture: g,
  processing,
  harvest,
}: {
  index: number;
  completed: boolean;
  gesture: OriginGesture;
  processing: CoffeeProcessing;
  harvest: CoffeeHarvest;
}) {
  const [showPicking, setShowPicking] = useState(index === 0 && harvest.phase === "pick");
  useEffect(() => {
    if (harvest.phase === "pick") return;
    const timer = window.setTimeout(() => setShowPicking(false), 1100);
    return () => clearTimeout(timer);
  }, [harvest.phase]);
  if (index === 0)
    return (
      <>
        <CoffeeOrchard />
        {harvest.phase !== "pick" && <CoffeeHarvestScene harvest={harvest} />}
        {showPicking && (
          <g
            className={
              harvest.phase === "pick" ? "coffee-picking-stage" : "coffee-picking-stage is-leaving"
            }
          >
            <CoffeePickingScene gesture={g} />
          </g>
        )}
        <g
          className="coffee-basket-journey"
          data-layer="coffee-source-fruit-basket"
          style={{
            transform:
              harvest.phase === "pick"
                ? "translate(645px,1360px) scale(1)"
                : ["sort", "focus", "peel"].includes(harvest.phase)
                  ? "translate(225px,1100px) scale(.8)"
                  : "translate(-300px,1100px) scale(.8)",
          }}
        >
          <CoffeeFruitBasket accepted={g.accepted} />
        </g>
      </>
    );
  return (
    <>
      <CoffeeOrchard />
      <TeaTableSetting />
      {index === 1 ? (
        <CoffeeProcessingScene processing={processing} />
      ) : (
        <CoffeeBrewingScene gesture={g} completed={completed} />
      )}
      <TeaTableForeground />
    </>
  );
}
