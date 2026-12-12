import type { Metadata } from "next";
import Lab from "./Lab";

/* a working page for comparing link-preview directions; not linked from anywhere */
export const metadata: Metadata = { title: "Preview lab", robots: { index: false, follow: false } };

export default function Page() {
  return <Lab />;
}
