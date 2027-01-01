import { lazy } from "react";

export const GIFT_STUDIO_COMPONENTS = {
  flowers: lazy(() =>
    import("./FlowersStudio").then((m) => ({ default: m.FlowersStudio })),
  ),
  chocolates: lazy(() =>
    import("./ChocolatesStudio").then((m) => ({ default: m.ChocolatesStudio })),
  ),
  musicBox: lazy(() =>
    import("./MusicBoxStudio").then((m) => ({ default: m.MusicBoxStudio })),
  ),
  balloons: lazy(() =>
    import("./BalloonsStudio").then((m) => ({ default: m.BalloonsStudio })),
  ),
  cake: lazy(() =>
    import("./CakeStudio").then((m) => ({ default: m.CakeStudio })),
  ),
  teddyBear: lazy(() =>
    import("./TeddyBearStudio").then((m) => ({ default: m.TeddyBearStudio })),
  ),
  book: lazy(() =>
    import("./BookStudio").then((m) => ({ default: m.BookStudio })),
  ),
  necklace: lazy(() =>
    import("./NecklaceStudio").then((m) => ({ default: m.NecklaceStudio })),
  ),
  drawing: lazy(() =>
    import("./DrawingStudio").then((m) => ({ default: m.DrawingStudio })),
  ),
};
