/* ═══════════════════════════════════════════════════════════════
   మాలల జాబితా — ఒకే చోట (Navbar, ముఖ పేజీ రెండూ ఇదే వాడతాయి)

   కొత్త మాల చేర్చాలా / పేరు మార్చాలా? ఇక్కడ మాత్రమే మార్చండి.
   6 గుంపులు, ఒక్కో గుంపులో గరిష్ఠం 5 (మెనూ సులభంగా): అక్షరాలు · వ్యాకరణం · పద్యాలు · చదువు · కళలు · పంచాంగం
   tone: "maroon" | "gold" | "ink" — globals.css లోని .is-maroon / .is-gold / .is-ink
   ═══════════════════════════════════════════════════════════════ */

import type { SvgIconComponent } from "@yuktishaalaa/yuktai/ui";
import { SpellcheckTwoTone as SpellcheckTwoToneIcon } from "./yuktai-icons";
import { MenuBookTwoTone as MenuBookTwoToneIcon } from "@/lib/yuktai-icons";
import { PaletteTwoTone as PaletteTwoToneIcon } from "@/lib/yuktai-icons";
import { AbcTwoTone as AbcTwoToneIcon } from "./yuktai-icons";
import { GraphicEqTwoTone as GraphicEqTwoToneIcon } from "@/lib/yuktai-icons";
import { TextFieldsTwoTone as TextFieldsTwoToneIcon } from "./yuktai-icons";
import { FormatQuoteTwoTone as FormatQuoteTwoToneIcon } from "./yuktai-icons";
import { JoinFullTwoTone as JoinFullTwoToneIcon } from "./yuktai-icons";
import { CallMergeTwoTone as CallMergeTwoToneIcon } from "./yuktai-icons";
import { AutoStoriesTwoTone as AutoStoriesTwoToneIcon } from "@/lib/yuktai-icons";
import { SelfImprovementTwoTone as SelfImprovementTwoToneIcon } from "@/lib/yuktai-icons";
import { ImportContactsTwoTone as ImportContactsTwoToneIcon } from "@/lib/yuktai-icons";
import { HistoryEduTwoTone as HistoryEduTwoToneIcon } from "@/lib/yuktai-icons";
import { ChromeReaderModeTwoTone as ChromeReaderModeTwoToneIcon } from "@/lib/yuktai-icons";
import { WbSunnyTwoTone as WbSunnyTwoToneIcon } from "@/lib/yuktai-icons";
import { TempleHinduTwoTone as TempleHinduTwoToneIcon } from "@/lib/yuktai-icons";
import { QuizTwoTone as QuizTwoToneIcon } from "@/lib/yuktai-icons";
import { BookmarkTwoTone as BookmarkTwoToneIcon } from "./yuktai-icons";
import { AppsTwoTone as AppsTwoToneIcon } from "@/lib/yuktai-icons";
import { FontDownloadTwoTone as FontDownloadTwoToneIcon } from "./yuktai-icons";
import { ImageTwoTone as ImageTwoToneIcon } from "@/lib/yuktai-icons";
import { MicTwoTone as MicTwoToneIcon } from "@/lib/yuktai-icons";
import { TranslateTwoTone as TranslateTwoToneIcon } from "@/lib/yuktai-icons";
import { VpnKeyTwoTone as VpnKeyTwoToneIcon } from "./yuktai-icons";
import { StyleTwoTone as StyleTwoToneIcon } from "./yuktai-icons";
import { NewspaperTwoTone as NewspaperTwoToneIcon } from "@/lib/yuktai-icons";
import { EventTwoTone as EventTwoToneIcon } from "@/lib/yuktai-icons";
import { SportsEsportsTwoTone as SportsEsportsTwoToneIcon, NumbersTwoTone as NumbersTwoToneIcon, LibraryBooksTwoTone as LibraryBooksTwoToneIcon } from "@/lib/yuktai-icons";

