import type { Metadata } from "next";
import KidsGames from "./KidsGames";

export const metadata: Metadata = {
  title: "ఆటలమాల — పిల్లల తెలుగు ఆటలు | రత్నాలబాల",
  description: "బొమ్మలతో, అక్షరాలతో, అంకెలతో ఆడుతూ తెలుగు నేర్చుకోండి — 5 స్థాయిలు, నక్షత్రాలు.",
};

export default function Page() {
  return <KidsGames />;
}
