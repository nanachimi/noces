"use client";

import { useState } from "react";
import { useAdminT } from "./i18n-provider";
import { secondaryButtonClass } from "./classes";

/** Copies a text; "Copied" for two seconds. */
export function CopyButton({ text, label, testId }: { text: string; label: string; testId?: string }) {
  const t = useAdminT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      className={secondaryButtonClass}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? t("common.copied") : t("common.copy")}
    </button>
  );
}
