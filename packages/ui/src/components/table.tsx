import type { ComponentProps } from "react";
import { cx } from "../cx";

/* Tables of the back-office: a card that scrolls sideways on small screens, small-capitals headers. */

export function Table({ className, frameClassName, ...props }: ComponentProps<"table"> & { frameClassName?: string }) {
  return (
    <div className={cx("overflow-x-auto rounded-card border border-border bg-surface", frameClassName)}>
      <table {...props} className={cx("w-full text-left", className)} />
    </div>
  );
}

export function THead({ className, ...props }: ComponentProps<"thead">) {
  return <thead {...props} className={cx("border-b border-border text-sm tracking-[0.1em] text-muted uppercase", className)} />;
}

export function TBody({ className, ...props }: ComponentProps<"tbody">) {
  return <tbody {...props} className={cx("divide-y divide-border", className)} />;
}

export function Th({ className, ...props }: ComponentProps<"th">) {
  return <th scope="col" {...props} className={cx("p-4 font-semibold", className)} />;
}

export function Td({ className, ...props }: ComponentProps<"td">) {
  return <td {...props} className={cx("p-4", className)} />;
}
