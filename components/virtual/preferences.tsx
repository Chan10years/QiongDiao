import { ChevronDown } from "lucide-react";
import type { CSSProperties } from "react";
import type { DraftInput } from "@/src/domain/virtual/model";
type Preferences = DraftInput["preferences"];
const dimensions = ["sweetness", "acidity", "body", "alcoholIntensity"] as const;
const labels = { sweetness: "甜度", acidity: "酸度", body: "浓郁度", alcoholIntensity: "酒感" };
export function PreferencesEditor({
  value,
  alcoholic,
  onChange,
}: {
  value: Preferences;
  alcoholic: boolean;
  onChange: (value: Preferences) => void;
}) {
  return (
    <details className="preference-panel">
      <summary>
        口味偏好（可选）
        <ChevronDown size={20} />
      </summary>
      <label className="check-line">
        <input
          type="checkbox"
          checked={value !== null}
          onChange={(e) =>
            onChange(
              e.target.checked
                ? {
                    sweetness: 3,
                    acidity: 3,
                    body: 3,
                    ...(alcoholic ? { alcoholIntensity: 3 } : {}),
                  }
                : null,
            )
          }
        />
        设置这杯的口味目标
      </label>
      {value &&
        dimensions
          .filter((key) => key !== "alcoholIntensity" || alcoholic)
          .map((key) => (
            <label className="preference-row" key={key}>
              {labels[key]}
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={value[key]}
                style={
                  { "--range-fill": `${(((value[key] ?? 3) - 1) / 4) * 100}%` } as CSSProperties
                }
                onChange={(e) => onChange({ ...value, [key]: Number(e.target.value) })}
              />
            </label>
          ))}
    </details>
  );
}
