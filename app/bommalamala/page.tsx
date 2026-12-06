"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { DownloadRounded as DownloadRoundedIcon } from "@/lib/yuktai-icons";

export default function BommalamalaPage() {
  const [word, setWord] = useState("");
  const [image, setImage] = useState<{ url: string; word: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    return () => {
      if (image) URL.revokeObjectURL(image.url);
    };
  }, [image]);

  async function generateImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanWord = word.trim();
    if (!/^[\u0C00-\u0C7F\s]+$/u.test(cleanWord)) {
      setError("తెలుగు పదాన్ని మాత్రమే నమోదు చేయండి.");
      return;
    }

    setError(null);
    setIsGenerating(true);
    try {
      const response = await fetch("/api/bommalamala", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: cleanWord }),
      });
      if (!response.ok) {
        setError("బొమ్మల సేవను ప్రారంభించలేకపోయాం. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.");
        return;
      }

      const submitted: unknown = await response.json();
      if (!submitted || typeof submitted !== "object" || !("id" in submitted) || typeof submitted.id !== "string") {
        throw new Error("Image service returned an invalid job");
      }

      let imageResponse: Response | null = null;
      for (let attempt = 0; attempt < 45; attempt++) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 3000));
        const statusResponse = await fetch(`/api/bommalamala?id=${encodeURIComponent(submitted.id)}`, { cache: "no-store" });
        if (statusResponse.status === 202) continue;
        if (!statusResponse.ok) {
          setError("బొమ్మ తయారు కాలేదు. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.");
          return;
        }
        imageResponse = statusResponse;
        break;
      }
      if (!imageResponse) {
        setError("బొమ్మ తయారీలో ఆలస్యం అవుతోంది. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి.");
        return;
      }

      const sourceImage = await imageResponse.blob();
      const bitmap = await createImageBitmap(sourceImage);
      let png: Blob;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not create image canvas");
        context.drawImage(bitmap, 0, 0);
        png = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((result) => {
            if (result) resolve(result);
            else reject(new Error("Could not encode PNG"));
          }, "image/png");
        });
      } finally {
        bitmap.close();
      }

      const nextImageUrl = URL.createObjectURL(png);
      setImage({ url: nextImageUrl, word: cleanWord });
    } catch (generationError) {
      console.error("బొమ్మలమాల: బొమ్మ తయారీలో సమస్య", generationError);
      setError("బొమ్మ తయారీలో సమస్య వచ్చింది. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.");
    } finally {
      setIsGenerating(false);
    }
  }

  const filename = image ? `bommalamala-${image.word.replace(/\s+/g, "-")}.png` : "bommalamala.png";

  return (
    <div className="rb-bommalamala" lang="te" aria-busy={isGenerating}>
      <h1 className="rb-page-title">బొమ్మలమాల</h1>
      <p className="rb-bommalamala__intro">
        ఒక తెలుగు పదం ఇవ్వండి — దానికి సరిపోయే కార్టూన్ బొమ్మను తయారు చేసుకోండి.
      </p>

      <form className="rb-bommalamala__form" onSubmit={generateImage}>
        <label className="rb-bommalamala__label" htmlFor="bommalamala-word">
          తెలుగు పదం
        </label>
        <input
          id="bommalamala-word"
          className="rb-bommalamala__input"
          type="text"
          lang="te"
          autoComplete="off"
          maxLength={40}
          value={word}
          onChange={(event) => {
            setWord(event.target.value);
            setError(null);
          }}
          placeholder="ఉదా: ఆవు"
          required
        />
        <button className="rb-btn rb-btn--primary rb-btn--lg" type="submit" disabled={isGenerating}>
          {isGenerating ? "బొమ్మ తయారవుతోంది…" : "బొమ్మ తయారు చేయండి"}
        </button>
      </form>

      <p className="rb-bommalamala__privacy">
        మీ పదం AI Horde సేవకు పంపబడుతుంది. అనామక అభ్యర్థనల బొమ్మలు వారి నిబంధనల ప్రకారం పంచబడవచ్చు; వ్యక్తిగత సమాచారం ఇవ్వవద్దు.
      </p>
      <p className="rb-bommalamala__note">
        గమనిక: ఈ చిత్ర మోడల్‌కు తెలుగు పదాలు కొన్నిసార్లు సరిగ్గా అర్థం కాకపోవచ్చు.
      </p>

      {error && (
        <p className="rb-bommalamala__status" role="alert">
          {error}
        </p>
      )}

      {image && (
        <section className="rb-bommalamala__result" aria-label="తయారైన బొమ్మ">
          <Image
            src={image.url}
            alt={`${image.word} పదానికి తయారైన బొమ్మ`}
            width={512}
            height={512}
            unoptimized
            className="rb-bommalamala__image"
          />
          <a className="rb-btn rb-btn--outline rb-btn--lg" href={image.url} download={filename}>
            <DownloadRoundedIcon aria-hidden />
            PNG బొమ్మను దించుకోండి
          </a>
        </section>
      )}
    </div>
  );
}
