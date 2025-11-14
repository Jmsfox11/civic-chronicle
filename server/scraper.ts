import axios from "axios";
import * as cheerio from "cheerio";

export interface ScrapedMeeting {
  title: string;
  date: Date;
  swagitVideoId: string;
  transcriptUrl: string;
}

export class SwagitScraper {
  async fetchMeetingList(baseUrl: string, viewId: string, limit = 12): Promise<ScrapedMeeting[]> {
    try {
      const url = `${baseUrl}/views/${viewId}/`;
      console.log(`Fetching meeting list from: ${url}`);
      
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
        const dateText = $row.find('td').eq(0).text().trim();
        const titleLink = $row.find('a').first();
        const title = titleLink.text().trim();
        const href = titleLink.attr('href');

        if (dateText && title && href) {
          const videoIdMatch = href.match(/\/videos\/(\d+)/);
          if (videoIdMatch) {
            const videoId = videoIdMatch[1];
            const parsedDate = this.parseDate(dateText);
            
            if (parsedDate) {
              console.log(`Found meeting: ${title} (${dateText}) - Video ID: ${videoId}`);
              meetings.push({
                title,
                date: parsedDate,
                swagitVideoId: videoId,
                transcriptUrl: `${baseUrl}/videos/${videoId}/transcript`,
              });
            }
          }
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
      const response = await axios.get(transcriptUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MeetingTracker/1.0)',
        },
      });

      const $ = cheerio.load(response.data);
      
      let transcript = '';
      $('.transcript-line, .transcript-item, [class*="transcript"]').each((_, elem) => {
        const text = $(elem).text().trim();
        if (text) {
          transcript += text + '\n';
        }
      });

      if (!transcript) {
        $('body').find('p, div').each((_, elem) => {
          const text = $(elem).text().trim();
          if (text.length > 50) {
            transcript += text + '\n';
          }
        });
      }

      return transcript.trim() || 'Transcript not available';
    } catch (error) {
      console.error('Error fetching transcript:', error);
      return 'Error fetching transcript';
    }
  }

  private parseDate(dateStr: string): Date | null {
    try {
      const cleaned = dateStr.replace(/\s+/g, ' ').trim();
      
      const formats = [
        /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,
        /(\w+)\s+(\d{1,2}),?\s+(\d{4})/,
        /(\d{4})-(\d{2})-(\d{2})/,
      ];

      for (const format of formats) {
        const match = cleaned.match(format);
        if (match) {
          const parsed = new Date(cleaned);
          if (!isNaN(parsed.getTime())) {
            return parsed;
          }
        }
      }

      return null;
    } catch {
      return null;
    }
  }
}

export const scraper = new SwagitScraper();
