import { useId, type CSSProperties } from "react";
import { Check, Droplets } from "lucide-react";
import { portionAmount, portionUnit, type Drink, type Portion } from "@/src/domain/virtual/model";

export function PortionControl({
  drink,
  portion,
  capacity,
  onChange,
  onSave,
  onFocus,
  onConfirm,
  disabled = false,
  confirmDisabled = false,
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
  confirmDisabled?: boolean;
  confirmed?: boolean;
}) {
  const id = useId();
  const quantity = portionAmount(portion);
  const max = capacity;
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
        {quantity}
        <small> {portionUnit(portion)}</small>
      </output>
      <button
        className="icon-button confirm-portion"
        disabled={disabled || confirmDisabled || confirmed || quantity === 0}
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
        max={Math.max(max, quantity)}
        step="1"
        value={quantity}
        disabled={disabled || confirmed}
        aria-label={`${drink.name}用量滑杆`}
        style={
          {
            "--range-fill": `${(quantity / Math.max(max, quantity)) * 100}%`,
          } as CSSProperties
        }
        onChange={(e) => onChange(Number(e.target.value))}
        onBlur={onSave}
      />
    </div>
  );
}
