import { embedUrl } from '@/features/kit/youtube.js';

/** The part of the tutorial that shows the finished item, in YouTube's own player. */
export function FinishedClip({ clip, title, credit }) {
  return (
    <section aria-labelledby="finished" className="grid gap-2">
      <h2 id="finished" className="text-[1.05rem]">
        See it finished
      </h2>
      <div className="stitched rounded-card border border-line bg-surface p-2.5">
        <iframe
          src={embedUrl(clip.youtubeId, clip)}
          title={`Finished ${title}, from the video`}
          className="aspect-video w-full rounded-md bg-[#141118]"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      {credit?.name && (
        <p className="text-[13px] text-muted">
          Video by{' '}
          {credit.url ? (
            <a href={credit.url} target="_blank" rel="noopener noreferrer">
              {credit.name}
            </a>
          ) : (
            credit.name
          )}
        </p>
      )}
    </section>
  );
}
