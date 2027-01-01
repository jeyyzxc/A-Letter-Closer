import React from "react";
import { ArrowRight } from "lucide-react";
import { BackButton } from "../components/ui";

export function StepBar({ back, backLabel, next, nextLabel, children }) {
  return (
    <div className="bar actions-row">
      {back ? (
        <BackButton label={backLabel} onClick={back} className="back" />
      ) : (
        <span>{children}</span>
      )}
      <button type="button" className="primary" onClick={next}>
        {nextLabel}
        <ArrowRight />
      </button>
    </div>
  );
}
