# Standalone coastal reef sprite

Generated with built-in image_gen from `map.webp` as a style reference.
Output: `exec-67c4e048-a2f2-422e-87ab-edd609354772.png`, saved as `map-reef-v1.png`.

Prompt: One isolated three-boulder coastal rock cluster matching the original map's grey rocks. Muted sage-grey and warm grey facets, pale sunlit faces and dark grey-green shaded faces, simple clean 2D vector-like cartoon shapes, slight overhead map view. True transparent background. Only rocks: no island, sand, greenery, water, foam, cast shadow or text.

Used by `MapReefs` as an independent non-interactive layer. Eight coastal pockets each choose one of two positions, with small random position/size/rotation/mirroring variation on each mount. The island image remains unchanged. Random values are created after hydration and stay stable while interacting with the map.
