/** 0-9 → ౦-౯ (తెలుగు అంకెలు) */
export const toTeluguDigits = (s: string) => s.replace(/[0-9]/g, (d) => String.fromCharCode(0x0c66 + Number(d)));
