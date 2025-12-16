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

  private parseDateFromTitle(title: string): Date | null {
    // Try to parse dates in common formats from meeting titles
    // Format: MM/DD/YYYY or MM-DD-YYYY
    const dateMatch = title.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dateMatch) {
      const month = parseInt(dateMatch[1], 10) - 1;
      const day = parseInt(dateMatch[2], 10);
      const year = parseInt(dateMatch[3], 10);
      const date = new Date(year, month, day);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    
    // Format: Month DD, YYYY (e.g., "January 15, 2025")
    const longDateMatch = title.match(/(\w+)\s+(\d{1,2}),?\s+(\d{4})/);
    if (longDateMatch) {
      const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                          'july', 'august', 'september', 'october', 'november', 'december'];
      const monthIndex = monthNames.indexOf(longDateMatch[1].toLowerCase());
      if (monthIndex !== -1) {
        const day = parseInt(longDateMatch[2], 10);
        const year = parseInt(longDateMatch[3], 10);
        const date = new Date(year, monthIndex, day);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    }
    
    return null;
  }

  private async fetchPlaylistVideosFallback(playlistId: string, limit: number): Promise<YouTubeVideo[]> {
    try {
      const response = await axios.get(
        `https://www.youtube.com/playlist?list=${playlistId}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
        }
      );

      const html = response.data;
      const allVideos: YouTubeVideo[] = [];
      const now = new Date();

      // Extract ytInitialData JSON from the page - this contains the actual playlist data
      const ytInitialDataMatch = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
      if (!ytInitialDataMatch) {
        console.log("Could not find ytInitialData in page, falling back to simple extraction");
        return this.simplePlaylistExtract(html, limit);
      }

      try {
        const ytData = JSON.parse(ytInitialDataMatch[1]);
        
        // Navigate to playlist contents - the structure is:
        // contents.twoColumnBrowseResultsRenderer.tabs[0].tabRenderer.content.sectionListRenderer.contents[0].itemSectionRenderer.contents[0].playlistVideoListRenderer.contents
        const tabs = ytData?.contents?.twoColumnBrowseResultsRenderer?.tabs;
        if (!tabs || !tabs[0]) {
          console.log("Could not find tabs in ytInitialData");
          return this.simplePlaylistExtract(html, limit);
        }

        const sectionContents = tabs[0]?.tabRenderer?.content?.sectionListRenderer?.contents;
        if (!sectionContents || !sectionContents[0]) {
          console.log("Could not find section contents in ytInitialData");
          return this.simplePlaylistExtract(html, limit);
        }

        const playlistRenderer = sectionContents[0]?.itemSectionRenderer?.contents?.[0]?.playlistVideoListRenderer;
        if (!playlistRenderer || !playlistRenderer.contents) {
          console.log("Could not find playlistVideoListRenderer in ytInitialData");
          return this.simplePlaylistExtract(html, limit);
        }

        // Extract videos from the playlist renderer
        for (const item of playlistRenderer.contents) {
          const videoRenderer = item.playlistVideoRenderer;
          if (!videoRenderer) continue;

          const videoId = videoRenderer.videoId;
          const title = videoRenderer.title?.runs?.[0]?.text || `Video`;
          
          if (!videoId || videoId.length !== 11) continue;

          const parsedDate = this.parseDateFromTitle(title);
          
          allVideos.push({
            videoId,
            title,
            publishedAt: parsedDate || new Date(),
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/default.jpg`,
          });
        }

        console.log(`Parsed ${allVideos.length} videos from playlist ytInitialData`);

      } catch (parseError) {
        console.log("Error parsing ytInitialData, falling back to simple extraction:", parseError);
        return this.simplePlaylistExtract(html, limit);
      }

      // Filter out future meetings (scheduled but not yet occurred)
      const pastVideos = allVideos.filter(video => {
        const parsedDate = this.parseDateFromTitle(video.title);
        if (parsedDate && parsedDate > now) {
          console.log(`Skipping future/scheduled meeting: ${video.title} (${parsedDate.toDateString()})`);
          return false;
        }
        return true;
      });

      // Sort by date descending (most recent first) and take the requested limit
      pastVideos.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
      const videos = pastVideos.slice(0, limit);

      console.log(`Fetched ${allVideos.length} total videos, ${pastVideos.length} past meetings, returning ${videos.length} (fallback method)`);
      return videos;
    } catch (error) {
      console.error("Error with fallback YouTube fetch:", error);
      throw new Error("Failed to fetch YouTube playlist videos");
    }
  }

  // Simple fallback extraction when ytInitialData parsing fails
  private simplePlaylistExtract(html: string, limit: number): YouTubeVideo[] {
    const videos: YouTubeVideo[] = [];
    const now = new Date();
    const seenVideoIds = new Set<string>();
    
    // Look for playlistVideoRenderer patterns specifically
    const playlistVideoPattern = /"playlistVideoRenderer":\s*\{[^}]*"videoId":"([a-zA-Z0-9_-]{11})"[^}]*"title":\{"runs":\[\{"text":"([^"]+)"\}/g;
    
    let match;
    while ((match = playlistVideoPattern.exec(html)) !== null) {
      const videoId = match[1];
      const title = match[2];
      
      if (!videoId || seenVideoIds.has(videoId)) continue;
      seenVideoIds.add(videoId);
      
      const parsedDate = this.parseDateFromTitle(title);
      
      // Skip future meetings
      if (parsedDate && parsedDate > now) {
        console.log(`Skipping future/scheduled meeting: ${title} (${parsedDate.toDateString()})`);
        continue;
      }
      
      videos.push({
        videoId,
        title,
        publishedAt: parsedDate || new Date(),
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/default.jpg`,
      });
      
      if (videos.length >= limit) break;
    }
    
    console.log(`Simple extraction found ${videos.length} playlist videos`);
    return videos;
  }

  async fetchTranscript(videoId: string): Promise<string> {
    try {
      console.log(`Fetching transcript for YouTube video: ${videoId}`);
      
      const watchPageResponse = await axios.get(
        `https://www.youtube.com/watch?v=${videoId}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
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

      // Decode the URL and request JSON format (srv3)
      let captionUrl = englishTrack.baseUrl.replace(/\\u0026/g, "&");
      
      // Try JSON format first (srv3), which is YouTube's current format
      const jsonUrl = captionUrl + "&fmt=json3";
      
      try {
        const jsonResponse = await axios.get(jsonUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
        });

        const transcriptData = jsonResponse.data;
        const transcriptLines: string[] = [];

        // Parse JSON format - events contain segments with text
        if (transcriptData.events) {
          for (const event of transcriptData.events) {
            if (event.segs) {
              for (const seg of event.segs) {
                if (seg.utf8 && seg.utf8.trim()) {
                  transcriptLines.push(seg.utf8.trim());
                }
              }
            }
          }
        }

        const fullTranscript = transcriptLines.join(" ").replace(/\s+/g, " ").trim();
        
        if (fullTranscript.length > 0) {
          console.log(`Transcript fetched successfully (JSON format): ${fullTranscript.length} characters`);
          return fullTranscript;
        }
      } catch (jsonError) {
        console.log(`JSON format failed, trying XML format for video ${videoId}`);
      }

      // Fallback to XML format
      const transcriptResponse = await axios.get(captionUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MeetingTracker/1.0)",
        },
      });

      const transcriptData = transcriptResponse.data;
      
      // Check if response is XML
      if (typeof transcriptData === 'string' && transcriptData.includes('<text')) {
        const transcriptLines: string[] = [];
        const textPattern = /<text[^>]*>([^<]*)<\/text>/g;
        let match;
        
        while ((match = textPattern.exec(transcriptData)) !== null) {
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
        console.log(`Transcript fetched successfully (XML format): ${fullTranscript.length} characters`);
        return fullTranscript || "Transcript not available";
      }

      console.log(`Could not parse transcript for video ${videoId}`);
      return "Transcript not available - unrecognized format";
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
