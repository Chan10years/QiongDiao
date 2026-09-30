"use client";
import { useEffect, useRef } from "react";
import { cloudPresets } from "./cloud-presets";

/** Clouds travel with one wind direction; reroll only after leaving the screen. */
export function OceanMotion() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const surface = container.current;
    if (!surface) return;
    const clouds = [...surface.querySelectorAll<SVGSVGElement>(".ocean-cloud")];
    const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
    const animations: (Animation | undefined)[] = [];
    const settings = clouds.map((_, i) => ({
      width: 0,
      top: 0,
      duration: 0,
      shape: i,
      initial: (i + Math.random() * 0.4) / clouds.length,
    }));
    let alive = true;
    let started = false;
    let width = surface.clientWidth;
    let height = surface.clientHeight;
    const map = surface.parentElement?.querySelector<HTMLImageElement>(".farm-map > img");
    let occupiedRows: boolean[] | null = null;
    const place = (index: number) => {
      const config = settings[index];
      const cloudHeight = (width * config.width * cloudPresets[config.shape].height) / 180;
      const parent = surface.getBoundingClientRect();
      const rect = map?.getBoundingClientRect();
      const top = rect ? rect.top - parent.top : height * 0.3;
      const mapHeight = rect?.height ?? height * 0.4;
      const wanted = index === 3 ? "island" : "ocean";
      const candidates: number[] = [];
      // Scan the cloud's entire vertical footprint against whole horizontal image rows.
      const overlapsIsland = (y: number) => {
        const margin = wanted === "ocean" ? 6 : -4;
        const start = Math.floor(((y - margin - top) / mapHeight) * 128);
        const end = Math.ceil(((y + cloudHeight + margin - top) / mapHeight) * 128);
        for (let row = Math.max(0, start); row <= Math.min(127, end); row++) {
          if (!occupiedRows || occupiedRows[row]) return true;
        }
        return false;
      };
      for (let y = width * 0.3; y + cloudHeight < height - width * 0.22; y += 3) {
        if ((wanted === "island") === overlapsIsland(y)) candidates.push(y);
      }
      const spaced = candidates.filter((y) =>
        settings.every(
          (other, j) =>
            j === index ||
            !other.width ||
            Math.abs(y - (other.top * height) / 100) > cloudHeight + 8,
        ),
      );
      const options = spaced.length ? spaced : candidates;
      const y = options.length ? options[Math.floor(Math.random() * options.length)] : width * 0.3;
      config.top = (y / height) * 100;
      clouds[index].dataset.band = wanted;
      clouds[index].style.top = `${config.top}%`;
    };
    const launch = (index: number, progress = 0, reroll = true) => {
      if (!alive) return;
      animations[index]?.cancel();
      const cloud = clouds[index],
        config = settings[index];
      if (reroll) {
        config.width = 0.14 + (index % 2 ? 0.1 : 0) + Math.random() * 0.07;
        const choices = cloudPresets
          .map((_, i) => i)
          .filter(
            (i) =>
              i !== config.shape && !settings.some((other, j) => j !== index && other.shape === i),
          );
        config.shape = choices[Math.floor(Math.random() * choices.length)];
        config.duration = 26000 + Math.random() * 14000;
        place(index);
      }
      const preset = cloudPresets[config.shape];
      cloud.setAttribute("viewBox", `0 0 180 ${preset.height}`);
      cloud.querySelector("[data-cloud-body]")?.setAttribute("d", preset.body);
      cloud.querySelector("[data-cloud-shade]")?.setAttribute("d", preset.shade);
      cloud.dataset.shape = preset.name;
      cloud.style.width = `${config.width * 100}%`;
      cloud.style.top = `${config.top}%`;
      cloud.style.opacity = "1";
      if (motionPreference.matches) {
        cloud.style.transform = `translateX(${width * config.initial}px)`;
        animations[index] = undefined;
        return;
      }
      const animation = cloud.animate(
        [
          { transform: `translateX(${-width * config.width - 16}px)` },
          { transform: `translateX(${width + 16}px)` },
        ],
        { duration: config.duration, easing: "linear", fill: "both" },
      );
      animation.currentTime = progress * config.duration;
      animation.onfinish = () => launch(index);
      animations[index] = animation;
      if (document.hidden) animation.pause();
    };
    const startClouds = () => {
      if (!alive || started) return;
      started = true;
      clouds.forEach((_, i) => launch(i, settings[i].initial));
    };
    if (map)
      void map
        .decode()
        .then(() => {
          if (!alive) return;
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 128;
          const context = canvas.getContext("2d", { willReadFrequently: true });
          if (!context) return;
          context.drawImage(map, 0, 0, 128, 128);
          const pixels = context.getImageData(0, 0, 128, 128).data;
          occupiedRows = Array.from({ length: 128 }, (_, y) => {
            for (let x = 0; x < 128; x++) if (pixels[(y * 128 + x) * 4 + 3] > 96) return true;
            return false;
          });
        })
        .catch(() => {
          /* Image bounds remain a conservative fallback if decoding fails. */
        })
        .finally(startClouds);
    else startClouds();
    const onPreference = () => {
      if (started) clouds.forEach((_, i) => launch(i, settings[i].initial, false));
    };
    const onVisibility = () =>
      animations.forEach((animation) => {
        if (!animation) return;
        if (document.hidden) animation.pause();
        else animation.play();
      });
    // Preserve progress across width changes; mobile address-bar height changes do not restart clouds.
    const observer = new ResizeObserver(() => {
      if (surface.clientWidth === width && surface.clientHeight === height) return;
      const widthChanged = surface.clientWidth !== width;
      width = surface.clientWidth;
      height = surface.clientHeight;
      if (!started) return;
      clouds.forEach((_, i) => {
        place(i);
        if (widthChanged)
          launch(i, Number(animations[i]?.currentTime ?? 0) / settings[i].duration, false);
      });
    });
    observer.observe(surface);
    motionPreference.addEventListener("change", onPreference);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      observer.disconnect();
      animations.forEach((animation) => animation?.cancel());
      motionPreference.removeEventListener("change", onPreference);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  return (
    <div ref={container} className="ocean-motion" aria-hidden="true">
      {[0, 1, 2, 3].map((position) => (
        <svg
          key={position}
          className="ocean-cloud"
          viewBox={`0 0 180 ${cloudPresets[position].height}`}
          focusable="false"
        >
          <path fill="#f5ffff" data-cloud-body="" d={cloudPresets[position].body} />
          <path fill="#c9f4fb" data-cloud-shade="" d={cloudPresets[position].shade} />
        </svg>
      ))}
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <svg
          key={index}
          className={`ocean-wave ocean-wave-${index}`}
          viewBox="0 0 180 24"
          focusable="false"
        >
          <path
            d="M3 12 Q24 15 40 9 T76 10 T114 9 T151 11 L177 10"
            fill="none"
            stroke="#ecffff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M24 20 Q48 16 68 19 M115 18 L151 17"
            fill="none"
            stroke="#b0f4f7"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}
