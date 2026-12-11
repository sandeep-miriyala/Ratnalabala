import type { Metadata } from "next";
import Pustakamala from "./Pustakamala";

export const metadata: Metadata = {
  title: "పుస్తకమాల — చదవండి, మొత్తం వినండి | రత్నాలబాల",
  description: "శైలిమాల పుస్తకాలు ఒకే చోట: పేజీ పేజీ చదవండి, మొత్తం పుస్తకం Microsoft తెలుగు గొంతుతో వినండి, PDF దించుకోండి.",
};

export default function Page() {
  return <Pustakamala />;
}
