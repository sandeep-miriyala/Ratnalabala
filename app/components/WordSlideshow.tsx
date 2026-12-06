
"use client";

import { useEffect, useRef, useState } from "react";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PlayIcon,
  PauseIcon,
  MusicIcon,
  MusicOffIcon,
} from "@yuktishaalaa/yuktai/icons";

interface Cartoon {
  word: string;
  image: string;
}

const EXCLUDED_FILES = new Set([
  "ratnalabala-icons.png",
  "store_icon.png",
]);

const MUSIC_SOURCE = "/MusicPlayer/Style1.mp3";

export default function WordSlideshow() {
  const [cartoons, setCartoons] = useState<Cartoon[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [musicError, setMusicError] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  // Load cartoon manifest
  useEffect(() => {
    let active = true;

    async function loadCartoons() {
      try {
        const response = await fetch(
          "/CarttonByLetter/index.json",
          { cache: "no-cache" }
        );

        if (!response.ok) {
          throw new Error(
            `Cartoon manifest error: ${response.status}`
          );
        }

        const files: unknown = await response.json();

        if (!Array.isArray(files)) {
          throw new Error("Invalid cartoon manifest");
        }

        const images: Cartoon[] = files
          .filter(
            (file): file is string =>
              typeof file === "string" &&
              /\.(png|jpe?g|webp)$/i.test(file) &&
              !EXCLUDED_FILES.has(file.toLowerCase())
          )
          .map((file) => ({
            word: file.replace(/\.[^.]+$/, ""),
            image: `/CarttonByLetter/${encodeURIComponent(file)}`,
          }))
          .sort((a, b) =>
            a.word.localeCompare(b.word, "te")
          );

        if (active) {
          setCartoons(images);
          setLoadError(images.length === 0);
        }
      } catch (error) {
        console.error("Ratnalabala slideshow:", error);

        if (active) {
          setLoadError(true);
        }
      }
    }

    loadCartoons();

    return () => {
      active = false;
    };
  }, []);

  // Automatic slideshow
  useEffect(() => {
    if (!playing || cartoons.length <= 1) return;

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      setPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % cartoons.length);
    }, 3000);

    return () => window.clearInterval(timer);
  }, [playing, cartoons.length]);

  // Stop music on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  // Music toggle
  const toggleMusic = async () => {
    const audio = audioRef.current;

    if (!audio) return;

    if (musicOn) {
      audio.pause();
      setMusicOn(false);
      return;
    }

    try {
      setMusicError(false);
      audio.volume = 0.25;

      await audio.play();
      setMusicOn(true);
    } catch (error) {
      console.error("Music playback failed:", error);
      setMusicOn(false);
      setMusicError(true);
    }
  };

  const previousImage = () => {
    setIndex(
      (prev) =>
        (prev - 1 + cartoons.length) % cartoons.length
    );
  };

  const nextImage = () => {
    setIndex((prev) => (prev + 1) % cartoons.length);
  };

  if (loadError) {
    return (
      <section
        className="rb-word-slideshow"
        aria-label="తెలుగు బొమ్మల పాఠం"
      >
        <p role="status">
          బొమ్మలను ప్రస్తుతం లోడ్ చేయలేకపోయాము.
        </p>
      </section>
    );
  }

  if (cartoons.length === 0) return null;

  const current = cartoons[index];

  return (
    <section
      className="rb-word-slideshow"
      aria-label="తెలుగు బొమ్మల పాఠం"
    >
      {/* Background music */}
      <audio
        ref={audioRef}
        src={MUSIC_SOURCE}
        loop
        preload="none"
        onError={() => {
          console.error(
            "Music file failed to load:",
            MUSIC_SOURCE
          );
          setMusicOn(false);
          setMusicError(true);
        }}
        onPause={() => setMusicOn(false)}
        onPlay={() => setMusicOn(true)}
      />

      <p className="rb-word-slideshow__label">
        🎨 బొమ్మలతో తెలుగు నేర్చుకుందాం
      </p>

      <p className="rb-word-slideshow__intro">
        బొమ్మ చూడండి – పదం చదవండి
      </p>

      {/* Cartoon image */}
      <div className="rb-word-slideshow__picture">
        <img
          key={current.image}
          src={current.image}
          alt={`${current.word} బొమ్మ`}
          width={320}
          height={320}
          loading="eager"
          decoding="async"
        />
      </div>

      {/* Telugu word */}
      <h3
        className="rb-word-slideshow__word"
        lang="te"
        aria-live="polite"
      >
        {current.word}
      </h3>

      <p
        className="rb-word-slideshow__counter"
        aria-label={`మొత్తం ${cartoons.length} బొమ్మల్లో ${index + 1}వ బొమ్మ`}
      >
        {index + 1} / {cartoons.length}
      </p>

      {/* Slideshow controls with YuktAI icons */}
      <div className="rb-word-slideshow__controls">
        <button
          type="button"
          onClick={previousImage}
          aria-label="మునుపటి బొమ్మ"
          title="వెనుకకు"
        >
          <ChevronLeftIcon size={20} />
          <span>వెనుకకు</span>
        </button>

        <button
          type="button"
          onClick={() => setPlaying((prev) => !prev)}
          aria-pressed={playing}
        >
          {playing ? (
            <PauseIcon size={20} />
          ) : (
            <PlayIcon size={20} />
          )}
          <span>
            {playing ? "ఆపు" : "నడుపు"}
          </span>
        </button>

        <button
          type="button"
          onClick={nextImage}
          aria-label="తర్వాతి బొమ్మ"
          title="ముందుకు"
        >
          <span>ముందుకు</span>
          <ChevronRightIcon size={20} />
        </button>
      </div>

      {/* Music controls with YuktAI icons */}
      <div className="rb-word-slideshow__music">
        <button
          type="button"
          onClick={toggleMusic}
          aria-pressed={musicOn}
        >
          {musicOn ? (
            <MusicOffIcon size={20} />
          ) : (
            <MusicIcon size={20} />
          )}

          <span>
            {musicOn
              ? "సంగీతం ఆపు"
              : "సంగీతం వినండి"}
          </span>
        </button>

        {musicError && (
          <p role="alert">
            సంగీతం లోడ్ కాలేదు. MP3 ఫైల్‌ను పరిశీలించండి.
          </p>
        )}
      </div>
    </section>
  );
}
