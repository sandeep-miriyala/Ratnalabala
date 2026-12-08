"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BulbIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  ImageIcon,
  KeyboardIcon,
  MusicIcon,
  MusicOffIcon,
  SendIcon,
  ShuffleIcon,
  SparkIcon,
} from "@yuktishaalaa/yuktai/icons";

const FOLDER = "/CarttonByLetter/";
const INDEX_URL = `${FOLDER}index.json`;
const MUSIC_URL = "/MusicPlayer/Style1.mp3";

const EXCLUDED_FILES = new Set(["ratnalabala-icons.png", "store_icon.png"]);
const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|avif)$/i;

function getWord(filename: string): string {
  return filename.replace(/\.[^/.]+$/, "").trim();
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isLangchainAnswer(value: unknown): value is { success: true; answer: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    value.success === true &&
    "answer" in value &&
    typeof value.answer === "string"
  );
}

export default function WordSlideshow() {
  const [sortedFiles, setSortedFiles] = useState<string[]>([]);
  const [shuffledFiles, setShuffledFiles] = useState<string[]>([]);
  const [isShuffled, setIsShuffled] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const [wrongAnswers, setWrongAnswers] = useState<string[]>([]);
  const [isSolved, setIsSolved] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [imageError, setImageError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicError, setMusicError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiError, setAiError] = useState("");
  const [askingAi, setAskingAi] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const launchButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      aiAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadImages() {
      try {
        const response = await fetch(INDEX_URL, { signal: controller.signal });
        if (!response.ok) throw new Error("Manifest request failed");

        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid image manifest");

        const imageFiles = data
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((filename) => {
            const lower = filename.toLowerCase();
            return (
              IMAGE_EXTENSIONS.test(filename) &&
              !EXCLUDED_FILES.has(lower) &&
              !filename.includes("/") &&
              !filename.includes("\\")
            );
          })
          .sort((a, b) => a.localeCompare(b, "te"));

        setSortedFiles(imageFiles);
        setShuffledFiles(shuffleArray(imageFiles));
        if (imageFiles.length === 0) {
          setError("CarttonByLetter ఫోల్డర్‌లో బొమ్మలు కనిపించలేదు.");
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("బొమ్మలు లోడ్ కాలేదు. index.json ఫైల్‌ను పరిశీలించండి.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadImages();
    return () => controller.abort();
  }, []);

  const files = isShuffled ? shuffledFiles : sortedFiles;
  const currentFile = files[currentIndex];
  const currentWord = currentFile ? getWord(currentFile) : "";

  const uniqueWords = useMemo(() => {
    return Array.from(new Set(sortedFiles.map(getWord).filter(Boolean)));
  }, [sortedFiles]);

  const options = useMemo(() => {
    if (!currentWord || uniqueWords.length < 3) return [];
    const distractors = uniqueWords.filter((word) => word !== currentWord);
    if (distractors.length < 2) return [];

    const seed = currentIndex + (isShuffled ? 7 : 0);
    const firstIdx = (seed * 3) % distractors.length;
    let secondIdx = (firstIdx + Math.max(1, Math.floor(distractors.length / 2))) % distractors.length;
    if (secondIdx === firstIdx) {
      secondIdx = (firstIdx + 1) % distractors.length;
    }

    const choices = [currentWord, distractors[firstIdx], distractors[secondIdx]];
    const shift = seed % choices.length;
    return [...choices.slice(shift), ...choices.slice(0, shift)];
  }, [uniqueWords, currentIndex, currentWord, isShuffled]);

  const resetLearning = useCallback(() => {
    setShowWord(false);
    setWrongAnswers([]);
    setIsSolved(false);
    setFeedback("");
    setImageError(false);
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiQuestion("");
    setAiAnswer("");
    setAiError("");
    setAskingAi(false);
  }, []);

  const toggleShuffle = useCallback(() => {
    if (sortedFiles.length < 2) return;
    const activeFile = files[currentIndex];

    if (!isShuffled) {
      const nextShuffled = shuffleArray(sortedFiles);
      const nextIdx = activeFile ? Math.max(0, nextShuffled.indexOf(activeFile)) : 0;
      setShuffledFiles(nextShuffled);
      setCurrentIndex(nextIdx);
      setIsShuffled(true);
    } else {
      const nextIdx = activeFile ? Math.max(0, sortedFiles.indexOf(activeFile)) : 0;
      setCurrentIndex(nextIdx);
      setIsShuffled(false);
    }
    resetLearning();
  }, [sortedFiles, files, currentIndex, isShuffled, resetLearning]);

  const closePopup = useCallback(() => {
    setIsOpen(false);
    resetLearning();
    requestAnimationFrame(() => launchButtonRef.current?.focus());
  }, [resetLearning]);

  const goNext = useCallback(() => {
    if (!files.length) return;
    setCurrentIndex((index) => (index + 1) % files.length);
    resetLearning();
  }, [files.length, resetLearning]);

  const goPrevious = useCallback(() => {
    if (!files.length) return;
    setCurrentIndex((index) => (index - 1 + files.length) % files.length);
    resetLearning();
  }, [files.length, resetLearning]);

  useEffect(() => {
    if (!isOpen || files.length < 2) return;
    const nextFile = files[(currentIndex + 1) % files.length];
    const prevFile = files[(currentIndex - 1 + files.length) % files.length];
    [nextFile, prevFile].forEach((file) => {
      const img = new Image();
      img.src = `${FOLDER}${encodeURIComponent(file)}`;
    });
  }, [isOpen, currentIndex, files]);

  useEffect(() => {
    if (!isOpen || files.length === 0) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") {
        closePopup();
        return;
      }

      const target = event.target;
      const isEditing =
        target instanceof HTMLElement &&
        (target.isContentEditable || target.matches("input, textarea, select"));
      if (isEditing && event.key !== "Tab") return;

      if (event.key === "ArrowRight") {
        goNext();
      } else if (event.key === "ArrowLeft") {
        goPrevious();
      } else if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable?.length) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, files.length, closePopup, goNext, goPrevious]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isOpen && musicEnabled) {
      void audio.play().catch(() => {
        if (!isMountedRef.current) return;
        setMusicEnabled(false);
        setMusicError("Music ప్లే కాలేదు. public/MusicPlayer/Style1.mp3 ఫైల్ ఉందో చూడండి.");
      });
    } else {
      audio.pause();
      if (!isOpen) audio.currentTime = 0;
    }
  }, [isOpen, musicEnabled]);

  function checkAnswer(answer: string) {
    if (isSolved || wrongAnswers.includes(answer)) return;

    if (answer === currentWord) {
      setIsSolved(true);
      setShowWord(true);
      setFeedback("చాలా బాగా చెప్పారు! సరైన సమాధానం.");
    } else {
      setWrongAnswers((prev) => [...prev, answer]);
      setFeedback("మరోసారి ప్రయత్నించండి! మరో ఎంపికను ఎంచుకోండి.");
    }
  }

  async function askAboutWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = aiQuestion.trim();
    if (!question || askingAi || !currentWord) return;

    const controller = new AbortController();
    aiAbortRef.current?.abort();
    aiAbortRef.current = controller;
    setAskingAi(true);
    setAiError("");
    setAiAnswer("");

    try {
      const response = await fetch("/api/main?endpoint=langchain-day1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question,
          context: `చిత్రంలోని తెలుగు పదం: ${currentWord}`,
        }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          response.status === 503
            ? "AI సహాయం ప్రస్తుతం అందుబాటులో లేదు. కొద్దిసేపటి తర్వాత ప్రయత్నించండి."
            : "AI సమాధానం రాలేదు. మళ్లీ ప్రయత్నించండి.",
        );
      }
      if (!isLangchainAnswer(data)) throw new Error("AI సమాధానం సరిగా అందలేదు. మళ్లీ ప్రయత్నించండి.");
      setAiAnswer(data.answer);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setAiError(
        err instanceof Error && err.message.startsWith("AI ")
          ? err.message
          : "AI సేవతో అనుసంధానం కాలేదు. మళ్లీ ప్రయత్నించండి.",
      );
    } finally {
      if (isMountedRef.current && aiAbortRef.current === controller) {
        aiAbortRef.current = null;
        setAskingAi(false);
      }
    }
  }

  async function downloadAllImages() {
    if (!files.length || downloading) return;
    setDownloading(true);
    setDownloadError("");

    try {
      // JSZip డౌన్‌లోడ్ నొక్కినప్పుడే (ముంగిలి మొదటి లోడ్ చిన్నగా)
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const folder = zip.folder("Ratnalabala-Cartoon-Images");
      if (!folder) throw new Error("Could not create ZIP folder");

      const batchSize = 8;
      for (let i = 0; i < files.length; i += batchSize) {
        const batch = files.slice(i, i + batchSize);
        const results = await Promise.all(
          batch.map(async (filename) => {
            const response = await fetch(`${FOLDER}${encodeURIComponent(filename)}`);
            if (!response.ok) throw new Error(`Could not download ${filename}`);
            return { filename, blob: await response.blob() };
          }),
        );
        results.forEach(({ filename, blob }) => folder.file(filename, blob));
      }

      const archive = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(archive);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "Ratnalabala-Cartoon-Images.zip";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      if (isMountedRef.current) {
        setDownloadError("బొమ్మలను ZIP చేయలేకపోయాం. మళ్లీ ప్రయత్నించండి.");
      }
    } finally {
      if (isMountedRef.current) {
        setDownloading(false);
      }
    }
  }

  return (
    <>
      <div className="rb-cartoon-launch-wrap">
        <button
          ref={launchButtonRef}
          type="button"
          className="rb-cartoon-launch"
          onClick={() => setIsOpen(true)}
          disabled={loading || files.length === 0}
        >
          <span className="rb-cartoon-launch__pics" aria-hidden="true">
            <span>🐘</span><span>🌳</span><span>🏠</span>
          </span>
          <span className="rb-cartoon-launch__text">
            <span className="rb-cartoon-launch__title">
              <ImageIcon size={20} aria-hidden="true" /> బొమ్మలతో తెలుగు నేర్చుకోండి
            </span>
            <span className="rb-cartoon-launch__line">
              {loading ? "బొమ్మలు సిద్ధమవుతున్నాయి..." : `బొమ్మ చూడండి → పదం ఊహించండి · ${files.length} బొమ్మలు`}
            </span>
          </span>
          <span className="rb-cartoon-launch__go" aria-hidden="true">▶ ఆట మొదలు</span>
        </button>

        <button
          type="button"
          className="rb-cartoon-download-all"
          onClick={downloadAllImages}
          disabled={loading || files.length === 0 || downloading}
        >
          <DownloadIcon size={20} aria-hidden="true" />
          <span>{downloading ? "ZIP తయారవుతోంది..." : "అన్ని బొమ్మలను డౌన్‌లోడ్ చేయండి"}</span>
        </button>

        {error && (
          <p className="rb-cartoon-status" role="status">
            {error}
          </p>
        )}
        {downloadError && (
          <p className="rb-cartoon-status" role="status">
            {downloadError}
          </p>
        )}
      </div>

      <audio ref={audioRef} src={MUSIC_URL} loop preload="none" />

      {isOpen && currentFile && (
        <div
          className="rb-cartoon-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePopup();
          }}
        >
          <section
            ref={dialogRef}
            className="rb-cartoon-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rb-cartoon-title"
          >
            <header className="rb-cartoon-header">
              <div>
                <p className="rb-cartoon-eyebrow">రత్నాలబాల · తెలుగు అభ్యాసం</p>
                <h2 id="rb-cartoon-title">బొమ్మ చూడు – పదం నేర్చుకో</h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="rb-cartoon-close"
                onClick={closePopup}
                aria-label="మూసివేయండి"
              >
                <CloseIcon size={22} aria-hidden="true" />
              </button>
            </header>

            <div className="rb-cartoon-toolbar">
              <button
                type="button"
                className="rb-cartoon-tool-button"
                aria-pressed={isShuffled}
                onClick={toggleShuffle}
                disabled={files.length < 2}
              >
                <ShuffleIcon size={20} aria-hidden="true" />
                <span>{isShuffled ? "షఫుల్ ఆన్" : "షఫుల్ చేయండి"}</span>
              </button>
              <button
                type="button"
                className="rb-cartoon-tool-button"
                aria-pressed={musicEnabled}
                onClick={() => {
                  setMusicError("");
                  setMusicEnabled((enabled) => !enabled);
                }}
              >
                {musicEnabled ? (
                  <MusicOffIcon size={20} aria-hidden="true" />
                ) : (
                  <MusicIcon size={20} aria-hidden="true" />
                )}
                <span>{musicEnabled ? "సంగీతం ఆపండి" : "సంగీతం వినండి"}</span>
              </button>
              <button
                type="button"
                className="rb-cartoon-tool-button"
                onClick={downloadAllImages}
                disabled={downloading}
              >
                <DownloadIcon size={20} aria-hidden="true" />
                <span>{downloading ? "ZIP తయారవుతోంది..." : "అన్ని బొమ్మలు"}</span>
              </button>
            </div>
            {musicError && (
              <p className="rb-cartoon-status" role="status">
                {musicError}
              </p>
            )}

            <div className="rb-cartoon-progress">
              <span>
                బొమ్మ {currentIndex + 1} / {files.length}
              </span>
              <progress className="rb-cartoon-progress-bar" value={currentIndex + 1} max={files.length} />
            </div>

            <div className="rb-cartoon-picture">
              {imageError ? (
                <p className="rb-cartoon-status" role="status">
                  ఈ బొమ్మ లోడ్ కాలేదు ({currentFile}).
                </p>
              ) : (
                <img
                  src={`${FOLDER}${encodeURIComponent(currentFile)}`}
                  alt={
                    showWord
                      ? `${currentWord} కార్టూన్ బొమ్మ`
                      : "తెలుగు పదాన్ని నేర్చుకోవడానికి ఒక కార్టూన్ బొమ్మ"
                  }
                  className="rb-cartoon-image"
                  onError={() => setImageError(true)}
                />
              )}
            </div>

            <div className="rb-cartoon-learning">
              {showWord ? (
                <p className="rb-cartoon-word" aria-live="polite">
                  {currentWord}
                </p>
              ) : (
                <p className="rb-cartoon-question">ఈ బొమ్మ ఏమిటో చెప్పగలరా?</p>
              )}
              <button
                type="button"
                className="rb-cartoon-primary"
                onClick={() => setShowWord(true)}
                disabled={showWord}
              >
                {showWord ? (
                  <CheckIcon size={20} aria-hidden="true" />
                ) : (
                  <EyeIcon size={20} aria-hidden="true" />
                )}
                <span>{showWord ? "పదం చూశారు" : "పదం తెలుసుకోండి"}</span>
              </button>
            </div>

            <section
              className="rb-cartoon-ai"
              aria-labelledby="rb-cartoon-ai-title"
              aria-busy={askingAi}
            >
              <div className="rb-cartoon-ai-heading">
                <SparkIcon size={22} aria-hidden="true" />
                <div>
                  <h3 id="rb-cartoon-ai-title">AIతో మరింత తెలుసుకోండి</h3>
                  <p>ఈ పదం గురించి మీకు వచ్చిన ప్రశ్న అడగండి.</p>
                </div>
              </div>
              <form className="rb-cartoon-ai-form" onSubmit={askAboutWord}>
                <label className="rb-cartoon-sr-only" htmlFor="rb-cartoon-ai-question">
                  ఈ పదం గురించి ప్రశ్న
                </label>
                <textarea
                  id="rb-cartoon-ai-question"
                  value={aiQuestion}
                  onChange={(event) => setAiQuestion(event.target.value)}
                  placeholder="ఉదా: ఈ పదం అర్థం ఏమిటి?"
                  maxLength={500}
                  rows={2}
                  disabled={askingAi}
                />
                <button
                  type="submit"
                  className="rb-cartoon-ai-submit"
                  disabled={!aiQuestion.trim() || askingAi}
                >
                  {askingAi ? (
                    <span className="rb-cartoon-spinner" aria-hidden="true" />
                  ) : (
                    <SendIcon size={19} aria-hidden="true" />
                  )}
                  <span>{askingAi ? "సమాధానం వస్తోంది..." : "ప్రశ్న అడగండి"}</span>
                </button>
              </form>
              {aiError && (
                <p className="rb-cartoon-ai-error" role="alert">
                  {aiError}
                </p>
              )}
              {aiAnswer && (
                <div className="rb-cartoon-ai-answer" aria-live="polite">
                  <p className="rb-cartoon-ai-answer-label">సమాధానం</p>
                  <p>{aiAnswer}</p>
                </div>
              )}
            </section>

            <div className="rb-cartoon-quiz">
              <h3>
                <BulbIcon size={20} aria-hidden="true" />
                <span>చూసి చెప్పండి!</span>
              </h3>
              <p>ఈ బొమ్మకు సరైన పదాన్ని ఎంచుకోండి.</p>

              {options.length === 3 ? (
                <div className="rb-cartoon-options">
                  {options.map((option, index) => {
                    const isCorrectOption = option === currentWord;
                    const isWrongOption = wrongAnswers.includes(option);
                    let className = "rb-cartoon-option";
                    if (isSolved && isCorrectOption) className += " is-correct";
                    else if (isWrongOption) className += " is-wrong";

                    return (
                      <button
                        key={`${currentIndex}-${index}-${option}`}
                        type="button"
                        className={className}
                        onClick={() => checkAnswer(option)}
                        disabled={isSolved || isWrongOption}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rb-cartoon-status">Quiz కోసం కనీసం మూడు వేర్వేరు పదాలు అవసరం.</p>
              )}

              {feedback && (
                <p className={`rb-cartoon-feedback ${isSolved ? "is-correct" : "is-wrong"}`} role="status">
                  {isSolved && <CheckIcon size={18} aria-hidden="true" />}
                  {feedback}
                </p>
              )}
            </div>

            <footer className="rb-cartoon-navigation">
              <button
                type="button"
                className="rb-cartoon-nav-button"
                onClick={goPrevious}
                disabled={files.length < 2}
              >
                <ArrowLeftIcon size={20} aria-hidden="true" />
                <span>వెనుకకు</span>
              </button>
              <button
                type="button"
                className="rb-cartoon-nav-button rb-cartoon-next"
                onClick={goNext}
                disabled={files.length < 2}
              >
                <span>తర్వాతి బొమ్మ</span>
                <ArrowRightIcon size={20} aria-hidden="true" />
              </button>
            </footer>

            <p className="rb-cartoon-hint">
              <KeyboardIcon size={16} aria-hidden="true" />
              <span>బాణం కీలతో బొమ్మలు మార్చవచ్చు · Esc నొక్కితే మూసుకుపోతుంది</span>
            </p>
          </section>
        </div>
      )}
    </>
  );
}