export type Tone = "maroon" | "gold" | "ink";
export type Mala = { label: string; path: string; intro: string; Icon: SvgIconComponent; navLabel?: string };
export type MalaGroup = { label: string; emoji: string; tone: Tone; Icon: SvgIconComponent; items: Mala[] };

export const MALA_GROUPS: MalaGroup[] = [
  {
    label: "అక్షరాలు",
    emoji: "📖",
    tone: "gold",
    Icon: AbcTwoToneIcon,
    items: [
      { label: "అక్షరమాల", path: "/aksharamala", intro: "తెలుగు అక్షరాల అభ్యాసం, అన్వేషణ", Icon: AbcTwoToneIcon },
      { label: "గుణింతమాల", path: "/guninta", intro: "34 వ్యంజనాలు, ప్రతి అక్షరానికి 16 గుణింత రూపాలు", Icon: GraphicEqTwoToneIcon },
      { label: "పదాలమాల", path: "/padalamala", intro: "తెలుగు అక్షరాలతో కూడిన పదాలు — వినవచ్చు", Icon: TextFieldsTwoToneIcon },
      { label: "లిపిమాల", path: "/lipimala", intro: "తెలుగు లిపుల పరిచయం, OCR తో రూపాంతరం", Icon: TranslateTwoToneIcon },
    ],
  },
  {
    label: "వ్యాకరణం",
    emoji: "📖",
    tone: "gold",
    Icon: SpellcheckTwoToneIcon,
    items: [
      { label: "సంధిమాల", path: "/sandhi", intro: "తెలుగు సంధుల అన్వేషణ, అభ్యాసం", Icon: JoinFullTwoToneIcon },
      { label: "సమాసముమాల", path: "/samasa", intro: "తెలుగు సమాసాల అభ్యాసం, అన్వేషణ", Icon: CallMergeTwoToneIcon },
      { label: "సామెతలమాల", path: "/sametalu", intro: "తెలుగు సామెతలు", Icon: FormatQuoteTwoToneIcon },
      { label: "విదురమాల", path: "/rahasyabhasha", intro: "రహస్య భాష శైలుల అన్వేషణ, అభ్యాసం", Icon: VpnKeyTwoToneIcon },
    ],
  },
  {
    label: "పద్యాలు",
    emoji: "📚",
    tone: "maroon",
    Icon: AutoStoriesTwoToneIcon,
    items: [
      { label: "పద్యాలమాల", path: "/poems", intro: "మిరియాల వెంకటరత్నం గారి పద్యాలు", Icon: AutoStoriesTwoToneIcon },
      { label: "మిరా", path: "/mirapoems", intro: "డాక్టర్ శ్రీ మిరియాల రామకృష్ణ గారి పద్యాలు", Icon: SelfImprovementTwoToneIcon },
      { label: "శతకాలమాల", path: "/shatakamu", intro: "ప్రసిద్ధ తెలుగు శతకాల సేకరణ", Icon: ImportContactsTwoToneIcon },
      { label: "స్మృతిమాల", path: "/smruthimala", intro: "జ్ఞాపకాలు, స్మారక పద్యాల సంకలనం", Icon: HistoryEduTwoToneIcon },
      { label: "పరాభవమాల", path: "/parabhava", intro: "ఉగాది శతకం: పరాభవ నామ సంవత్సర స్వాగతం", Icon: WbSunnyTwoToneIcon },
    ],
  },
  {
    label: "చదువు",
    emoji: "📚",
    tone: "maroon",
    Icon: MenuBookTwoToneIcon,
    items: [
      { label: "కథామాల", path: "/kathamala", intro: "నీతికథలు, చిన్న కథల డిజిటల్ సంగ్రహం", Icon: ChromeReaderModeTwoToneIcon },
      { label: "గీతామాల", path: "/geeta", intro: "భగవద్గీత శ్లోకాలు — చదవండి, వినండి", Icon: TempleHinduTwoToneIcon },
      { label: "వాచకమాల", path: "/news", intro: "తెలుగు వార్తలు చదవండి, వినండి", Icon: NewspaperTwoToneIcon },
      { label: "పుస్తకమాల", path: "/pustakamala", intro: "పుస్తకాలు, వ్యాసాలు, మీ రచనలు — చదవండి, వినండి", Icon: LibraryBooksTwoToneIcon },
      { label: "PDF ప్రశ్నోత్తరి", path: "/prashnottari", intro: "మీ తెలుగు PDF పై ప్రశ్నలు — జవాబు పేజీ సంఖ్యతో", Icon: QuizTwoToneIcon },
    ],
  },
  {
    label: "కళలు",
    emoji: "🎨",
    tone: "ink",
    Icon: PaletteTwoToneIcon,
    items: [
      { label: "ఖతిమాల", path: "/khatiMala", intro: "ఉచిత ఆన్‌లైన్ తెలుగు ఎడిటర్ — PDF, Word, పోస్టర్, వీడియో", Icon: FontDownloadTwoToneIcon },
      { label: "చిత్రమాల", path: "/chitramala", intro: "పద్యాలను చిత్రాలుగా, పోస్టర్లుగా మార్చండి", Icon: ImageTwoToneIcon },
      { label: "బొమ్మలమాల", path: "/bommalamala", intro: "తెలుగు పదానికి కార్టూన్ బొమ్మ తయారు చేసి PNGగా దించుకోండి", Icon: ImageTwoToneIcon },
      { label: "స్వరమాల", path: "/swaramala", intro: "చదవండి, వినండి — తెలుగు స్వరాల అనుభవం", Icon: MicTwoToneIcon },
      { label: "శైలిమాల", path: "/shailimala", intro: "ఫాంట్లు, పుస్తకాలు, యాప్, రింగ్‌టోన్లు — ఉచితం", Icon: StyleTwoToneIcon },
    ],
  },
  {
    label: "పంచాంగం",
    emoji: "🌙",
    tone: "ink",
    Icon: EventTwoToneIcon,
    items: [
      { label: "పంచాంగం", path: "/panchangam", intro: "నెల క్యాలెండర్: తిథి, నక్షత్రం, రాహుకాలం, పండుగలు — మీ ఊరి సూర్యోదయం ప్రకారం", Icon: WbSunnyTwoToneIcon },
      { label: "మన తిథులు", path: "/tithulu", intro: "పుట్టినరోజు, పెళ్ళిరోజు — తెలుగు తిథి ప్రకారం ఏటా ఏ తేదీకో", Icon: EventTwoToneIcon },
      { label: "నా చదువు", path: "/my-reading", intro: "మీరు చదివినవి, ఇష్టమైనవి ఒకే చోట", Icon: BookmarkTwoToneIcon },
      { label: "జ్ఞానమాల", navLabel: "జ్ఞానమాల — అన్ని మాలలు ఒకే చోట", path: "/gnanamala", intro: "అన్ని మాలలు ఒకే చోట", Icon: AppsTwoToneIcon },
    ],
  },
  {
    label: "ఆటలు",
    emoji: "",
    tone: "gold",
    Icon: SportsEsportsTwoToneIcon,
    items: [
      { label: "ఆటలమాల", path: "/aatalu", intro: "పిల్లల ఆటలు: బొమ్మలతో, అక్షరాలతో, అంకెలతో — స్థాయిలవారీగా", Icon: SportsEsportsTwoToneIcon },
      { label: "అంకెలమాల", path: "/ankelamala", intro: "ఏ అంకె రాసినా తెలుగు అంకె, తెలుగు మాట, వినండి (1 → ౧ ఒకటి)", Icon: NumbersTwoToneIcon },
    ],
  },
];

export const MALA_COUNT = MALA_GROUPS.reduce((n, g) => n + g.items.length, 0);
export const toneClass = (t: Tone) => `is-${t}`;
