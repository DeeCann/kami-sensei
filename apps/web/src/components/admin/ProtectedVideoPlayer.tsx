import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { normalizeEmbedUrl, type VideoSourceType } from "@/lib/adminApi";

interface ProtectedVideoPlayerProps {
  sourceType: VideoSourceType;
  videoUrl: string;
  title: string;
  watermarkText?: string;
}

const watermarkPositions = [
  "top-6 left-6",
  "top-6 right-6",
  "bottom-16 right-6",
  "bottom-16 left-6",
  "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
];

export const ProtectedVideoPlayer = ({
  sourceType,
  videoUrl,
  title,
  watermarkText,
}: ProtectedVideoPlayerProps) => {
  const [posIdx, setPosIdx] = useState(0);

  useEffect(() => {
    if (!watermarkText) return;
    const timer = window.setInterval(() => {
      setPosIdx((prev) => (prev + 1) % watermarkPositions.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [watermarkText]);

  return (
    <div
      className="relative w-full aspect-video bg-walnut overflow-hidden select-none rounded-sm border border-sand"
      onContextMenu={(e) => e.preventDefault()}
    >
      {sourceType === "UPLOAD" ? (
        <video
          src={videoUrl}
          controls
          controlsList="nodownload noremoteplayback"
          disablePictureInPicture
          playsInline
          preload="metadata"
          onContextMenu={(e) => e.preventDefault()}
          className="w-full h-full object-contain bg-black"
        />
      ) : (
        <iframe
          src={normalizeEmbedUrl(videoUrl)}
          title={title}
          className="w-full h-full border-0"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}

      {watermarkText && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${watermarkPositions[posIdx]} transition-all duration-1000 px-3 py-1 rounded bg-black/25 text-white/35 text-xs tracking-wider font-mono`}
        >
          {watermarkText}
        </div>
      )}

      <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded bg-forest/80 px-2.5 py-1 text-[10px] uppercase tracking-widest text-sand backdrop-blur-sm">
        <ShieldCheck className="w-3 h-3 text-moss" />
        {sourceType === "UPLOAD" ? "Chroniony stream" : "Zewnętrzny odtwarzacz"}
      </div>
    </div>
  );
};
