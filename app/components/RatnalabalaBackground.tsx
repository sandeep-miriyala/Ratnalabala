"use client";

import EmojiIcon from "@/app/components/EmojiIcon";
/* ═══════════════════════════════════════════════════════════════
   మా కవులు — 1. మిరియాల వెంకటరత్నం గారు (రత్నాలబాల)
   ముందుమాట (కామఋషి సత్యనారాయణవర్మ గారు) — అసలు ప్రతిలో ఉన్నట్టే, మడిచి
   Inline styles లేవు — globals.css §12 (rb-poet, rb-preface …)
   ═══════════════════════════════════════════════════════════════ */

import { useState } from "react";
import Link from "next/link";
import { Button, Chip, Collapse } from "@yuktishaalaa/yuktai/ui";
import { ArrowForwardRounded as ArrowForwardRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandMoreRounded as ExpandMoreRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandLessRounded as ExpandLessRoundedIcon } from "@/lib/yuktai-icons";

const PREFACE = [
  "మానవజన్మ లభించేక కోరదగిన పురుషార్థాలలో ధర్మం మొదటిది మానవజాతికి ఆదర్శపురుషుడైన శ్రీరామచంద్రుని 'విగ్రహవాన్ ధర్మః' అన్నారు పెద్దలు. ముందుగా ధర్మాన్ని మనం రక్షిస్తే ఆ దర్మమే మనలను రక్షిస్తుంది.",
  "కవియైనవాడు ఆ ధర్మాన్నే నీతిరూపంలో ప్రకటిస్తాడు. లౌకిక మైన ధర్మప్రబోధం చేసే శతకవాఙ్మయం తెలుగులో సమృద్ధిగా ఉంది. శతకకవులు భిన్నభిన్న మార్గాలవలంబించారు. భాస్కర, కుమారి, సుమతి, వేమన శతకాలు బహుళ ప్రచారకలో ఉన్నాయి. సాంఘిక సమస్యలను పరామర్శించడంలో వేమన అగ్రగణ్యుడు. సంఘజీవనంలో శతకాల ప్రభావం అసదృశమైనది. ఈ పద్యాలు సాధారణంగా తేటగీతి, ఆటవెలది, కందం మొదలగు జాతీయమైన సులభచ్ఛందస్సులలో ఉండటం వలన అవి ప్రాథమిక విద్యాదశలోనే కంఠస్థయోగ్యమగుటకు అనుకూలంగా ఉంటాయి. ధూర్జటి, భాస్కరుడు మొదలైనవారు వృత్తాలను వ్రాశారు. దేని అందం దానిది: రానురాను చిన్నచిన్న పధాలతో గంభీర భావగుంఫన చేయటం ఒక సంప్రదాయంగా స్థిరపడింది. అనుదిన సంభాషణలో గూడ ఏదో ఒక పద్యరూపంలో ఉన్న సూక్తిని ఉదాహరిందడం తెలుగువారి కలవాటు: ఇది రచనాసౌలభ్యం మీద ఆధారపడి ఉంటుంది.",
  "నేను మీకు పరిచయంచేస్తున్న ఈ అర్ధశతకంవంటి కృతి నాబాల్యంలో సహాధ్యాయుడైన మిరియాల వెంకటరత్నంగారి రచన : జననం 1909. జన్మస్థలం పిఠాపురం చేరువనేగల విరవాడః (దేవులపల్లి సోదర కవులు కూచిమంచి తిమ్మకవి వంటి కవిశేఖరులు, పిఠాపురం చేరువ గ్రామాల లోనే ఉండేవారు.) మేము ఉభయులం పిఠాపురమందలి రావు చెల్లాయమ్మ రావుగారి ఉన్నత పాఠశాలలో విద్యలభ్యసించాము. తరువాత కవితా సంప్రదాయంలో పెరిగిన మా వెంకటరత్నంగారు సహజంగా కవి అయి ఎన్నో భక్తి శతకాలు వ్రాశారు. కాని ప్రకటించుటకంతగా ఉత్సహించలేదు.",
  "జీవితానుభవాలను ఏకాంతంగా ప్రకటించుకోవడానికి శతకప్రక్రియ ఎంతో ఉపకరిస్తుంది. అందులో వీరికి సులభశైలి అలవడింది. వీరి భావ ప్రకటనలో క్లిష్టత లేదు. తమ శిక్షణలో పెరుగుతున్న విద్యార్ధులకు ధర్మ ప్రబోధం చెయ్యాలని, వారందరు నై తికనిష్ఠగల ఉత్తమ పౌరులుకావాలని ఉపాధ్యాయులకు ఆకాంక్ష ఉండటం సహజం. అందు కనుగుణంగానే ఈ \"రత్నాలబాల\" పద్యాలలో భావాలు పఠనయోగ్యమై కంఠస్థం చేయటానికి అనుకూలంగా ఉన్నాయి.",
  "చెడ్డవారి చూపుపడితే శిలలే పగులుతాయి. కఠిన వాక్కు వింటే భూదేవి వణుకుతుంది. కాని “మనసు మంచిదైన మకరందములుచిమ్ము” నని 'మనసు' శీర్షికలో అన్నారీయన. 'మన యేవ మనుష్యాణాం కారణం బంధమోక్షయోః' అన్న సూక్తి ధ్వనిస్తోంది ఇందులో.",
  "'రత్నాలబాల' లోని పద్యాలన్నీ 'భావరత్నాలు'గా భాసించాయి. మిరియాల చురుకుదనం లేకుండా మధురశైలిలో నడిచాయి. ఇటువంటి పద్యాలు బాలబాలికలకు పఠనయోగ్యమై వారికి ధర్మానురక్తిని కలిగిస్తాయనటంలో సందేహం లేదు.",
];

