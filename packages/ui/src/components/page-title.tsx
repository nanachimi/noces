import type { ReactNode } from "react";
import { cx } from "../cx";
import { Heading } from "./text";

/** Title of a back-office page, its introduction and, on the right, its main action. */
export function PageTitle({ title, intro, action, className }: { title: ReactNode; intro?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <Heading level={1} size="page">
          {title}
        </Heading>
        {intro ? <div className="mt-1 max-w-2xl text-muted">{intro}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
