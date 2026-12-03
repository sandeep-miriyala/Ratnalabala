import type { Metadata } from "next";
import TithuluMala from "@/app/components/TithuluMala";

export const metadata: Metadata = {
  title: "మన తిథులు | రత్నాలబాల – జ్ఞానమాల",
  description:
    "పుట్టినరోజు, పెళ్ళిరోజు, పెద్దల స్మరణ — తెలుగు తిథి ప్రకారం ప్రతి సంవత్సరం ఏ తేదీకి వస్తుందో. ఫోన్ calendar లోకి గుర్తులు. అన్నీ మీ పరికరంలోనే.",
};

export default function TithuluPage() {
  return <TithuluMala />;
}
