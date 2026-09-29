import { useId, type CSSProperties } from "react";
import { Check, Droplets } from "lucide-react";
import type { Drink, Portion } from "@/src/domain/virtual/model";

export function PortionControl({
  drink,
  portion,
  capacity,
  onChange,
  onSave,
  onFocus,
  onConfirm,
  disabled = false,
  confirmed = false,
}: {
  drink: Drink;
  portion: Portion;
  capacity: number;
  onChange: (ml: number) => void;
  onSave: () => void;
  onFocus?: () => void;
  onConfirm: () => void;
  disabled?: boolean;
  confirmed?: boolean;
}) {
  const id = useId();
  return (
    <div className="portion-row" onFocusCapture={onFocus} data-confirmed={confirmed}>
      <span
        className="ingredient-drop"
        style={{ "--drink-color": drink.attributes.color ?? "#a8c8c1" } as CSSProperties}
        aria-hidden="true"
      >
        <Droplets size={25} />
      </span>
      <label htmlFor={id} title={drink.name}>
        {drink.name}
      </label>
      <output htmlFor={id}>
        {portion.amountMl}
        <small> ml</small>
      </output>
      <button
        className="icon-button confirm-portion"
        disabled={disabled || confirmed || portion.amountMl === 0}
        onClick={onConfirm}
        aria-label={`${confirmed ? "已注入" : "确认注入"}${drink.name}`}
        title={confirmed ? "已注入" : "确认注入"}
      >
        <Check size={20} />
      </button>
      <input
        id={id}
        className="portion-slider"
        type="range"
        min="0"
        max={Math.max(capacity, portion.amountMl)}
        step="1"
        value={portion.amountMl}
        disabled={disabled || confirmed}
        aria-label={`${drink.name}用量滑杆`}
        style={
          {
            "--range-fill": `${(portion.amountMl / Math.max(capacity, portion.amountMl)) * 100}%`,
          } as CSSProperties
        }
        onChange={(e) => onChange(Number(e.target.value))}
        onBlur={onSave}
      />
    </div>
  );
}
