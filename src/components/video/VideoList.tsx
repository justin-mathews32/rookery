import { ExternalLink } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useVideoData } from '@/data/videoData';
import { gothamSearchUrl } from '@/lib/videos';
import { VideoCard } from './VideoCard';

/** GothamChess videos for an opening, or a search link when none have been matched. */
export function VideoList({ openingId, openingName, max = 3 }: { openingId: string; openingName: string; max?: number }) {
  const data = useVideoData();
  if (!data) return <Skeleton className="h-24 w-full" />;
  const videos = data.videosFor(openingId).slice(0, max);
  const search = (
    <a
      href={gothamSearchUrl(openingName)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-control bg-raise px-3 py-2 text-sm font-semibold hover:bg-raise-2"
      data-testid="video-search-link"
    >
      <ExternalLink size={14} /> Search GothamChess on YouTube
    </a>
  );
  if (videos.length === 0) {
    return (
      <div data-testid="video-list">
        <p className="mb-2 text-sm text-muted">No verified GothamChess video is matched to this opening yet.</p>
        {search}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3" data-testid="video-list">
      {videos.map((v) => (
        <VideoCard key={v.id} video={v} />
      ))}
      <div>{search}</div>
    </div>
  );
}
