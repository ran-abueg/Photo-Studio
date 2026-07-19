// Filter presets applied globally to all four photos via Konva.Filters.
// Client-only: this module imports konva, so it must stay inside the
// dynamically-loaded editor tree.

import Konva from "konva";
import type { Filter } from "konva/lib/Node";

export type FilterPreset = {
  id: string;
  name: string;
  filters: Filter[];
  /** extra Konva.Image props consumed by the filters (contrast, brightness…) */
  props: Record<string, number>;
};

export const FILTER_PRESETS: FilterPreset[] = [
  { id: "none", name: "None", filters: [], props: {} },
  {
    id: "bw",
    name: "B&W",
    filters: [Konva.Filters.Grayscale],
    props: {},
  },
  {
    id: "sepia",
    name: "Sepia",
    filters: [Konva.Filters.Sepia],
    props: {},
  },
  {
    id: "vintage",
    name: "Vintage",
    filters: [Konva.Filters.Sepia, Konva.Filters.Contrast, Konva.Filters.HSL],
    props: { contrast: -12, saturation: -0.2 },
  },
  {
    id: "bright",
    name: "Bright",
    filters: [Konva.Filters.Brighten],
    props: { brightness: 0.15 },
  },
  {
    id: "noir",
    name: "Noir",
    filters: [Konva.Filters.Grayscale, Konva.Filters.Contrast],
    props: { contrast: 25 },
  },
];
