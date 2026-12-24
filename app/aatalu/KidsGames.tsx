"use client";

/* ఆటలమాల — పిల్లలు సులభంగా ఆడేలా: పెద్ద బటన్లు, పెద్ద అక్షరాలు, ప్రతి ప్రశ్న వినిపిస్తుంది.
   మూడు ఆటలు × 5 స్థాయిలు. ప్రగతి ఈ పరికరంలోనే (ప్రవేశం అక్కర్లేదు). */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImageIcon, TextIcon, StarIcon, PlayIcon, ChevronLeftIcon, LockIcon, TrophyIcon } from "@yuktishaalaa/yuktai/icons";
import { VolumeUpRounded as VolumeIcon } from "@/lib/yuktai-icons";
import { cartoonThumb, cartoonWord, loadCartoonFiles } from "@/lib/cartoonIndex";
import { say, stopSpeaking } from "@/lib/speakTelugu";
import {
  GAME_INFO,
  LEVELS,
  PASS,
  PER_LEVEL,
  type GameId,
  type Progress,
  type Question,
  cycleQuestion,
  lettersQuestion,
  loadProgress,
  numbersQuestion,
  picturesQuestion,
  saveStars,
  starsFor,
  unlocked,
  GAMES_CHANGED,
} from "@/app/components/games/kidsGames";

/* సైకిల్ ఆట చిహ్నం — ప్యాకేజీలో లేదు కాబట్టి ఇక్కడే చిన్న SVG */
function CycleIcon({ size = 34 }: { size?: number | string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="5.5" cy="17.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18.5" cy="17.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5.5 17.5 10 8l6 0 2.5 9.5M10 8 8 10.5h5l3 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 10.5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const GAMES: { id: GameId; Icon: typeof ImageIcon; tone: string }[] = [
  { id: "pictures", Icon: ImageIcon, tone: "#c25e00" },
  { id: "letters", Icon: TextIcon, tone: "#0b5cad" },
  { id: "numbers", Icon: TrophyIcon, tone: "#0f7a1f" },
  { id: "cycle", Icon: CycleIcon, tone: "#8a3ab8" },
];

/* చిన్న శబ్దాలు (ఫైళ్ళు లేకుండా) */
function chime(ok: boolean) {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const notes = ok ? [523, 659, 784] : [330, 262];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = ok ? "triangle" : "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.12);
      o.stop(ctx.currentTime + i * 0.12 + 0.3);
    });
    window.setTimeout(() => void ctx.close(), 1200);
  } catch {
    /* శబ్దం లేకపోయినా ఆట నడుస్తుంది */
  }
}

function Stars({ n, big = false }: { n: number; big?: boolean }) {
  return (
    <span className={`rb-kg__stars${big ? " is-big" : ""}`} aria-label={`${n} నక్షత్రాలు`}>
      {[1, 2, 3].map((i) => (
        <StarIcon key={i} size={big ? 40 : 18} className={i <= n ? "is-on" : ""} aria-hidden="true" />
      ))}
    </span>
  );
}

