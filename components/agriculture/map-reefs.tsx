"use client";

import { useEffect, useState } from "react";

// Coastal pockets keep random decorations off the farms and inside the map viewport.
const coastalPockets = [
  [
    [27, 14],
    [36, 12],
  ],
  [
    [52, 9],
    [67, 5],
  ],
  [
    [86, 5],
    [94, 10],
  ],
  [
    [97, 29],
    [89, 35],
  ],
  [
    [81, 54],
    [77, 63],
  ],
  [
    [62, 79],
    [49, 87],
  ],
  [
    [30, 88],
    [19, 82],
  ],
  [
    [4, 57],
    [8, 72],
  ],
] as const;

interface Reef {
  x: number;
  y: number;
  width: number;
  rotation: number;
  flipped: boolean;
}

export function MapReefs() {
  const [reefs, setReefs] = useState<Reef[]>([]);

  useEffect(() => {
    // Generate after hydration, once per map visit; hovering must not move the rocks.
    const next = coastalPockets.map((pocket) => {
      const [x, y] = pocket[Math.floor(Math.random() * pocket.length)];
      return {
        x: x + (Math.random() - 0.5) * 1.2,
        y: y + (Math.random() - 0.5) * 1.2,
        width: 3.8 + Math.random() * 1.4,
        rotation: (Math.random() - 0.5) * 26,
        flipped: Math.random() > 0.5,
      };
    });
    queueMicrotask(() => setReefs(next));
  }, []);

  return (
    <div className="farm-map-reefs" aria-hidden="true">
      {reefs.map((reef, index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={index}
          src="/art/agriculture/map-reef-top-v2.png"
          alt=""
          draggable={false}
          style={{
            left: `${reef.x}%`,
            top: `${reef.y}%`,
            width: `${reef.width}%`,
            transform: `translate(-50%, -50%) rotate(${reef.rotation}deg) scaleX(${reef.flipped ? -1 : 1})`,
          }}
        />
      ))}
    </div>
  );
}
