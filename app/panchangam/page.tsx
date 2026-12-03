import type { Metadata } from "next";
import PanchangamMala from "@/app/components/PanchangamMala";

export const metadata: Metadata = {
  title: "పంచాంగం | రత్నాలబాల – జ్ఞానమాల",
  description:
    "తెలుగు పంచాంగం క్యాలెండర్: ప్రతి రోజు తిథి, నక్షత్రం, యోగం, కరణం, సూర్యోదయం, రాహుకాలం, వర్జ్యం, పండుగలు — మీ ఊరి సూర్యోదయం ప్రకారం. పంచాంగం ఎలా లెక్కిస్తారో గైడ్ కూడా.",
};

export default function PanchangamPage() {
  return <PanchangamMala />;
}
