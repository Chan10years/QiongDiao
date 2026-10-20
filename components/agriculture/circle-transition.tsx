"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type ComponentProps,
  type CSSProperties,
} from "react";

type Point = { x: number; y: number };
const Navigation = createContext<(href: string, point?: Point) => void>(() => {});
export const useCircleNavigation = () => useContext(Navigation);
const SceneAction = createContext<(action: () => void) => void>((action) => action());
export const useCircleSceneAction = () => useContext(SceneAction);

// Solid underleaves guarantee coverage; edge plants provide distinct silhouettes and pivots.
// Art-directed poses: x/y, rest angle, scale, swing, curve x/y, start, duration, mirror.
// Fixed values keep routes reproducible while avoiding a repeated row or mirrored pair.
const poses = [
  [18, 17, 76, 1.5, -32, 8, -5, 0, 0.82, 1],
  [84, 24, -101, 1.48, 28, -9, 7, 0.06, 0.78, -1],
  [22, 77, -14, 1.52, -23, 11, -4, 0.13, 0.76, 1],
  [82, 78, 17, 1.54, 31, -8, -6, 0.19, 0.76, -1],
  [38, 18, -16, 0.98, 44, 12, 5, 0.08, 0.85, 1],
  [65, 91, 13, 1.04, -22, -10, -5, 0.22, 0.78, -1],
  [-10, 64, -42, 1.08, 46, 10, 21, 0.11, 0.81, 1],
  [111, 40, 142, 0.98, -51, -13, -18, 0.25, 0.75, 1],
];
const leaves = [
  ...[0, 1, 2, 2].map((side, i) => ({
    side,
    lane: 0,
    art: i % 2 ? "solid-emerald" : "solid-jade",
    angle: [90, -90, 0, 180][i % 4],
    kind: "blade",
    swing: i % 2 ? 42 : -42,
  })),
  { side: 3, lane: 0, art: "hanging", kind: "hanging" },
  { side: 2, lane: 0, art: "grass", kind: "grass" },
  { side: 0, lane: 0, art: "branch", kind: "branch" },
  { side: 1, lane: 1, art: "branch", kind: "branch" },
].map((leaf, i) => {
  const [x, y, angle, scale, swing, arcX, arcY, delay, duration, mirror] = poses[i];
  return { ...leaf, x, y, angle, scale, swing, arcX, arcY, delay, duration, mirror };
});

