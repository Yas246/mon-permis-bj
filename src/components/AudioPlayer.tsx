"use client";

import { useEffect, useRef, useState } from "react";

interface AudioPlayerProps {
  /** Adresse du fichier audio (ex. « /audios/q123.mp3 »). */
  src: string;
}

/** Icône haut-parleur (lecture). */
function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z" />
    </svg>
  );
}

/** Icône pause (lecture en cours). */
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
    </svg>
  );
}

/**
 * Bouton lecture/pause de l'audio d'une question. Disparaît silencieusement
 * si le fichier est indisponible (erreur de chargement).
 */
export default function AudioPlayer({ src }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUnavailable, setIsUnavailable] = useState(false);

  // Changement de source ou démontage : stoppe et libère l'audio en cours.
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [src]);

  if (isUnavailable) return null;

  const toggle = () => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio();
      // Pas de téléchargement avant un clic : l'audio ne pèse dans le cache
      // (PWA) qu'après une écoute effective.
      audio.preload = "none";
      audio.src = src;
      audio.addEventListener("ended", () => setIsPlaying(false));
      audio.addEventListener("error", () => {
        setIsPlaying(false);
        setIsUnavailable(true);
      });
      audioRef.current = audio;
    }

    // Optimiste : l'état bascule aussitôt ; en cas d'échec de chargement,
    // la promesse de play() rejette et le bouton disparaît.
    setIsPlaying(true);
    const playback = audio.play();
    if (playback) {
      playback.catch(() => {
        setIsPlaying(false);
        setIsUnavailable(true);
      });
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isPlaying ? "Arrêter la lecture de la question" : "Écouter la question"}
      title="Écouter la question"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-colors hover:bg-blue-700"
    >
      {isPlaying ? <PauseIcon /> : <SpeakerIcon />}
    </button>
  );
}