/* ── ఒక స్థాయి ఆట ── */
function Play({ game, level, words, onDone, onBack }: { game: GameId; level: number; words: { word: string; image: string }[]; onDone: (score: number) => void; onBack: () => void }) {
  const make = useCallback((): Question => {
    if (game === "pictures") return picturesQuestion(level, words);
    if (game === "letters") return lettersQuestion(level);
    const w = words[Math.floor(Math.random() * words.length)];
    const img = w?.image ?? "/icons/apple-touch-icon.png";
    if (game === "cycle") return cycleQuestion(level, img);
    return numbersQuestion(level, img);
  }, [game, level, words]);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [q, setQ] = useState<Question>(() => make());
  const [picked, setPicked] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const timer = useRef<number | undefined>(undefined);

  // కొత్త ప్రశ్న రాగానే వినిపించడం
  useEffect(() => {
    if (sound && q.speak) void say(q.speak, { rate: 0.9 }).catch(() => undefined);
  }, [q, sound]);
  useEffect(() => () => {
    window.clearTimeout(timer.current);
    stopSpeaking();
  }, []);

  const choose = (key: string) => {
    if (picked) return;
    const ok = key === q.answer;
    setPicked(key);
    chime(ok);
    const nextScore = score + (ok ? 1 : 0);
    if (ok) setScore(nextScore);
    if (sound && q.say) void say(ok ? `భలే! ${q.say}` : q.say, { rate: 0.95 }).catch(() => undefined);
    timer.current = window.setTimeout(
      () => {
        if (index + 1 >= PER_LEVEL) return onDone(nextScore);
        setIndex(index + 1);
        setPicked(null);
        setQ(make());
      },
      ok ? 1300 : 2100,
    );
  };

  const info = GAME_INFO[game];
  return (
    <section className="rb-kg__play" aria-labelledby="kg-play-h">
      <div className="rb-kg__bar">
        <button type="button" className="rb-kg__back" onClick={onBack}>
          <ChevronLeftIcon size={22} aria-hidden="true" /> ఆటలు
        </button>
        <h2 id="kg-play-h" className="rb-kg__ptitle">
          {info.title} · స్థాయి {level}
        </h2>
        <button type="button" className="rb-kg__sound" aria-pressed={sound} onClick={() => setSound((s) => !s)}>
          <VolumeIcon aria-hidden="true" /> {sound ? "శబ్దం ఉంది" : "శబ్దం లేదు"}
        </button>
      </div>

      <div className="rb-kg__progress" role="progressbar" aria-valuemin={0} aria-valuemax={PER_LEVEL} aria-valuenow={index + 1} aria-label="ప్రశ్న">
        {Array.from({ length: PER_LEVEL }, (_, i) => (
          <span key={i} className={i < index ? "is-done" : i === index ? "is-now" : ""} />
        ))}
      </div>

      {game === "cycle" && (
        <div className="rb-kg__road" aria-hidden="true">
          <span className="rb-kg__road-track" />
          <span className="rb-kg__road-bike" style={{ left: `${(index / Math.max(PER_LEVEL - 1, 1)) * 100}%` }}>
            🚲
          </span>
        </div>
      )}

      <p className="rb-kg__ask">{q.ask}</p>

      <div className="rb-kg__stage">
        {q.image && !q.repeat && <img src={q.image} alt="" className="rb-kg__img" width={240} height={240} />}
        {q.image && q.repeat && (
          <div className={`rb-kg__count n-${q.repeat > 5 ? "many" : "few"}`} aria-label="లెక్కపెట్టండి">
            {Array.from({ length: q.repeat }, (_, i) => (
              <img key={i} src={q.image} alt="" width={72} height={72} />
            ))}
          </div>
        )}
        {q.big && <span className="rb-kg__big">{q.big}</span>}
        {q.speak && (
          <button type="button" className="rb-kg__listen" onClick={() => void say(q.speak!, { rate: 0.85 }).catch(() => undefined)}>
            <VolumeIcon aria-hidden="true" /> మళ్ళీ వినండి
          </button>
        )}
      </div>

      <div className={`rb-kg__choices${q.choices[0]?.image ? " is-pics" : ""}`}>
        {q.choices.map((c) => {
          const state = !picked ? "" : c.key === q.answer ? " is-right" : c.key === picked ? " is-wrong" : " is-dim";
          return (
            <button key={c.key} type="button" className={`rb-kg__choice${state}`} onClick={() => choose(c.key)} disabled={!!picked} aria-label={c.text ?? c.key}>
              {c.image ? <img src={c.image} alt="" width={140} height={140} /> : <span>{c.text}</span>}
            </button>
          );
        })}
      </div>
      <p className="rb-kg__score" role="status">
        {picked ? (picked === q.answer ? "భలే! సరైన జవాబు" : `అయ్యో! సరైనది: ${q.choices.find((c) => c.key === q.answer)?.text ?? q.say ?? ""}`) : `సరైనవి: ${score} / ${index}`}
      </p>
    </section>
  );
}

/* ── స్థాయి పూర్తి ── */
function Result({ game, level, score, onAgain, onNext, onBack }: { game: GameId; level: number; score: number; onAgain: () => void; onNext: () => void; onBack: () => void }) {
  const stars = starsFor(score);
  const passed = score >= PASS;
  useEffect(() => {
    void say(passed ? `భలే! ${score} సరైనవి` : "మళ్ళీ ప్రయత్నిద్దాం", { rate: 0.95 }).catch(() => undefined);
  }, [passed, score]);
  return (
    <section className="rb-kg__result" aria-live="polite">
      <Stars n={stars} big />
      <h2>{passed ? "భలే! స్థాయి పూర్తయింది" : "బాగా ఆడారు!"}</h2>
      <p>
        {PER_LEVEL} లో {score} సరైనవి. {passed ? (level < LEVELS ? `స్థాయి ${level + 1} తెరుచుకుంది.` : "అన్ని స్థాయిలూ పూర్తి!") : `తర్వాతి స్థాయికి ${PASS} సరైనవి కావాలి.`}
      </p>
      <div className="rb-kg__actions">
        {passed && level < LEVELS && (
          <button type="button" className="rb-kg__btn is-main" onClick={onNext}>
            <PlayIcon size={22} aria-hidden="true" /> స్థాయి {level + 1}
          </button>
        )}
        <button type="button" className="rb-kg__btn" onClick={onAgain}>
          మళ్ళీ ఆడండి
        </button>
        <button type="button" className="rb-kg__btn" onClick={onBack}>
          ఆటలు
        </button>
      </div>
      <p className="rb-kg__hint">{GAME_INFO[game].title}</p>
    </section>
  );
}

