const art = "/art/agriculture";

// Reuse the finished tea/lychee artwork; only coffee-specific objects are generated anew.
export const COFFEE_ART = {
  backdrop: `${art}/tea/backdrop-reference.png`,
  branch: `${art}/coffee/cartoon/branch.webp`,
  cherry: `${art}/coffee/cartoon/cherry.webp`,
  basket: `${art}/lychee/basket.png`,
  tray: `${art}/coffee/cartoon/tray-v2.webp`,
  roaster: `${art}/coffee/cartoon/roaster.webp`,
  "beans-heap-green": `${art}/coffee/cartoon/beans-heap-green-v2.webp`,
  "bean-single-green": `${art}/coffee/cartoon/bean-single-green-v2.webp`,
  "bean-green": `${art}/coffee/cartoon/bean-green.webp`,
  "bean-roasted": `${art}/coffee/cartoon/bean-roasted.webp`,
  grounds: `${art}/coffee/cartoon/grounds.webp`,
  "grounds-bed": `${art}/coffee/cartoon/grounds-bed.webp`,
  grinder: `${art}/coffee/cartoon/grinder.webp`,
  dripper: `${art}/coffee/cartoon/dripper.webp`,
  cup: `${art}/tea/cup.png`,
  kettle: `${art}/tea/kettle-side-spout.png`,
} as const;

export const COFFEE_PRELOAD = [
  ...Object.values(COFFEE_ART),
  `${art}/tea/worktable-reference.png`,
  `${art}/tea/packing-shrubs.png`,
  `${art}/tea/packing-foreground.png`,
];