// Keep the existing navigation API; the visual is now a leaf canopy, not an iris.
export function CircleTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const overlay = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ href?: string; from: string } | null>(null);
  const animations = useRef<Animation[]>([]);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animate = useCallback((from: number, to: number, done: () => void) => {
    animations.current.forEach((animation) => animation.cancel());
    const stage = overlay.current?.querySelector<HTMLElement>(".transition-stage");
    const bounds = stage?.getBoundingClientRect();
    const width = bounds?.width || innerWidth,
      height = bounds?.height || innerHeight;
    const pixels = (value: string) =>
      parseFloat(value) *
      (value.includes("cqmax") || value.includes("vmax")
        ? Math.max(width, height) / 100
        : value.includes("cqh") || value.includes("vh")
          ? height / 100
          : value.includes("cqw") || value.includes("vw")
            ? width / 100
            : 1);
    const running: Animation[] = [];
    overlay.current?.querySelectorAll<HTMLElement>(".transition-leaf").forEach((leaf, i) => {
      const pose = leaves[i];
      const style = getComputedStyle(leaf);
      const exitX = pixels(style.getPropertyValue("--exit-x"));
      const exitY = pixels(style.getPropertyValue("--exit-y"));
      const outer: Keyframe[] = [],
        inner: Keyframe[] = [];
      // Build curves once; browser transform animations handle frames without JS style updates.
      for (let step = 0; step <= 32; step++) {
        const progress = from + ((to - from) * step) / 32;
        const travel = 1 - progress,
          bend = Math.sin(progress * Math.PI);
        const x = exitX * travel + ((pose.arcX * width) / 100) * bend;
        const y = exitY * travel + ((pose.arcY * height) / 100) * bend;
        outer.push({
          transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${pose.angle}deg) scale(${pose.scale})`,
        });
        inner.push({ transform: `rotate(${pose.swing * travel}deg) scaleX(${pose.mirror})` });
      }
      const total = to === 1 ? 1200 : 1050;
      const timing: KeyframeAnimationOptions = {
        duration: total * pose.duration,
        delay: total * (to === 1 ? pose.delay : Math.max(0, 1 - pose.delay - pose.duration)),
        easing: to === 1 ? "cubic-bezier(0.22, 0.75, 0.25, 1)" : "cubic-bezier(0.4, 0, 0.25, 1)",
        fill: "both",
      };
      running.push(leaf.animate(outer, timing));
      const img = leaf.querySelector("img");
      if (img) running.push(img.animate(inner, timing));
    });
    animations.current = running;
    void Promise.all(running.map((animation) => animation.finished))
      .then(done)
      .catch(() => {
        // Cancellation during unmount or recovery is expected.
      });
  }, []);
  const reveal = useCallback(() => {
    const current = pending.current;
    if (!current) return;
    if (timer.current) clearTimeout(timer.current);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    if (overlay.current) overlay.current.dataset.phase = "opening";
    animate(1, 0, () => {
      if (overlay.current) overlay.current.style.display = "none";
      pending.current = null;
    });
  }, [animate]);
  useEffect(() => {
    // Mix entry can replace its URL with a session URL; reveal once the source route is left.
    if (pending.current?.href && pathname !== pending.current.from)
      frame.current = requestAnimationFrame(reveal);
  }, [pathname, reveal]);
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      animations.current.forEach((animation) => animation.cancel());
      if (settleTimer.current) clearTimeout(settleTimer.current);
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const cover = useCallback(
    (onCovered: () => void) => {
      overlay.current?.querySelectorAll<HTMLElement>(".transition-leaf").forEach((leaf) => {
        leaf.style.setProperty("--travel", "1");
        leaf.style.setProperty("--bend", "0");
      });
      if (overlay.current) {
        overlay.current.style.display = "block";
        overlay.current.dataset.phase = "closing";
      }
      // Recover instead of leaving the user behind an opaque mask.
      timer.current = setTimeout(reveal, 8000);
      animate(0, 1, () => {
        if (overlay.current) overlay.current.dataset.phase = "covered";
        settleTimer.current = setTimeout(onCovered, 90);
      });
    },
    [animate, reveal],
  );
  const runSceneAction = useCallback(
    (action: () => void) => {
      if (pending.current) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        action();
        return;
      }
      pending.current = { from: pathname };
      cover(() => {
        try {
          action();
        } finally {
          // Let React commit the reset scene under the canopy before revealing it.
          frame.current = requestAnimationFrame(() => {
            frame.current = requestAnimationFrame(reveal);
          });
        }
      });
    },
    [cover, pathname, reveal],
  );
  const navigate = useCallback(
    (href: string) => {
      if (pending.current || pathname === href) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      pending.current = { href, from: pathname };
      router.prefetch(href);
      cover(() => router.push(href));
    },
    [cover, pathname, router],
  );
  return (
    <Navigation.Provider value={navigate}>
      <SceneAction.Provider value={runSceneAction}>{children}</SceneAction.Provider>
      <div
        ref={overlay}
        className="circle-transition"
        aria-hidden="true"
        data-testid="circle-transition"
      >
        <div className="transition-stage">
          {leaves.map((leaf, i) => (
            <div
              key={i}
              className={`transition-leaf transition-leaf-side-${leaf.side} transition-plant-${leaf.kind} transition-plant-lane-${leaf.lane}`}
              style={
                {
                  "--lane": leaf.lane,
                  "--angle": `${leaf.angle}deg`,
                  "--swing": `${leaf.swing}deg`,
                  "--travel": 1,
                  "--bend": 0,
                  "--plant-x": `${leaf.x}%`,
                  "--plant-y": `${leaf.y}%`,
                  "--plant-scale": leaf.scale,
                  "--arc-x": `${leaf.arcX}cqw`,
                  "--arc-y": `${leaf.arcY}cqh`,
                  "--mirror": leaf.mirror,
                } as CSSProperties
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/art/agriculture/transition-${leaf.art}.webp`} alt="" draggable={false} />
            </div>
          ))}
        </div>
      </div>
    </Navigation.Provider>
  );
}

export function CircleLink(props: ComponentProps<typeof Link>) {
  const navigate = useCircleNavigation();
  return (
    <Link
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          props.target === "_blank" ||
          typeof props.href !== "string"
        )
          return;
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        navigate(
          props.href,
          event.detail === 0
            ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
            : { x: event.clientX, y: event.clientY },
        );
      }}
    />
  );
}
