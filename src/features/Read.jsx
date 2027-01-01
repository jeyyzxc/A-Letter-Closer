import React, { Suspense, lazy, useEffect, useState } from "react";
import { TimeCapsuleWaitingStage } from "./CalendarUi";
import { Loading, Unavailable } from "../components/ui";

const LazyReveal = lazy(() =>
  import("./Opening").then((m) => ({ default: m.Reveal })),
);

export function Receiver({ token, design }) {
  const [currentDesign, setCurrentDesign] = useState(design);
  const [error, setError] = useState(null);

  useEffect(() => {
    setCurrentDesign(design);
    setError(null);
  }, [design, token]);

  if (error) return <Unavailable shared error={error} />;
  if (currentDesign?.locked) {
    return (
      <TimeCapsuleWaitingStage
        token={token}
        design={currentDesign}
        onUnlocked={(unlocked) => setCurrentDesign(unlocked)}
      />
    );
  }
  return (
    <Suspense fallback={<Loading />}>
      <LazyReveal token={token} design={currentDesign} onError={setError} />
    </Suspense>
  );
}
