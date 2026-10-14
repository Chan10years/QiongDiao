"use client";
import { RecipeReference } from "./recipe-reference";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardList } from "lucide-react";
import {
  portionAmount,
  portionUnit,
  preparationPortions,
  type MixResult,
} from "@/src/domain/virtual/model";
import { estimateMix } from "@/src/domain/virtual/estimate";
import { Scene } from "./scene";
import { Glass } from "./glass";

// This guide reads the immutable result, never an autosaving draft or a later AI proposal.
export function MakingGuide({ result, onClose }: { result: MixResult; onClose: () => void }) {
  const used = preparationPortions(result.portions);
  const [owned, setOwned] = useState<string[]>([]);
  const [step, setStep] = useState(-1);
  const material = (id: string) => result.materials.find((item) => item.id === id)!;
  const finished = step > used.length;
  const ready = owned.length === used.length;
  const included = new Set(
    used.slice(0, Math.max(0, step + 1)).map((portion) => portion.materialId),
  );
  // Keep every material in the estimate contract, zeroing the steps not reached yet.
  const shown = result.portions.map((portion) =>
    included.has(portion.materialId)
      ? portion
      : {
          ...portion,
          amountMl: 0,
        },
  );
  const appearance = estimateMix(
    result.materials,
    {
      cupId: result.cup.id,
      preferences: null,
      portions: shown,
    },
    false,
  );
  return (
    <Scene
      title="把这一杯，做出来"
      subtitle={`当前配方 · ${result.totalMl} ml`}
      onBack={onClose}
      className="making-page"
      panelTitle="实际制作指南"
      visual={
        <div className="result-visual">
          <Glass
            cupId={result.cup.id}
            portions={shown}
            materials={result.materials}
            color={appearance.estimatedColor}
            opacity={appearance.estimatedOpacity}
          />
          <p className="volume-readout">
            {step < 0
              ? "先核对手边材料"
              : finished
                ? "本次制作已完成"
                : `本步完成后的杯中示意 · ${Math.min(step + 1, used.length + 1)} / ${used.length + 1}`}
          </p>
        </div>
      }
    >
      <section className="making-content">
        <RecipeReference recipe={result.referenceRecipe} />
        {result.materials.some(
          (item) =>
            used.some((p) => p.materialId === item.id) &&
            ["hainan-pandan-liquid", "hainan-coconut-milk"].includes(item.catalogId ?? ""),
        ) && (
          <p>
            从已备好的饮品基底开始：
            <a
              href="https://www.greedygirlgourmet.com/homemade-pandan-juice-recipe/"
              target="_blank"
              rel="noreferrer"
            >
              斑兰原液
            </a>
            指叶片加水打浆过滤的汁液，不是糖浆或浓缩香精；
            <a
              href="https://drivemehungry.com/how-to-make-homemade-coconut-milk-with-fresh-or-shredded-coconut/"
              target="_blank"
              rel="noreferrer"
            >
              椰奶
            </a>
            来自椰肉加水打浆过滤，不是透明椰子水。采摘数量和演示时长不是真实加工参数。
          </p>
        )}
        {step < 0 ? (
          <>
            <h2>
              <ClipboardList size={22} /> 核对这次要用的材料
            </h2>
            <p>
              备好干净的量具、搅拌勺与至少 {result.cup.capacityMl} ml
              的杯子。逐项核对实际持有、可直接饮用的液体。
            </p>
            {used.map((portion) => {
              const item = material(portion.materialId);
              return (
                <label className="making-material" key={item.id}>
                  <input
                    type="checkbox"
                    checked={owned.includes(item.id)}
                    onChange={(event) =>
                      setOwned(
                        event.target.checked
                          ? [...owned, item.id]
                          : owned.filter((id) => id !== item.id),
                      )
                    }
                  />
                  <span>
                    <strong>
                      {item.name} · {portionAmount(portion)} {portionUnit(portion)}
                    </strong>
                    <small>
                      {item.source === "hainan_catalog"
                        ? "虚拟选用：需实际备齐对应的成品基底"
                        : "核对手边材料与配方一致"}
                    </small>
                  </span>
                </label>
              );
            })}
            <p className="farm-note">
              使用按标签处理妥当的成品基底。这份指南从备好的液体开始；农业演示里的生果、鲜叶和生豆不能直接替代。
            </p>
            <button className="primary" disabled={!ready} onClick={() => setStep(0)}>
              材料已备齐，开始制作 <ArrowRight />
            </button>
          </>
        ) : finished ? (
          <>
            <h2>这一杯，亲手完成了</h2>
            <p>本次制作完成。如果换了材料或用量，请先返回工作台修正配方。</p>
            <button className="primary" onClick={onClose}>
              <Check />
              返回结果
            </button>
          </>
        ) : (
          <>
            <p className="farm-eyebrow">
              实际操作 · {step + 1} / {used.length + 1}
            </p>
            <h2>
              {step < used.length
                ? `量取并加入${material(used[step].materialId).name}`
                : "轻轻搅拌，完成这一杯"}
            </h2>
            <p>
              {step < used.length
                ? `用量具量取 ${used[step].amountMl} ml ${material(used[step].materialId).name}，缓慢倒入杯中。`
                : "用干净的搅拌勺轻轻混合；含气饮品慢慢倒入，避免剧烈搅拌。"}
            </p>
            <p className="farm-note">
              指南采用本次预览中的配方。如需更改材料或用量，返回结果页调整后再生成指南。
            </p>
            <div className="island-actions">
              <button className="primary" onClick={() => setStep(step + 1)}>
                这一步完成了 <ArrowRight />
              </button>
              <button onClick={() => setStep(step - 1)}>
                <ArrowLeft />
                上一步
              </button>
            </div>
          </>
        )}
      </section>
    </Scene>
  );
}
