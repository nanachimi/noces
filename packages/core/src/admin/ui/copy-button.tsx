"use client";

import { Button } from "@noces/ui";
import { useState } from "react";
import { useAdminT } from "./i18n-provider";

/** Copies a text; "Copied" for two seconds. */
export function CopyButton({ text, label, testId }: { text: string; label: string; testId?: string }) {
  const t = useAdminT();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      caps
      aria-label={label}
      data-testid={testId}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? t("common.copied") : t("common.copy")}
    </Button>
  );
}
