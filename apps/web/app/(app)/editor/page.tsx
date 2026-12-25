import React from "react";
import { InBrowser } from "@/components/ui/InBrowser";
import { AddressedEditor } from "./AddressedEditor";

const loading = (
  <div className="grid h-dvh place-items-center p-8 text-center text-sm text-text-secondary">
    <h1 className="sr-only">Figure editor</h1>
    <p role="status">The figure is loading.</p>
  </div>
);

/** One finished page for all figures: next.config.ts leads "/editor/<figure>" here. */
export default function EditorPage() {
  return <InBrowser fallback={loading}><AddressedEditor /></InBrowser>;
}
