import type { Metadata } from "next";
import Ankelamala from "./Ankelamala";

export const metadata: Metadata = {
  title: "అంకెలమాల — తెలుగు అంకెలు, అంకెల పేర్లు | రత్నాలబాల",
  description: "ఏ అంకె రాసినా తెలుగు అంకె (౧), తెలుగు మాట (ఒకటి), వినండి. 1–100 పట్టిక, బొమ్మలతో లెక్కపెట్టడం.",
};

export default function Page() {
  return <Ankelamala />;
}
