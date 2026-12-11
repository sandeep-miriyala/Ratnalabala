import EmojiIcon from "@/app/components/EmojiIcon";
import React from "react";

export const TeluguOcrExplanation: React.FC = () => {
  return (
    <section className="rb-card rb-ocr-explain">
      
      {/* TITLE */}
      <h2 className="rb-ocr-explain__h2">
        లిపిమాల – తెలుగు OCR
      </h2>

      {/* INTRO */}
      <p
        className="rb-ocr-explain__p"
        style={{ whiteSpace: "pre-line" }}
      >
        {`లిపిమాల అనేది తెలుగు భాషకు రూపొందించిన OCR (Optical Character Recognition) ఆధారిత సాధనం. 
ఇది చిత్రాలు లేదా పత్రాలలో ఉన్న తెలుగు అక్షరాలను స్వయంచాలకంగా గుర్తించి, చదవదగిన డిజిటల్ టెక్స్ట్‌గా మార్చుతుంది.

టైపింగ్ చేయాల్సిన అవసరం లేకుండా, నేరుగా చిత్రం నుంచి తెలుగు పాఠ్యాన్ని పొందవచ్చు.`}
      </p>

      {/* WHY */}
      <h3 className="rb-ocr-explain__h3">
        లిపిమాల ఎందుకు ఉపయోగపడుతుంది?
      </h3>

      <ul className="rb-ocr-explain__ul">
        <li><EmojiIcon e="📚" />పాత పుస్తకాలు, పత్రాలను డిజిటల్‌గా మార్చడానికి</li>
        <li><EmojiIcon e="✍️" />చేతిరాత లేదా ముద్రిత తెలుగు పాఠ్యాన్ని టెక్స్ట్‌గా పొందడానికి</li>
        <li><EmojiIcon e="🎓" />విద్యార్థులు, రచయితలు, పరిశోధకులకు సహాయంగా</li>
        <li><EmojiIcon e="💻" />టైపింగ్ కష్టం లేకుండా వేగంగా పని చేయడానికి</li>
      </ul>

      {/* EXAMPLE */}
      <h3 className="rb-ocr-explain__h3">
        ఒక ఉదాహరణ
      </h3>

      <p
        className="rb-ocr-explain__p"
        style={{ whiteSpace: "pre-line" }}
      >
        {`మీ వద్ద ఒక పాత తెలుగు పుస్తకం పేజీ ఫోటో ఉంది అనుకోండి.
ఆ చిత్రాన్ని లిపిమాలలో అప్‌లోడ్ చేస్తే, అందులోని పద్యాలు లేదా వాక్యాలు వెంటనే డిజిటల్ టెక్స్ట్‌గా మారతాయి.

ఆ టెక్స్ట్‌ను మీరు:
• సవరించవచ్చు
• ఫాంట్ మార్చవచ్చు
• చిత్రంగా మార్చవచ్చు
• భవిష్యత్తులో ఉపయోగించేందుకు భద్రపరచుకోవచ్చు`}
      </p>

      {/* HOW TO USE */}
      <h3 className="rb-ocr-explain__h3">
        ఎలా ఉపయోగించాలి? (How to use it)
      </h3>

      <ul className="rb-ocr-explain__ul">
        <li><EmojiIcon e="📸" />ముందుగా చిత్రం లేదా పత్రాన్ని అప్‌లోడ్ చేయండి.</li>
        <li><EmojiIcon e="🔍" />“OCR విశ్లేషణ” బటన్‌ను నొక్కండి.</li>
        <li><EmojiIcon e="✍️" />చిత్రంలోని తెలుగు అక్షరాలు టెక్స్ట్‌గా మారతాయి.</li>
        <li><EmojiIcon e="🛠️" />అవసరమైతే టెక్స్ట్‌ను స్వయంగా సవరించండి.</li>
        <li><EmojiIcon e="🎨" />అక్షర శైలి, పరిమాణం, వరుస అంతరం మార్చుకోండి.</li>
        <li><EmojiIcon e="🖼️" />సరిచేసిన టెక్స్ట్‌ను చిత్రంగా డౌన్‌లోడ్ చేసుకోండి.</li>
      </ul>

      {/* FOOTER */}
      <p className="rb-ocr-explain__p">
        <EmojiIcon e="✨" />లిపిమాల ద్వారా తెలుగు పాఠ్యాన్ని సులభంగా, వేగంగా, ఖచ్చితంగా డిజిటల్ రూపంలోకి మార్చవచ్చు.
      </p>
    </section>
  );
};
