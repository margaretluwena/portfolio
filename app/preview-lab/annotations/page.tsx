import type { Metadata } from "next";
import Annotations from "./Annotations";

/* a working page for comparing margin-annotation concepts (Shub's 2026-12-08 review); not linked from anywhere */
export const metadata: Metadata = { title: "Annotation lab", robots: { index: false, follow: false } };

export default function Page() {
  return <Annotations />;
}
