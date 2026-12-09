import {
  useEffect,
  useRef,
  useState,
  AudioHTMLAttributes,
  ImgHTMLAttributes,
  VideoHTMLAttributes,
} from "react";
import { PROTECTED_AUDIO_BUCKET, parseStorageUrl, toSignedUrl } from "@/lib/signedMedia";

function useSignedSrc(src: string | undefined) {
  const [resolved, setResolved] = useState<string | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    if (!src) {
      setResolved(undefined);
      return;
    }
    const raw = String(src);
    toSignedUrl(raw)
      .then((u) => {
        if (alive) setResolved(u || raw);
      })
      .catch(() => {
        if (alive) setResolved(raw);
      });
    return () => {
      alive = false;
    };
  }, [src]);
  return resolved;
}

export function SecureImage({ src, ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const resolved = useSignedSrc(src ? String(src) : undefined);
  if (!resolved) {
    return <div className={rest.className} aria-hidden style={{ background: "transparent" }} />;
  }
  return <img src={resolved} {...rest} />;
}

export function SecureVideo({ src, poster, ...rest }: VideoHTMLAttributes<HTMLVideoElement>) {
  const resolved = useSignedSrc(src ? String(src) : undefined);
  const resolvedPoster = useSignedSrc(poster ? String(poster) : undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [resolved]);
  if (!resolved) {
    return <div className={rest.className} aria-hidden style={{ background: "transparent" }} />;
  }
  if (failed) {
    return (
      <div
        className={rest.className}
        role="alert"
        style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: 12, textAlign: "center", padding: 8 }}
      >
        Video unavailable (unsupported format or failed to load)
      </div>
    );
  }
  return <video src={resolved} poster={resolvedPoster} preload="metadata" onError={() => setFailed(true)} {...rest} />;
}

export function SecureAudio({ src, onError, onLoadedMetadata, onPlaying, ...rest }: AudioHTMLAttributes<HTMLAudioElement>) {
  const raw = src ? String(src) : undefined;
  const initial = useSignedSrc(raw);
  const [renewed, setRenewed] = useState<string | undefined>(undefined);
  const audio = useRef<HTMLAudioElement>(null);
  const resume = useRef<{ time: number; play: boolean } | null>(null);
  const renewals = useRef(0);
  useEffect(() => { setRenewed(undefined); resume.current = null; renewals.current = 0; }, [raw]);
  const resolved = renewed ?? initial;
  if (!resolved) {
    return (
      <div className="h-10 w-full animate-pulse rounded-md bg-muted" aria-hidden />
    );
  }
  return (
    <audio
      ref={audio}
      src={resolved}
      {...rest}
      onPlaying={(e) => { renewals.current = 0; onPlaying?.(e); }}
      onLoadedMetadata={(e) => {
        const at = resume.current;
        resume.current = null;
        if (at) {
          e.currentTarget.currentTime = at.time;
          if (at.play) void e.currentTarget.play().catch(() => undefined);
        }
        onLoadedMetadata?.(e);
      }}
      onError={(e) => {
        // A paid episode's link is short-lived. When it runs out, ask for a new one, which
        // re-checks access; if access has ended no new link is issued and playback stops.
        const el = audio.current;
        if (raw && el && parseStorageUrl(raw)?.bucket === PROTECTED_AUDIO_BUCKET && renewals.current < 3) {
          renewals.current += 1;
          const at = { time: el.currentTime, play: !el.paused };
          void toSignedUrl(raw, undefined, true).then((next) => {
            if (next && next !== raw && next !== resolved) { resume.current = at; setRenewed(next); }
            else onError?.(e);
          });
          return;
        }
        onError?.(e);
      }}
    />
  );
}