export default function RatnalabalaBackground() {
  const [open, setOpen] = useState(false);

  return (
    <article className="rb-card rb-card--flex rb-card--top-maroon rb-poet is-maroon" aria-labelledby="poet-ratnam">
      <div className="rb-poet__head">
        <span className="rb-avatar" aria-hidden>
          వెం
        </span>
        <div>
          <h3 id="poet-ratnam" className="rb-poet__name">
            మిరియాల వెంకటరత్నం గారు
          </h3>
          <p className="rb-poet__meta">రత్నాలబాల కవి · 1909, విరవాడ</p>
        </div>
      </div>

      <blockquote className="rb-pullquote">
        <p className="rb-pullquote__text">“మనసు మంచిదైన మకరందములుచిమ్ము”</p>
        <p className="rb-pullquote__by">— &lsquo;మనసు&rsquo; పద్యం నుంచి</p>
      </blockquote>

      <p className="rb-poet__about">
        ఉపాధ్యాయుడు, భక్తి శతకాల కవి. పిల్లలు సులువుగా కంఠస్థం చేసేలా, ధర్మం, నీతి నేర్పే <strong>&lsquo;రత్నాలబాల&rsquo;</strong> పద్యాలు రాశారు — &lsquo;భావరత్నాలు&rsquo;.
      </p>

      <ul className="rb-chips" aria-label="ముఖ్యాంశాలు">
        {["34 పద్యాలు", "సులభ శైలి", "పిల్లలకు, పెద్దలకు"].map((t) => (
          <li key={t}>
            <Chip label={t} className="rb-chip" />
          </li>
        ))}
      </ul>

      <span className="rb-spacer" />

      <div className="rb-row rb-row--stack-xs">
        <Button component={Link} href="/poems" endIcon={<ArrowForwardRoundedIcon />} className="rb-btn rb-btn--primary">
          <EmojiIcon e="📖" />పద్యాలు చదవండి
        </Button>
        <Button
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="ratnam-preface"
          endIcon={open ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
          className="rb-btn rb-btn--outline"
        >
          {open ? "ముందుమాట మూసివేయి" : "ముందుమాట చదవండి"}
        </Button>
      </div>

      <Collapse in={open} timeout={200} unmountOnExit>
        <section id="ratnam-preface" className="rb-preface" aria-label="రత్నభావాలు – భావరత్నాలు (ముందుమాట)">
          <h4 className="rb-preface__title">రత్నభావాలు – భావరత్నాలు</h4>
          {PREFACE.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <p className="rb-signature">
            కామఋషి సత్యనారాయణవర్మ
            <span>కాకినాడ · 23-3-83</span>
          </p>
        </section>
      </Collapse>
    </article>
  );
}
