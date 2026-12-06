"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const FOLDER = "/CarttonByLetter/";
const INDEX_URL = `${FOLDER}index.json`;

const EXCLUDED_FILES = new Set([
  "ratnalabala-icons.png",
  "store_icon.png",
]);

const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|avif)$/i;

function getWord(filename: string): string {
  return filename.replace(/\.[^/.]+$/, "").trim();
}

export default function WordSlideshow() {
  const [files, setFiles] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [showWord, setShowWord] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadImages() {
      try {
        const response = await fetch(INDEX_URL);

        if (!response.ok) {
          throw new Error("బొమ్మల జాబితా లోడ్ కాలేదు.");
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("index.json లో సరైన బొమ్మల జాబితా లేదు.");
        }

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

        if (active) {
          setFiles(imageFiles);
          if (imageFiles.length === 0) {
            setError("CarttonByLetter ఫోల్డర్‌లో బొమ్మలు కనిపించలేదు.");
          }
        }
      } catch {
        if (active) {
          setError("బొమ్మలు లోడ్ కాలేదు. index.json ఫైల్‌ను పరిశీలించండి.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadImages();

    return () => {
      active = false;
    };
  }, []);

  const currentFile = files[currentIndex];
  const currentWord = currentFile ? getWord(currentFile) : "";

  const options = useMemo(() => {
    if (files.length < 3) return [];

    const otherWords = files
      .filter((_, index) => index !== currentIndex)
      .map(getWord);

    const first = otherWords[currentIndex % otherWords.length];
    const second =
      otherWords[(currentIndex + 1) % otherWords.length];

    const choices = [currentWord, first, second];

    // ప్రతి బొమ్మకు సమాధానాల క్రమం మారుతుంది
    const shift = currentIndex % choices.length;

    return [
      ...choices.slice(shift),
      ...choices.slice(0, shift),
    ];
  }, [files, currentIndex, currentWord]);

  const resetLearning = useCallback(() => {
    setShowWord(false);
    setSelectedAnswer("");
    setFeedback("");
  }, []);

  const closePopup = useCallback(() => {
    setIsOpen(false);
    resetLearning();
  }, [resetLearning]);

  const goNext = useCallback(() => {
    setCurrentIndex((index) => (index + 1) % files.length);
    resetLearning();
  }, [files.length, resetLearning]);

  const goPrevious = useCallback(() => {
    setCurrentIndex((index) => (index - 1 + files.length) % files.length);
    resetLearning();
  }, [files.length, resetLearning]);

  useEffect(() => {
    if (!isOpen || files.length === 0) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closePopup();
      } else if (event.key === "ArrowRight") {
        goNext();
      } else if (event.key === "ArrowLeft") {
        goPrevious();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, files.length, closePopup, goNext, goPrevious]);

  function checkAnswer(answer: string) {
    if (selectedAnswer) return;

    setSelectedAnswer(answer);

    if (answer === currentWord) {
      setFeedback("🎉 చాలా బాగా చెప్పారు! సరైన సమాధానం.");
    } else {
      setFeedback("మరోసారి ప్రయత్నించండి. సరైన పదాన్ని గమనించండి.");
    }
  }

  return (
    <>
      <div className="rb-cartoon-launch-wrap">
        <button
          type="button"
          className="rb-cartoon-launch"
          onClick={() => setIsOpen(true)}
          disabled={loading || files.length === 0}
        >
          {loading
            ? "బొమ్మలు సిద్ధమవుతున్నాయి..."
            : "🖼️ బొమ్మలతో తెలుగు నేర్చుకోండి"}
        </button>

        {error && (
          <p className="rb-cartoon-status" role="status">
            {error}
          </p>
        )}
      </div>

      {isOpen && currentFile && (
        <div
          className="rb-cartoon-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePopup();
          }}
        >
          <section
            className="rb-cartoon-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rb-cartoon-title"
          >
            <header className="rb-cartoon-header">
              <div>
                <p className="rb-cartoon-eyebrow">రత్నాలబాల · తెలుగు అభ్యాసం</p>
                <h2 id="rb-cartoon-title">
                  బొమ్మ చూడు – పదం నేర్చుకో
                </h2>
              </div>

              <button
                type="button"
                className="rb-cartoon-close"
                onClick={closePopup}
                aria-label="మూసివేయండి"
              >
                ×
              </button>
            </header>

            <div className="rb-cartoon-progress">
              <span>
                బొమ్మ {currentIndex + 1} / {files.length}
              </span>
              <div
                className="rb-cartoon-progress-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={files.length}
                aria-valuenow={currentIndex + 1}
              >
                <span
                  className="rb-cartoon-progress-value"
                  style={{
                    width: `${((currentIndex + 1) / files.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="rb-cartoon-picture">
              <img
                src={`${FOLDER}${encodeURIComponent(currentFile)}`}
                alt="తెలుగు పదాన్ని నేర్చుకోవడానికి ఒక కార్టూన్ బొమ్మ"
                className="rb-cartoon-image"
              />
            </div>

            <div className="rb-cartoon-learning">
              {showWord ? (
                <p className="rb-cartoon-word" aria-live="polite">
                  {currentWord}
                </p>
              ) : (
                <p className="rb-cartoon-question">
                  ఈ బొమ్మ ఏమిటో చెప్పగలరా?
                </p>
              )}

              <button
                type="button"
                className="rb-cartoon-primary"
                onClick={() => setShowWord(true)}
              >
                {showWord ? "పదం చూశారు ✓" : "పదం తెలుసుకోండి"}
              </button>
            </div>

            <div className="rb-cartoon-quiz">
              <h3>చూసి చెప్పండి!</h3>
              <p>ఈ బొమ్మకు సరైన పదాన్ని ఎంచుకోండి.</p>

              {options.length === 3 ? (
                <div className="rb-cartoon-options">
                  {options.map((option, index) => {
                    const isCorrect = option === currentWord;
                    const isSelected = selectedAnswer === option;

                    let className = "rb-cartoon-option";

                    if (selectedAnswer && isCorrect) {
                      className += " is-correct";
                    } else if (isSelected && !isCorrect) {
                      className += " is-wrong";
                    }

                    return (
                      <button
                        key={`${currentIndex}-${index}-${option}`}
                        type="button"
                        className={className}
                        onClick={() => checkAnswer(option)}
                        disabled={Boolean(selectedAnswer)}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rb-cartoon-status">
                  Quiz కోసం కనీసం మూడు బొమ్మలు అవసరం.
                </p>
              )}

              {feedback && (
                <p
                  className={`rb-cartoon-feedback ${
                    selectedAnswer === currentWord
                      ? "is-correct"
                      : "is-wrong"
                  }`}
                  role="status"
                >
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
                ← వెనుకకు
              </button>

              <button
                type="button"
                className="rb-cartoon-nav-button rb-cartoon-next"
                onClick={goNext}
                disabled={files.length < 2}
              >
                తర్వాతి బొమ్మ →
              </button>
            </footer>

            <p className="rb-cartoon-hint">
              కీబోర్డ్‌లో ← → బాణాలతో బొమ్మలు మార్చవచ్చు · Esc నొక్కితే మూసుకుపోతుంది
            </p>
          </section>
        </div>
      )}
    </>
  );
}