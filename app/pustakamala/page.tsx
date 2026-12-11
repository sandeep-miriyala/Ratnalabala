import type { Metadata } from "next";
import Pustakamala from "./Pustakamala";

export const metadata: Metadata = {
  title: "పుస్తకమాల — పుస్తకాలు, వ్యాసాలు, మీ రచనలు | రత్నాలబాల",
  description: "పుస్తకాలు, వ్యాసాలు (కృత్రిమ మేధా యుగంలో భారతీయ భాషలకు సవాళ్లు – అవకాశాలు), పాఠకుల రచనలు ఒకే చోట: చదవండి, మొత్తం Microsoft తెలుగు గొంతుతో వినండి, PDF చూడండి. మీ రచన కూడా పంపవచ్చు.",
};

export default function Page() {
  return <Pustakamala />;
}
