import axios from "axios";
import * as cheerio from "cheerio";

export interface ScrapedMeeting {
  title: string;
  date: Date;
  swagitVideoId: string;
  transcriptUrl: string;
}

export class SwagitScraper {
  async fetchMeetingList(baseUrl: string, viewId: string, limit = 12, titleFilter?: string): Promise<ScrapedMeeting[]> {
    try {
      const url = `${baseUrl}/views/${viewId}/`;
      console.log(`Fetching meeting list from: ${url}${titleFilter ? ` (filtering by: "${titleFilter}")` : ''}`);
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MeetingTracker/1.0)',
        },
      });

      const $ = cheerio.load(response.data);
      const meetings: ScrapedMeeting[] = [];

      console.log(`Parsing HTML, found ${$('tr').length} table rows`);

      $('tr').each((_, row) => {
        const $row = $(row);
        const cols = $row.find('td');
        
        if (cols.length < 2) {
          return;
        }

        const dateText = cols.eq(1).text().trim();
        const linkTag = cols.eq(0).find('a[href]').first();
        const title = linkTag.text().trim();
        const href = linkTag.attr('href');

        if (!href || !title || !dateText) {
          return;
        }

        if (!href.includes('/videos/') || href.endsWith('/agenda')) {
          return;
        }

        const videoIdMatch = href.match(/\/videos\/(\d+)/);
        if (!videoIdMatch) {
          return;
        }

        const videoId = videoIdMatch[1];
        const parsedDate = this.parseDate(dateText);
        
        if (parsedDate) {
          if (titleFilter && !this.matchesTitleFilter(title, titleFilter)) {
            return;
          }
          
          console.log(`Found meeting: ${title} (${dateText}) - Video ID: ${videoId}`);
          meetings.push({
            title,
            date: parsedDate,
            swagitVideoId: videoId,
            transcriptUrl: `${baseUrl}/videos/${videoId}/transcript`,
          });
        }
      });

      console.log(`Total meetings found: ${meetings.length}`);
      
      return meetings
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error fetching meeting list:', error);
      throw new Error(`Failed to fetch meetings from Swagit: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async fetchTranscript(transcriptUrl: string): Promise<string> {
    try {
      console.log(`Fetching transcript from: ${transcriptUrl}`);
      const response = await axios.get(transcriptUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MeetingTracker/1.0)',
        },
      });

      const transcript = response.data.trim();
      console.log(`Transcript length: ${transcript.length} characters`);
      
      return transcript || 'Transcript not available';
    } catch (error) {
      console.error('Error fetching transcript:', error);
      return 'Error fetching transcript';
    }
  }

  private matchesTitleFilter(title: string, filter: string): boolean {
    const lowerTitle = title.toLowerCase();
    const parts = filter.split(' ');
    
    for (const part of parts) {
      if (part.startsWith('!')) {
        const excludeTerm = part.slice(1).toLowerCase();
        if (lowerTitle.includes(excludeTerm)) {
          return false;
        }
      } else {
        if (!lowerTitle.includes(part.toLowerCase())) {
          return false;
        }
      }
    }
    
    return true;
  }

  private parseDate(dateStr: string): Date | null {
    try {
      const cleaned = dateStr.replace(/\s+/g, ' ').trim();
      const parsed = new Date(cleaned);
      
      if (!isNaN(parsed.getTime())) {
        // Create a new date using the local date components to avoid timezone shifts
        // This ensures "November 5, 2024" stays as November 5 regardless of timezone
        const localDate = new Date(
          parsed.getFullYear(),
          parsed.getMonth(),
          parsed.getDate(),
          12, // Use noon to avoid any DST or timezone edge cases
          0,
          0
        );
        return localDate;
      }

      return null;
    } catch {
      return null;
    }
  }
}

export const scraper = new SwagitScraper();
