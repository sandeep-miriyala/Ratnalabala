// ─────────────────────────────────────────────────────────────────────────────
// మాట (TTS) కోసం మాత్రమే వాక్యాన్ని సరిచేయడం: తెరపై కనిపించే అక్షరాలు మారవు.
//   • తెలుగు అంకెలు (౧౨) → 12: గొంతులు తెలుగు అంకెలను తరచు దాటవేస్తాయి.
//   • Google గొంతు: ృ / ౄ ఒంటరిగా ఉంటే పలకదు → "్రు" / "్రూ" (కృ → క్రు, తెలుగు ఉచ్చారణే),
//     పదం చివర విసర్గ (కః) → "హ".
// ─────────────────────────────────────────────────────────────────────────────

const TE_DIGITS = "౦౧౨౩౪౫౬౭౮౯";

export function speakableTelugu(text: string): string {
  return text.replace(/[౦-౯]/g, (d) => String(TE_DIGITS.indexOf(d)));
}

export function speakableForGoogle(text: string): string {
  return speakableTelugu(text)
    .replace(/ృ/g, "్రు")
    .replace(/ౄ/g, "్రూ")
    .replace(/ః(?=$|[\s,.!?।॥])/g, "హ");
}
