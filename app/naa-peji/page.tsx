import type { Metadata } from "next";
import MyPage from "./MyPage";

export const metadata: Metadata = {
  title: "నా పేజీ | రత్నాలబాల – జ్ఞానమాల",
  description: "ప్రవేశించాక: నా ఫోటో, నా అక్షరాల settings, పదం కోసం బొమ్మ పంపడం.",
  robots: { index: false },
};

export default function Page() {
  return <MyPage />;
}
