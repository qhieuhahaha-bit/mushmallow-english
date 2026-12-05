"use client";

import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * YouTube video that loads only when the learner clicks play (privacy-enhanced
 * domain, no third-party requests until then). Always shows a link to the
 * original video in case embedding is disabled.
 */
export function VideoEmbed({ videoId, title, channel }: { videoId: string; title: string; channel: string }) {
  const [active, setActive] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <div className="relative aspect-video bg-muted">
        {active ? (
          <iframe
            className="absolute inset-0 size-full"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setActive(true)}
            className="group absolute inset-0 flex flex-col items-center justify-center gap-3"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-blush text-[#2f2a26] shadow-sm transition-transform group-hover:scale-105">
              <Play className="size-6 translate-x-0.5" aria-hidden />
            </span>
            <span className="text-sm text-muted-foreground">Bấm để tải video từ YouTube</span>
          </button>
        )}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">Nguồn: {channel} (YouTube)</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={watchUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden />
            Xem trên YouTube
          </a>
        </Button>
      </figcaption>
    </figure>
  );
}
