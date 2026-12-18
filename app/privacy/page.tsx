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
            <b>&ldquo;మన తిథులు&rdquo; (Google Calendar, ఐచ్ఛికం):</b> పంచాంగం పేజీలో మీరే వేరే, అదనపు అనుమతి ఇస్తేనే —
            మీ Google Calendar లో ఒక విడి క్యాలెండర్ (&ldquo;రత్నాలబాల పంచాంగం&rdquo;) సృష్టించి, ప్రతి రోజు తిథి/నక్షత్రం/వారం
            event గా చేరుస్తాం. దీని కోసం Google ఇచ్చే ఒక &ldquo;refresh token&rdquo; ను encrypt చేసి దాస్తాం (ఇది మీ password కాదు;
            ఈ ఒక్క విడి క్యాలెండర్‌లో మాత్రమే రాయగలదు, మీ Gmail, Drive, మిగతా Calendar డేటా దీనికి అందదు). ఎప్పుడైనా అదే పేజీలో
            &ldquo;డిస్కనెక్ట్&rdquo; నొక్కితే ఈ token వెంటనే తొలగుతుంది, Google వద్ద కూడా రద్దు చేస్తాం. &ldquo;నా ఖాతా తొలగించు&rdquo;
            నొక్కినా ఇది కూడా దానంతట అదే తొలగుతుంది.
          </li>
          <li>
            <b>తొలగింపు:</b> పైన మీ పేరు గుర్తు → &ldquo;నా పేజీ&rdquo; → &ldquo;నా ఖాతా తొలగించు&rdquo; నొక్కితే మీ సమాచారం, ఫోటో, పంపిన బొమ్మలు, రచనలు అన్నీ వెంటనే పూర్తిగా తొలగుతాయి (అప్పటికే ఆమోదించి సైట్‌లో పెట్టిన బొమ్మ తీసేయాలంటే అభిప్రాయం form లో అడగండి).
          </li>
        </ul>
      </section>

      <section>
        <h2>ప్రవేశం లేకుండా</h2>
        <ul>
          <li>ఏ పేజీలు ఎక్కువ చూస్తున్నారో తెలుసుకోవడానికి పేరు లేని గణాంకాలు (యాదృచ్ఛిక session సంఖ్య, పేజీ, పరికరం రకం) మాత్రమే. పేరు, email, IP, ఫోన్ నంబర్ నిల్వ చేయము.</li>
          <li>
            గొంతు (వినండి), ఫైల్ నుంచి అక్షరాలు వంటి సేవలకు రోజువారీ పరిమితి కోసం మాత్రమే: మీ IP నుంచి చేసిన ఒక రోజు &ldquo;hash&rdquo; (తిరిగి IP గా మార్చలేని సంఖ్య)
            మరియు ఆ రోజు ఎన్నిసార్లు అనే లెక్క. ఇది 2 రోజుల్లో తనంతట తానే తొలగుతుంది.
          </li>
          <li>మీ ఫాంట్, అక్షర పరిమాణం, మెనూ రంగు, ఇష్టమైనవి, పంచాంగం ఊరు / ప్రదేశం మీ పరికరంలోనే ఉంటాయి. ప్రదేశం మా సర్వర్‌కు పంపము. &ldquo;నా ప్రదేశం&rdquo; నొక్కినప్పుడు మాత్రమే, ఊరి పేరు తెలుగులో చూపడానికి సుమారు ప్రదేశం (సుమారు 100 మీటర్ల వరకు) OpenStreetMap (Nominatim) కు వెళ్తుంది.</li>
          <li>దిక్సూచి: మీ ఫోన్ compass sensor ను మీ ఫోన్‌లోనే చదువుతాం. మీ దిక్కు ఎక్కడికీ పంపము, దాచము. &ldquo;WhatsApp లో పంపండి&rdquo; నొక్కితేనే, మీరు ఎంచుకున్నవారికి మాత్రమే చిత్రం వెళ్తుంది.</li>
          <li>
            ప్రవేశించినవారికి మాత్రమే: ఆటల నక్షత్రాలు, స్థాయిలు, &ldquo;నా చదువు&rdquo; (చదివినవి, ఇష్టమైనవి) మీ ఖాతాలో కూడా దాచుతాం,
            ఫోన్ మారినా పోకుండా. ఖాతా తొలగిస్తే ఇవీ పోతాయి.
          </li>
        </ul>
      </section>

      <section>
        <h2>గణాంక సేవలు (Analytics)</h2>
        <ul>
          <li>
            సైట్ ఎంతమంది, ఏ పేజీలు, ఏ పరికరాల్లో చూస్తున్నారో, పేజీలు ఎంత వేగంగా తెరుచుకుంటున్నాయో తెలుసుకోవడానికి
            <b> Google Analytics</b>, <b>Vercel Web Analytics</b>, <b>Vercel Speed Insights</b> వాడతాం.
          </li>
          <li>
            Google Analytics మీ బ్రౌజర్‌లో cookies పెట్టి, పేజీ చూపులు, సుమారు ప్రాంతం (దేశం / నగరం), పరికరం, బ్రౌజర్ వంటి వివరాలు Google కు పంపుతుంది.
            మేము మీ పేరు, email వంటివి వాటికి పంపము. ప్రకటనల కోసం వాడము.
          </li>
          <li>
            వద్దనుకుంటే: బ్రౌజర్‌లో &ldquo;Do Not Track&rdquo; / tracker blocker, లేదా{" "}
            <Link href="https://tools.google.com/dlpage/gaoptout">Google Analytics opt-out</Link> వాడవచ్చు. సైట్ అలాగే పనిచేస్తుంది.
          </li>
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
          use this only to greet you and to count our readers. We never sell or share it. If you separately opt in on the panchangam (tithi)
          page, we create one extra calendar (&ldquo;రత్నాలబాల పంచాంగం&rdquo;) in your Google Calendar and add a daily tithi/nakshatra event to
          it; this needs a Google-issued refresh token, which we store encrypted and use only to write to that one calendar — never your Gmail,
          Drive or any other calendar. You can disconnect it at any time from the same page, which deletes the token here and revokes it at
          Google. You can delete your account and all of its data at any
          time from the account menu (&ldquo;Delete my account&rdquo;). Signed-in readers can also send writings
          (text or PDF) that become public only after admin approval, and their game stars and reading list are saved to the account. Without
          signing in, we keep only anonymous page statistics (for daily limits on voice and file services we keep a one-day, non-reversible
          hash of your IP address and a count, deleted after two days); your font, menu colour, favourites and location stay on your device (only when you tap “my location” is a rounded position sent to OpenStreetMap Nominatim, to show the place name in Telugu). We use Google Analytics,
          Vercel Web Analytics and Vercel Speed Insights to count visits and measure speed; Google Analytics sets cookies and receives page
          views, approximate location and device details, never your name or email. You can opt out with a tracker blocker or the Google
          Analytics opt-out add-on.
        </p>
      </section>
    </div>
  );
}
