"use client";
import { useEffect, useState, type ComponentProps } from "react";
import { Glass } from "./glass";

type GlassProps = ComponentProps<typeof Glass>;

export function CupTransition(props: GlassProps) {
  const [motion, setMotion] = useState<{
    id: GlassProps["cupId"];
    leaving: GlassProps | null;
    serial: number;
  }>({ id: props.cupId, leaving: null, serial: 0 });
  if (motion.id !== props.cupId) {
    // Snapshot the outgoing liquid as well as its cup; later edits belong to the new cup.
    setMotion({
      id: props.cupId,
      leaving: { ...props, cupId: motion.id, play: false },
      serial: motion.serial + 1,
    });
  }
  useEffect(() => {
    if (!motion.leaving) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () => setMotion((value) => ({ ...value, leaving: null })),
      reduced ? 0 : 760,
    );
    return () => clearTimeout(timer);
  }, [motion.serial, motion.leaving]);
  return (
    <div className="cup-transition" data-cup-id={props.cupId}>
      {motion.leaving && (
        <div key={`out-${motion.serial}`} className="cup-layer cup-leaving" aria-hidden="true">
          <Glass {...motion.leaving} />
        </div>
      )}
      <div
        key={motion.id}
        className={["cup-layer", motion.serial > 0 && "cup-arriving"].filter(Boolean).join(" ")}
      >
        <Glass {...props} />
      </div>
    </div>
  );
}
