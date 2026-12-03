// ఫోన్ / Google calendar లోకి దిగుమతి చేసే .ics file (RFC 5545).
// రోజంతా జరిగే (all-day) events మాత్రమే; తెలుగు శీర్షికలు UTF-8 లో.

export type IcsEvent = {
  uid: string;
  date: Date;          // స్థానిక తేదీ (రోజంతా)
  title: string;
  description?: string;
  remindDayBefore?: boolean;
};

const ymd = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;

/** ICS text లో ప్రత్యేక అక్షరాలు */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** 75 bytes కంటే పొడవైన పంక్తులను మడవడం — తెలుగు అక్షరం (3 bytes) మధ్యలో తెంపకుండా */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // తర్వాతి పంక్తుల ముందు ఒక space వస్తుంది
    if (bytes + b > limit) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(events: IcsEvent[], calName = "రత్నాలబాల — మన తిథులు"): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ratnalabala//tithulu//TE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(calName)}`,
  ];
  for (const e of events) {
    const next = new Date(e.date.getFullYear(), e.date.getMonth(), e.date.getDate() + 1);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}@ratnalabala`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(next)}`,
      `SUMMARY:${esc(e.title)}`,
      "TRANSP:TRANSPARENT",
    );
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
    if (e.remindDayBefore) {
      // ముందు రోజు సాయంత్రం 6 గంటలకు గుర్తు (రోజంతా event మొదలు 00:00 నుంచి −6 గంటలు)
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc("రేపు: " + e.title)}`, "TRIGGER:-PT6H", "END:VALARM");
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function downloadText(text: string, fileName: string, type: string) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
