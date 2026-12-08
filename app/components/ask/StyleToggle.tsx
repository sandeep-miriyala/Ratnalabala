"use client";

/* Navbar లో "చాట్ | క్లాసిక్": ముఖ పేజీ ఏ రూపంలో తెరుచుకోవాలో పాఠకుడే ఎంచుకుంటారు.
   వేరే పేజీ నుంచి నొక్కితే ముఖ పేజీకి వెళ్తుంది. */

import { usePathname, useRouter } from "next/navigation";
import { useSiteStyle, type SiteStyle } from "@/lib/ask/style";
import { ChatIcon, GridIcon } from "@yuktishaalaa/yuktai/icons";

const OPTIONS: { id: SiteStyle; label: string; icon: React.ReactNode }[] = [
  { id: "chat", label: "చాట్", icon: <ChatIcon size={18} /> },
  { id: "classic", label: "క్లాసిక్", icon: <GridIcon size={18} /> },
];

export default function StyleToggle({ compact = false }: { compact?: boolean }) {
  const { style, setStyle } = useSiteStyle();
  const path = usePathname();
  const router = useRouter();
  const home = path === "/";
  const pick = (id: SiteStyle) => {
    setStyle(id);
    if (!home) router.push("/");
    else window.scrollTo({ top: 0 });
  };
  return (
    <div className="rb-style-toggle" role="group" aria-label="ముఖ పేజీ రూపం">
      {OPTIONS.map(({ id, label, icon }) => (
        <button key={id} type="button" aria-pressed={home && style === id} onClick={() => pick(id)} aria-label={compact ? label : undefined} title={compact ? `${label} రూపం` : undefined}>
          <span aria-hidden>{icon}</span>
          {!compact && <span>{label}</span>}
        </button>
      ))}
    </div>
  );
}
