import { FarmTapGuide } from "./farm-tap-guide";
import { useFarmBirdHintSeen } from "./farm-tap-hint";
import Image from "next/image";
const art = (name: string) => `/art/agriculture/tea/${name}.png`;
// Move both basket layers, deposited leaves and drop bounds together.
export const TEA_BASKET_OFFSET_X = -76;
/** Generated raster layers are positioned in the interaction scene's shared coordinate system. */
export function TeaLeaf() {
  return <image href={art("leaf")} x={-55} y={-55} width={110} height={110} />;
}
export function TeaBall({ dry = false, tied = true }: { dry?: boolean; tied?: boolean }) {
  return (
    <image
      href={art(tied ? "ball" : "ball-untied")}
      x={-45}
      y={-45}
      width={90}
      height={90}
      style={dry ? { filter: "saturate(.6) sepia(.25)" } : undefined}
    />
  );
}
export function TeaBasket({ front = false }: { front?: boolean }) {
  return (
    <g>
      {front && (
        <defs>
          <clipPath id="tea-basket-lip">
            <path d="M-110-3Q0 58 110-3V110H-110Z" />
          </clipPath>
        </defs>
      )}
      <image
        href={art("basket")}
        x={-110}
        y={-70}
        width={220}
        height={180}
        preserveAspectRatio="none"
        clipPath={front ? "url(#tea-basket-lip)" : undefined}
      />
    </g>
  );
}
export function TeaBird() {
  const seen = useFarmBirdHintSeen();
  return (
    <>
      <Image
        src={art("bird-reference")}
        width={160}
        height={160}
        alt=""
        draggable={false}
        loading="eager"
        unoptimized
      />
      <svg
        className="farm-tap-bird-hint"
        viewBox="-50 -50 100 120"
        aria-hidden="true"
        focusable="false"
      >
        <FarmTapGuide visible dismissed={seen} label="" />
      </svg>
    </>
  );
}
export function TeaPerch() {
  return (
    <Image
      src={art("perch-reference")}
      width={240}
      height={250}
      alt=""
      draggable={false}
      unoptimized
      loading="eager"
    />
  );
}

/** The tail endpoint shares the bird's beak anchor in the illustrated page layout. */
export function TeaSpeechFrame() {
  return (
    <svg
      className="tea-speech-frame"
      viewBox="0 0 330 160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M48 20H260Q274 20 284 24L330 0L298 42Q300 51 300 65V112Q300 157 254 157H48Q2 157 2 112V65Q2 20 48 20Z"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Complete shrub extends offstage; its petiole stays at the shared picking anchor. */
export function TeaHarvestShrub() {
  return (
    <g pointerEvents="none" data-layer="shrub-back">
      <image
        href={art("shrub-complete-v2")}
        x={-442}
        y={311}
        width={947}
        height={1382}
        preserveAspectRatio="none"
      />
    </g>
  );
}
export function TeaHarvestLeaf() {
  return (
    <g transform="rotate(15) scale(-1 1)">
      <image
        href={art("pick-leaf-reference")}
        x={-175}
        y={-160}
        width={280}
        height={255}
        preserveAspectRatio="none"
      />
    </g>
  );
}
export function TeaHarvestBasket({ front = false }: { front?: boolean }) {
  return (
    <g
      pointerEvents="none"
      data-layer={front ? "basket-front" : "basket-back"}
      transform={`translate(${TEA_BASKET_OFFSET_X} 0)`}
    >
      {front && (
        <defs>
          <clipPath id="tea-harvest-basket-lip">
            <path d="M380 1316Q440 1440 688 1430Q814 1428 895 1370V1680H375Z" />
          </clipPath>
        </defs>
      )}
      <image
        href={art("basket-reference")}
        x={375}
        y={1195}
        width={520}
        height={465}
        preserveAspectRatio="none"
        clipPath={front ? "url(#tea-harvest-basket-lip)" : undefined}
      />
    </g>
  );
}
export function TeaHarvestForeground() {
  return (
    <image
      href={art("foreground-reference")}
      y={514}
      width={862}
      height={1310}
      preserveAspectRatio="none"
      pointerEvents="none"
      className="tea-foreground"
      data-layer="foreground"
    />
  );
}
export function TeaKettle() {
  // Reference kettle uses a taller canvas; the calibrated spout is shared by the pour controller.
  return (
    <image
      href={art("kettle-side-spout")}
      x={-85}
      y={-180}
      width={170}
      height={230}
      preserveAspectRatio="none"
    />
  );
}
export function TeaBranch() {
  return <image href={art("branch")} x={-35} y={8} width={345} height={345} pointerEvents="none" />;
}
export function TeaTray() {
  return (
    <image
      href={art("tray")}
      x={42}
      y={178}
      width={324}
      height={240}
      preserveAspectRatio="none"
      pointerEvents="none"
    />
  );
}
export function TeaCup({ front = false }: { front?: boolean }) {
  return (
    <g data-layer={front ? "cup-front" : "cup-back"} pointerEvents="none">
      {front && (
        <defs>
          <clipPath id="tea-glass-border">
            {/* The rear floor ellipse stays behind the bundle; only the near rim/base cover it. */}
            <path
              clipRule="evenodd"
              fillRule="evenodd"
              d="M117 218Q181 242 246 218H284V370H94V218Z M126 232Q181 245 237 232L224 324Q179 338 137 324Z"
            />
          </clipPath>
        </defs>
      )}
      {front && (
        <path d="M126 232Q181 245 237 232L224 324Q179 338 137 324Z" fill="#d4f6ef" opacity=".18" />
      )}
      <image
        href={art("cup")}
        x={94}
        y={180}
        width={190}
        height={190}
        clipPath={front ? "url(#tea-glass-border)" : undefined}
      />
    </g>
  );
}
