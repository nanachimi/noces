"use client";

import { Button, Dialog, Heading, Text } from "@noces/ui";
import { useRef, useState } from "react";

/** The modal window of the catalogue: a button opens it, focus comes back to the button. */
export function DialogDemo({ labels }: { labels: { open: string; title: string; text: string; close: string } }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={opener} type="button" variant="secondary" onClick={() => setOpen(true)} data-testid="design-dialog-open">
        {labels.open}
      </Button>
      <Dialog
        open={open}
        labelledBy="design-dialog-title"
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
      >
        <Heading level={2} size="subsection" id="design-dialog-title">
          {labels.title}
        </Heading>
        <Text className="mt-2 mb-6">{labels.text}</Text>
        <form method="dialog">
          <Button type="submit" autoFocus>
            {labels.close}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
