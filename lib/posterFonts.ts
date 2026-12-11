// పోస్టర్ ఫాంట్లు — api/main.py FONT_CATALOG / FONT_FILES నుంచి (ఇటాలిక్, పి వి నరసింహారావు ఫాంట్ తప్ప).
// main.py లో ఫాంట్ జాబితా మారితే దీన్నీ మార్చండి. పోస్టర్ వాడేవి: lib/today.ts POSTER_FONT_ORDER లోని 10 మాత్రమే.
export type PosterFont = { label: string; value: string; file: string; weight: number };
export const POSTER_FONTS: PosterFont[] = [
 {
  "label": "నోటో సాన్స్ తెలుగు",
  "value": "Noto Sans Telugu",
  "file": "NotoSansTelugu-Regular.woff2",
  "weight": 400
 },
 {
  "label": "గురజాడ",
  "value": "Gurajada",
  "file": "Gurajada-Regular.ttf",
  "weight": 400
 },
 {
  "label": "ఎన్‌టిఆర్",
  "value": "NTR",
  "file": "NTR-Regular.ttf",
  "weight": 400
 },
 {
  "label": "రమణీయ",
  "value": "Ramaneeya",
  "file": "RamaneeyaWin.ttf",
  "weight": 400
 },
 {
  "label": "వేటూరి",
  "value": "Veturi",
  "file": "Veturi.ttf",
  "weight": 400
 },
 {
  "label": "సిరివెన్నెల",
  "value": "Sirivennela",
  "file": "Sirivennela.ttf",
  "weight": 400
 },
 {
  "label": "చతుర (Thin)",
  "value": "Chathura-Thin",
  "file": "Chathura-Thin.ttf",
  "weight": 200
 },
 {
  "label": "చతుర (Light)",
  "value": "Chathura-Light",
  "file": "Chathura-Light.ttf",
  "weight": 300
 },
 {
  "label": "చతుర (Regular)",
  "value": "Chathura-Regular",
  "file": "Chathura-Regular.ttf",
  "weight": 400
 },
 {
  "label": "చతుర (Bold)",
  "value": "Chathura-Bold",
  "file": "Chathura-Bold.ttf",
  "weight": 700
 },
 {
  "label": "చతుర (ExtraBold)",
  "value": "Chathura-ExtraBold",
  "file": "Chathura-ExtraBold.ttf",
  "weight": 800
 },
 {
  "label": "రామరాజ",
  "value": "Ramaraja",
  "file": "Ramaraja-Regular.ttf",
  "weight": 400
 },
 {
  "label": "రవి ప్రకాష్",
  "value": "RaviPrakash",
  "file": "RaviPrakash.ttf",
  "weight": 400
 },
 {
  "label": "తెనాలి రామకృష్ణ",
  "value": "TenaliRamakrishna",
  "file": "TenaliRamakrishna-Regular.ttf",
  "weight": 400
 },
 {
  "label": "తిమ్మన",
  "value": "Timmana",
  "file": "TimmanaRegular.ttf",
  "weight": 400
 },
 {
  "label": "టానా",
  "value": "TANA",
  "file": "TANA.ttf",
  "weight": 400
 },
 {
  "label": "గిడుగు",
  "value": "Gidugu",
  "file": "Gidugu.otf",
  "weight": 400
 },
 {
  "label": "లక్కిరెడ్డి",
  "value": "LakkiReddy",
  "file": "LakkiReddy.ttf",
  "weight": 400
 },
 {
  "label": "నందకం",
  "value": "Nandakam",
  "file": "Nandakam.otf",
  "weight": 400
 },
 {
  "label": "పెద్దన",
  "value": "Peddana",
  "file": "Peddana-Regular.ttf",
  "weight": 400
 },
 {
  "label": "పురుషోత్తమ",
  "value": "Purushothamaa",
  "file": "Purushothamaa.otf",
  "weight": 400
 },
 {
  "label": "రామభద్ర",
  "value": "Ramabhadra",
  "file": "Ramabhadra.otf",
  "weight": 400
 },
 {
  "label": "శ్రీ కృష్ణదేవరాయ",
  "value": "SreeKrushnadevaraya",
  "file": "Sree Krushnadevaraya.otf",
  "weight": 400
 },
 {
  "label": "సురన్న (Regular)",
  "value": "Suranna-Regular",
  "file": "Suranna Regular.otf",
  "weight": 400
 },
 {
  "label": "సురన్న (Bold)",
  "value": "Suranna-Bold",
  "file": "Suranna Bold.otf",
  "weight": 700
 },
 {
  "label": "సురవరం",
  "value": "Suravaram",
  "file": "Suravaram.otf",
  "weight": 400
 },
 {
  "label": "పొన్నల",
  "value": "Ponnala-Regular",
  "file": "Ponnala-Regular.ttf",
  "weight": 400
 },
 {
  "label": "అన్నమయ్య",
  "value": "Annamayya",
  "file": "Annamayya.otf",
  "weight": 400
 },
 {
  "label": "అన్నమయ్య (Bold)",
  "value": "Annamayya-Bold",
  "file": "AnnamayyaBold.otf",
  "weight": 700
 },
 {
  "label": "ధూర్జటి",
  "value": "Dhurjati",
  "file": "Dhurjati.otf",
  "weight": 400
 },
 {
  "label": "జిమ్స్",
  "value": "JIMS",
  "file": "JIMS.otf",
  "weight": 400
 },
 {
  "label": "కనకదుర్గ",
  "value": "KanakaDurga",
  "file": "KanakaDurga.otf",
  "weight": 400
 },
 {
  "label": "మండలి (Regular)",
  "value": "Mandali-Regular",
  "file": "Mandali-Regular.otf",
  "weight": 400
 },
 {
  "label": "మండలి (Bold)",
  "value": "Mandali-Bold",
  "file": "Mandali-Bold.otf",
  "weight": 700
 },
 {
  "label": "పొట్టి శ్రీరాములు",
  "value": "PottiSreeramulu",
  "file": "Potti Sreeramulu.otf",
  "weight": 400
 },
 {
  "label": "తిరొ సుందర తెలుగు",
  "value": "TiroSundaraTelugu-Regular",
  "file": "TiroSundaraTelugu-Regular.ttf",
  "weight": 400
 },
 {
  "label": "నాట్స్",
  "value": "NATS",
  "file": "NATS.otf",
  "weight": 400
 },
 {
  "label": "బి వి సత్యమూర్తి",
  "value": "BVSatyamurty",
  "file": "BVSatyamurty.otf",
  "weight": 400
 },
 {
  "label": "మల్లన్న",
  "value": "Mallanna",
  "file": "Mallanna.otf",
  "weight": 400
 },
 {
  "label": "శీల వీర్రాజు",
  "value": "SeelaVeerraju",
  "file": "SeelaVeerraju.otf",
  "weight": 400
 },
 {
  "label": "ఎస్ పి బాలసుబ్రహ్మణ్యం",
  "value": "SPBalasubrahmanyam",
  "file": "SPBalasubrahmanyam.otf",
  "weight": 400
 },
 {
  "label": "శ్యామల రమణ",
  "value": "Syamala Ramana",
  "file": "Syamala Ramana.otf",
  "weight": 400
 },
 {
  "label": "రాంషా",
  "value": "ramsha",
  "file": "Ramsha.ttf",
  "weight": 400
 }

];
