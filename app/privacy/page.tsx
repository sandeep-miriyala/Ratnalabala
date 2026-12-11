import type { Metadata } from "next";
import Link from "next/link";

/* గోప్యతా విధానం (Privacy policy) — Google ప్రవేశం (OAuth) కోసం Google Console → Branding లో ఈ link.
   సరళంగా, తెలుగులో + English సారాంశం. Server page: ఏ script లేదు. */

export const metadata: Metadata = {
  title: "గోప్యతా విధానం (Privacy policy) | రత్నాలబాల – జ్ఞానమాల",
  description: "రత్నాలబాల ఏ సమాచారం తీసుకుంటుంది, ఎందుకు, ఎలా తొలగించాలి — సరళంగా.",
};

export default function PrivacyPage() {
  return (
    <div className="rb-container rb-privacy">
      <h1 className="rb-page-title">గోప్యతా విధానం</h1>
      <p className="rb-page-lead">Privacy policy · చివరి మార్పు: 11 డిసెంబర్ 2026</p>

      <section>
        <h2>సారాంశం</h2>
        <ul>
          <li>రత్నాలబాల ఉచిత తెలుగు నేర్చుకునే వెబ్‌సైట్. ప్రకటనలు లేవు, మీ సమాచారం ఎవరికీ అమ్మము, ఇవ్వము.</li>
          <li>ప్రవేశం (లాగిన్) <b>ఐచ్ఛికం</b>. ప్రవేశించకుండానే అన్నీ చదవవచ్చు, వినవచ్చు.</li>
        </ul>
      </section>

      <section>
        <h2>Google తో ప్రవేశిస్తే</h2>
        <ul>
          <li>Google నుంచి మీ <b>పేరు (మొదటి పేరు, ఇంటి పేరు), email, profile బొమ్మ link</b> మాత్రమే తీసుకుంటాం. మీ password మాకు రాదు.</li>
          <li>
            &ldquo;నా పేజీ&rdquo;లో మీరే ఇస్తే మాత్రమే: మీ ఫోటో (చిన్నదిగా చేసి), మీ ఫాంట్ / అక్షర పరిమాణం / రంగు ఎంపిక, పదాల కోసం మీరు పంపిన బొమ్మలు,
            పుస్తకమాలకు మీరు పంపిన రచనలు (పాఠం, PDF).
            ఫోటో మీకు, admin కు మాత్రమే కనిపిస్తుంది. పంపిన బొమ్మ, రచన admin ఆమోదిస్తేనే సైట్‌లో అందరికీ కనిపిస్తాయి
            (రచనతో మీరు ఇచ్చిన రచయిత పేరు మాత్రమే; email ఎప్పుడూ కనిపించదు).
          </li>
          <li>మొదటి / చివరి ప్రవేశం సమయం, ఎన్నిసార్లు ప్రవేశించారు, పరికరం రకం (ఫోన్ / ట్యాబ్ / కంప్యూటర్) నమోదు చేస్తాం.</li>
          <li>ఇవి మిమ్మల్ని గుర్తుపట్టి స్వాగతం చెప్పడానికి, సైట్ ఎంతమంది వాడుతున్నారో తెలుసుకోవడానికి మాత్రమే.</li>
          <li>
            <b>తొలగింపు:</b> పైన మీ పేరు గుర్తు → &ldquo;నా పేజీ&rdquo; → &ldquo;నా ఖాతా తొలగించు&rdquo; నొక్కితే మీ సమాచారం, ఫోటో, పంపిన బొమ్మలు, రచనలు అన్నీ వెంటనే పూర్తిగా తొలగుతాయి (అప్పటికే ఆమోదించి సైట్‌లో పెట్టిన బొమ్మ తీసేయాలంటే అభిప్రాయం form లో అడగండి).
          </li>
        </ul>
      </section>

      <section>
        <h2>ప్రవేశం లేకుండా</h2>
        <ul>
          <li>ఏ పేజీలు ఎక్కువ చూస్తున్నారో తెలుసుకోవడానికి పేరు లేని గణాంకాలు (యాదృచ్ఛిక session సంఖ్య, పేజీ, పరికరం రకం) మాత్రమే. పేరు, email, IP, ఫోన్ నంబర్ నిల్వ చేయము.</li>
          <li>మీ ఫాంట్, అక్షర పరిమాణం, ఇష్టమైనవి, పంచాంగం ఊరు / ప్రదేశం మీ పరికరంలోనే ఉంటాయి. ప్రదేశం మా సర్వర్‌కు పంపము.</li>
        </ul>
      </section>

      <section>
        <h2>సంప్రదించండి</h2>
        <p>
          ప్రశ్నలు, తొలగింపు కోరిక: <Link href="https://forms.gle/neSAQEpdRrQZPCCQ8">అభిప్రాయం form</Link> · యుక్తిశాల AI (Sandeep Miriyala).
        </p>
      </section>

      <section lang="en">
        <h2>In English</h2>
        <p>
          Ratnalabala is a free Telugu learning website with no ads. Signing in is optional. If you sign in with Google, we receive only your
          first and last name, email address and profile picture link, and we record when you signed in and your device type (phone, tablet or computer).
          On &ldquo;My page&rdquo; you may also choose to save a profile photo, your font, text size and colour settings, and pictures you send for
          Telugu words; your photo is visible only to you and the site admin, and a sent picture becomes public only if the admin approves it. We
          use this only to greet you and to count our readers. We never sell or share it. You can delete your account and all of its data at any
          time from the account menu (&ldquo;Delete my account&rdquo;). Without signing in, we keep only anonymous page statistics; your font,
          favourites and location stay on your device.
        </p>
      </section>
    </div>
  );
}
