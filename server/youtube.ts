import axios from "axios";

interface YouTubeVideo {
  videoId: string;
  title: string;
  publishedAt: Date;
  thumbnailUrl: string;
}

interface YouTubeTranscriptSegment {
  text: string;
  start: number;
  duration: number;
}

export class YouTubeService {
  private apiKey: string | null;

  constructor() {
    this.apiKey = process.env.YOUTUBE_API_KEY || null;
  }

  extractPlaylistId(playlistUrl: string): string | null {
    const urlMatch = playlistUrl.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    return urlMatch ? urlMatch[1] : null;
  }

  async fetchPlaylistVideos(playlistUrl: string, limit = 12): Promise<YouTubeVideo[]> {
    const playlistId = this.extractPlaylistId(playlistUrl);
    if (!playlistId) {
      throw new Error("Invalid YouTube playlist URL");
    }

    if (!this.apiKey) {
      console.log("YouTube API key not configured, using fallback method");
      return this.fetchPlaylistVideosFallback(playlistId, limit);
    }

    try {
      const response = await axios.get(
        `https://www.googleapis.com/youtube/v3/playlistItems`,
        {
          params: {
            part: "snippet",
            playlistId: playlistId,
            maxResults: limit,
            key: this.apiKey,
          },
        }
      );

      return response.data.items.map((item: any) => ({
        videoId: item.snippet.resourceId.videoId,
        title: item.snippet.title,
        publishedAt: new Date(item.snippet.publishedAt),
        thumbnailUrl: item.snippet.thumbnails?.default?.url || "",
      }));
    } catch (error) {
      console.error("Error fetching YouTube playlist:", error);
      throw new Error(
        `Failed to fetch YouTube playlist: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  private async fetchPlaylistVideosFallback(playlistId: string, limit: number): Promise<YouTubeVideo[]> {
    try {
      const response = await axios.get(
        `https://www.youtube.com/playlist?list=${playlistId}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; MeetingTracker/1.0)",
            "Accept-Language": "en-US,en;q=0.9",
          },
        }
      );

      const html = response.data;
      const videos: YouTubeVideo[] = [];

      const videoPattern = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      const titlePattern = /"title":\{"runs":\[\{"text":"([^"]+)"\}\]/g;

      const videoMatches = [...html.matchAll(videoPattern)];
      const titleMatches = [...html.matchAll(titlePattern)];

      const seenVideoIds = new Set<string>();

      for (let i = 0; i < Math.min(videoMatches.length, limit * 3); i++) {
        const videoId = videoMatches[i]?.[1];
        if (videoId && !seenVideoIds.has(videoId) && videoId.length === 11) {
          seenVideoIds.add(videoId);
          videos.push({
            videoId,
            title: titleMatches[videos.length]?.[1] || `Video ${videos.length + 1}`,
            publishedAt: new Date(),
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/default.jpg`,
          });
          if (videos.length >= limit) break;
        }
      }

      console.log(`Fetched ${videos.length} videos from YouTube playlist (fallback method)`);
      return videos;
    } catch (error) {
      console.error("Error with fallback YouTube fetch:", error);
      throw new Error("Failed to fetch YouTube playlist videos");
    }
  }

  async fetchTranscript(videoId: string): Promise<string> {
    try {
      console.log(`Fetching transcript for YouTube video: ${videoId}`);
      
      const watchPageResponse = await axios.get(
        `https://www.youtube.com/watch?v=${videoId}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept-Language": "en-US,en;q=0.9",
          },
        }
      );

      const html = watchPageResponse.data;

      const captionTrackMatch = html.match(/"captionTracks":\s*\[(.*?)\]/);
      if (!captionTrackMatch) {
        console.log(`No captions found for video ${videoId}`);
        return "Transcript not available - no captions found for this video";
      }

      const captionTracksJson = `[${captionTrackMatch[1]}]`;
      let captionTracks;
      try {
        captionTracks = JSON.parse(captionTracksJson);
      } catch {
        console.log(`Failed to parse caption tracks for video ${videoId}`);
        return "Transcript not available - failed to parse captions";
      }

      const englishTrack = captionTracks.find(
        (track: any) =>
          track.languageCode === "en" ||
          track.languageCode?.startsWith("en-")
      ) || captionTracks[0];

      if (!englishTrack || !englishTrack.baseUrl) {
        return "Transcript not available - no suitable caption track found";
      }

      const captionUrl = englishTrack.baseUrl.replace(/\\u0026/g, "&");
      const transcriptResponse = await axios.get(captionUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MeetingTracker/1.0)",
        },
      });

      const transcriptXml = transcriptResponse.data;
      const textMatches = transcriptXml.matchAll(/<text[^>]*>([^<]*)<\/text>/g);
      
      const transcriptLines: string[] = [];
      for (const match of textMatches) {
        const text = match[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/\n/g, " ")
          .trim();
        if (text) {
          transcriptLines.push(text);
        }
      }

      const fullTranscript = transcriptLines.join(" ");
      console.log(`Transcript fetched successfully: ${fullTranscript.length} characters`);
      
      return fullTranscript || "Transcript not available";
    } catch (error) {
      console.error(`Error fetching transcript for video ${videoId}:`, error);
      return "Error fetching transcript";
    }
  }

  getVideoUrl(videoId: string): string {
    return `https://www.youtube.com/watch?v=${videoId}`;
  }
}

export const youtubeService = new YouTubeService();