export default function KidsGames() {
  const [progress, setProgress] = useState<Progress>({ pictures: {}, letters: {}, numbers: {}, cycle: {} });
  const [words, setWords] = useState<{ word: string; image: string }[]>([]);
  const [game, setGame] = useState<GameId | null>(null);
  const [level, setLevel] = useState(1);
  const [run, setRun] = useState(0); // మళ్ళీ ఆడడానికి key
  const [score, setScore] = useState<number | null>(null);

  // ఖాతా నుంచి ప్రగతి వస్తే (వేరే పరికరంలో ఆడినవి) వెంటనే నక్షత్రాలు మారతాయి
  useEffect(() => {
    const onChange = () => setProgress(loadProgress());
    window.addEventListener(GAMES_CHANGED, onChange);
    return () => window.removeEventListener(GAMES_CHANGED, onChange);
  }, []);

  useEffect(() => {
    setProgress(loadProgress());
    loadCartoonFiles()
      .then((files) => setWords(files.map((f) => ({ word: cartoonWord(f), image: cartoonThumb(f) }))))
      .catch(() => setWords([]));
    // ?game=numbers → నేరుగా ఆ ఆట
    const g = new URLSearchParams(window.location.search).get("game");
    if (g === "pictures" || g === "letters" || g === "numbers") {
      setGame(g);
      window.setTimeout(() => document.getElementById(`kg-${g}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
    }
  }, []);

  const start = (g: GameId, l: number) => {
    stopSpeaking();
    window.scrollTo({ top: 0 });
    setGame(g);
    setLevel(l);
    setScore(null);
    setRun((r) => r + 1);
  };

  if (game && score !== null)
    return (
      <div className="rb-container rb-kg">
        <Result
          game={game}
          level={level}
          score={score}
          onAgain={() => start(game, level)}
          onNext={() => start(game, level + 1)}
          onBack={() => {
            setScore(null);
            setRun(0);
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );

  if (game && run > 0) {
    const needsWords = game !== "letters";
    return (
      <div className="rb-container rb-kg">
        {needsWords && words.length < 6 ? (
          <p className="rb-kg__hint" role="status">బొమ్మలు తెస్తోంది…</p>
        ) : (
          <Play
            key={run}
            game={game}
            level={level}
            words={words}
            onBack={() => {
              stopSpeaking();
              setRun(0);
            }}
            onDone={(s) => {
              setProgress(saveStars(game, level, starsFor(s)));
              setScore(s);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="rb-container rb-kg">
      <header className="rb-kg__hero">
        <h1 className="rb-kg__title">ఆటలమాల</h1>
        <p>ఆడుతూ తెలుగు నేర్చుకుందాం! ఒక ఆట ఎంచుకోండి, స్థాయి 1 నుంచి మొదలుపెట్టండి.</p>
      </header>
      <div className="rb-kg__games">
        {GAMES.map(({ id, Icon, tone }) => {
          const info = GAME_INFO[id];
          const total = Object.values(progress[id]).reduce((a, b) => a + b, 0);
          return (
            <section key={id} className="rb-kg__game" style={{ "--tone": tone } as React.CSSProperties} aria-labelledby={`kg-${id}`}>
              <div className="rb-kg__ghead">
                <span className="rb-kg__gicon" aria-hidden="true">
                  <Icon size={34} />
                </span>
                <div>
                  <h2 id={`kg-${id}`}>{info.title}</h2>
                  <p>{info.intro}</p>
                </div>
                <span className="rb-kg__total" aria-label={`మొత్తం ${total} నక్షత్రాలు`}>
                  <StarIcon size={18} aria-hidden="true" /> {total}
                </span>
              </div>
              <ol className="rb-kg__levels">
                {info.levels.map((name, i) => {
                  const l = i + 1;
                  const open = unlocked(progress, id, l);
                  return (
                    <li key={l}>
                      <button type="button" className="rb-kg__level" disabled={!open} onClick={() => start(id, l)} aria-label={`స్థాయి ${l}: ${name}${open ? "" : " (మూసి ఉంది)"}`}>
                        <b>{l}</b>
                        <span>{name}</span>
                        {open ? <Stars n={progress[id][l] ?? 0} /> : <LockIcon size={18} aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      <p className="rb-kg__hint">
        అంకెలు నేర్చుకోవడానికి: <Link href="/ankelamala">అంకెలమాల</Link> · బొమ్మలతో పదాలు: <Link href="/bommalamala">బొమ్మలమాల</Link>
      </p>
    </div>
  );
}
