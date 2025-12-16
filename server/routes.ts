import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { scraper } from "./scraper";
import { youtubeService } from "./youtube";
import { aiService } from "./ai";
import { embeddingService } from "./embedding";
import { insertMeetingTypeSchema, updateMeetingTypeSchema } from "@shared/schema";
import { z } from "zod";
import cron from "node-cron";

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint for Cloud Run - responds immediately without DB calls
  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  // States routes
  app.get("/api/states", async (req, res) => {
    try {
      const states = await storage.getAllStates();
      res.json(states);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch states" });
    }
  });

  app.get("/api/states/:id", async (req, res) => {
    try {
      const state = await storage.getState(req.params.id);
      if (!state) {
        return res.status(404).json({ error: "State not found" });
      }
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch state" });
    }
  });

  app.post("/api/states", async (req, res) => {
    try {
      const { name, abbreviation } = req.body;
      if (!name || !abbreviation) {
        return res.status(400).json({ error: "Name and abbreviation required" });
      }
      const state = await storage.createState({ name, abbreviation });
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: "Failed to create state" });
    }
  });

  app.put("/api/states/:id", async (req, res) => {
    try {
      const { name, abbreviation } = req.body;
      const state = await storage.updateState(req.params.id, { name, abbreviation });
      if (!state) {
        return res.status(404).json({ error: "State not found" });
      }
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: "Failed to update state" });
    }
  });

  app.delete("/api/states/:id", async (req, res) => {
    try {
      await storage.deleteState(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete state" });
    }
  });

  // Counties routes
  app.get("/api/counties", async (req, res) => {
    try {
      const counties = await storage.getAllCounties();
      res.json(counties);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch counties" });
    }
  });

  app.get("/api/states/:stateId/counties", async (req, res) => {
    try {
      const counties = await storage.getCountiesByState(req.params.stateId);
      res.json(counties);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch counties" });
    }
  });

  app.post("/api/counties", async (req, res) => {
    try {
      const { name, stateId } = req.body;
      if (!name) {
        return res.status(400).json({ error: "Name required" });
      }
      const county = await storage.createCounty({ name, stateId });
      res.json(county);
    } catch (error) {
      res.status(500).json({ error: "Failed to create county" });
    }
  });

  app.put("/api/counties/:id", async (req, res) => {
    try {
      const { name, stateId } = req.body;
      const county = await storage.updateCounty(req.params.id, { name, stateId });
      if (!county) {
        return res.status(404).json({ error: "County not found" });
      }
      res.json(county);
    } catch (error) {
      res.status(500).json({ error: "Failed to update county" });
    }
  });

  app.delete("/api/counties/:id", async (req, res) => {
    try {
      await storage.deleteCounty(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete county" });
    }
  });

  app.get("/api/counties/:countyId/meeting-types", async (req, res) => {
    try {
      const meetingTypes = await storage.getMeetingTypesByCounty(req.params.countyId);
      res.json(meetingTypes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch meeting types" });
    }
  });

  app.get("/api/meeting-types", async (req, res) => {
    try {
      const allMeetingTypes = await storage.getAllMeetingTypes();
      res.json(allMeetingTypes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch meeting types" });
    }
  });

  app.post("/api/meeting-types", async (req, res) => {
    try {
      const validated = insertMeetingTypeSchema.parse(req.body);
      const meetingType = await storage.createMeetingType(validated);
      res.json(meetingType);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Failed to create meeting type" });
    }
  });

  app.put("/api/meeting-types/:id", async (req, res) => {
    try {
      const validated = updateMeetingTypeSchema.parse(req.body);
      const meetingType = await storage.updateMeetingType(req.params.id, validated);
      if (!meetingType) {
        return res.status(404).json({ error: "Meeting type not found" });
      }
      res.json(meetingType);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Failed to update meeting type" });
    }
  });

  app.delete("/api/meeting-types/:id", async (req, res) => {
    try {
      await storage.deleteMeetingType(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete meeting type" });
    }
  });

  app.get("/api/meeting-types/:typeId/meetings", async (req, res) => {
    try {
      const meetings = await storage.getMeetingsByType(req.params.typeId);
      res.json(meetings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch meetings" });
    }
  });

  app.get("/api/meetings/:id", async (req, res) => {
    try {
      const meeting = await storage.getMeeting(req.params.id);
      if (!meeting) {
        return res.status(404).json({ error: "Meeting not found" });
      }
      res.json(meeting);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch meeting" });
    }
  });

  app.get("/api/meetings", async (req, res) => {
    try {
      const meetings = await storage.getAllMeetings();
      res.json(meetings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch meetings" });
    }
  });

  app.post("/api/keywords/search", async (req, res) => {
    try {
      const { keyword, stateId, countyId, meetingTypeId } = req.body;
      if (!keyword) {
        return res.status(400).json({ error: "Keyword required" });
      }

      const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedKeyword = escapeRegex(keyword);

      let meetings = await storage.getAllMeetings();
      
      if (meetingTypeId) {
        meetings = meetings.filter(m => m.meetingTypeId === meetingTypeId);
      } else if (countyId) {
        const meetingTypes = await storage.getMeetingTypesByCounty(countyId);
        const meetingTypeIds = new Set(meetingTypes.map(mt => mt.id));
        meetings = meetings.filter(m => meetingTypeIds.has(m.meetingTypeId));
      } else if (stateId) {
        const counties = await storage.getCountiesByState(stateId);
        const countyIds = new Set(counties.map(c => c.id));
        const meetingTypes = await storage.getAllMeetingTypes();
        const meetingTypeIds = new Set(
          meetingTypes.filter(mt => countyIds.has(mt.countyId)).map(mt => mt.id)
        );
        meetings = meetings.filter(m => meetingTypeIds.has(m.meetingTypeId));
      }

      const results = meetings
        .filter(m => m.transcript && m.transcript.toLowerCase().includes(keyword.toLowerCase()))
        .map(m => {
          const transcript = m.transcript || '';
          const lowerTranscript = transcript.toLowerCase();
          const lowerKeyword = keyword.toLowerCase();
          const count = (lowerTranscript.match(new RegExp(escapeRegex(lowerKeyword), 'g')) || []).length;
          
          const snippets: string[] = [];
          const regex = new RegExp(`(.{0,100})(${escapedKeyword})(.{0,100})`, 'gi');
          let match;
          let snippetCount = 0;
          
          while ((match = regex.exec(transcript)) !== null && snippetCount < 3) {
            const snippet = (match[1] + match[2] + match[3]).trim();
            snippets.push(snippet);
            snippetCount++;
          }
          
          return {
            meetingId: m.id,
            meetingDate: m.date.toISOString().split('T')[0],
            meetingTitle: m.title,
            count,
            snippets,
          };
        })
        .filter(r => r.count > 0)
        .sort((a, b) => new Date(a.meetingDate).getTime() - new Date(b.meetingDate).getTime());

      res.json(results);
    } catch (error) {
      res.status(500).json({ error: "Failed to search keywords" });
    }
  });

  app.get("/api/keywords/top", async (req, res) => {
    try {
      const { stateId, countyId, meetingTypeId } = req.query;
      
      let meetings = await storage.getAllMeetings();
      
      if (meetingTypeId) {
        meetings = meetings.filter(m => m.meetingTypeId === meetingTypeId);
      } else if (countyId) {
        const meetingTypes = await storage.getMeetingTypesByCounty(countyId as string);
        const meetingTypeIds = new Set(meetingTypes.map(mt => mt.id));
        meetings = meetings.filter(m => meetingTypeIds.has(m.meetingTypeId));
      } else if (stateId) {
        const counties = await storage.getCountiesByState(stateId as string);
        const countyIds = new Set(counties.map(c => c.id));
        const meetingTypes = await storage.getAllMeetingTypes();
        const meetingTypeIds = new Set(
          meetingTypes.filter(mt => countyIds.has(mt.countyId)).map(mt => mt.id)
        );
        meetings = meetings.filter(m => meetingTypeIds.has(m.meetingTypeId));
      }
      
      const allKeywords = new Map<string, number>();

      meetings.forEach(meeting => {
        if (meeting.keywords && Array.isArray(meeting.keywords)) {
          meeting.keywords.forEach((kw: any) => {
            const current = allKeywords.get(kw.keyword) || 0;
            allKeywords.set(kw.keyword, current + kw.count);
          });
        }
      });

      const topKeywords = Array.from(allKeywords.entries())
        .map(([keyword, totalCount]) => ({ keyword, totalCount }))
        .sort((a, b) => b.totalCount - a.totalCount)
        .slice(0, 10);

      res.json(topKeywords);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch top keywords" });
    }
  });

  app.get("/api/chat/messages", async (req, res) => {
    try {
      const messages = await storage.getChatMessages();
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/chat/messages", async (req, res) => {
    try {
      const { content, stateId, countyId, meetingTypeId } = req.body;
      if (!content) {
        return res.status(400).json({ error: "Message content required" });
      }

      const userMessage = await storage.createChatMessage({
        role: "user",
        content,
      });

      console.log("Generating embedding for user query...");
      const queryEmbedding = await embeddingService.generateEmbedding(content);

      console.log("Finding relevant chunks using database semantic search...");
      let allChunks = await storage.findSimilarChunks(queryEmbedding, 20);
      
      if (meetingTypeId || countyId || stateId) {
        const allMeetingIds = Array.from(new Set(allChunks.map(c => c.meetingId)));
        const allMeetings = await Promise.all(
          allMeetingIds.map(id => storage.getMeeting(id))
        );
        
        let allowedMeetingIds = new Set<string>();
        
        if (meetingTypeId) {
          allowedMeetingIds = new Set(
            allMeetings.filter(m => m && m.meetingTypeId === meetingTypeId).map(m => m!.id)
          );
        } else if (countyId) {
          const meetingTypes = await storage.getMeetingTypesByCounty(countyId);
          const meetingTypeIds = new Set(meetingTypes.map(mt => mt.id));
          allowedMeetingIds = new Set(
            allMeetings.filter(m => m && meetingTypeIds.has(m.meetingTypeId)).map(m => m!.id)
          );
        } else if (stateId) {
          const counties = await storage.getCountiesByState(stateId);
          const countyIds = new Set(counties.map(c => c.id));
          const meetingTypes = await storage.getAllMeetingTypes();
          const meetingTypeIds = new Set(
            meetingTypes.filter(mt => countyIds.has(mt.countyId)).map(mt => mt.id)
          );
          allowedMeetingIds = new Set(
            allMeetings.filter(m => m && meetingTypeIds.has(m.meetingTypeId)).map(m => m!.id)
          );
        }
        
        allChunks = allChunks.filter(c => allowedMeetingIds.has(c.meetingId));
      }
      
      const relevantChunks = allChunks.slice(0, 5);
      
      const meetingIds = Array.from(new Set(relevantChunks.map(c => c.meetingId)));
      const meetings = await Promise.all(
        meetingIds.map(id => storage.getMeeting(id))
      );
      const meetingMap = new Map(meetings.filter(m => m).map(m => [m!.id, m!.title]));

      const meetingContext = relevantChunks
        .map((chunk, idx) => `[Meeting: ${meetingMap.get(chunk.meetingId)}]\n${chunk.content}\n(Relevance: ${(chunk.similarity * 100).toFixed(1)}%)\n`)
        .join('\n---\n\n');

      console.log(`Retrieved ${relevantChunks.length} relevant chunks from ${meetingIds.length} meetings`);

      const chatHistory = await storage.getChatMessages();
      const messages = chatHistory.map(m => ({ role: m.role, content: m.content }));

      const response = await aiService.chatWithMeetings(messages, meetingContext);

      const assistantMessage = await storage.createChatMessage({
        role: "assistant",
        content: response,
      });

      res.json({ userMessage, assistantMessage });
    } catch (error) {
      console.error("Chat error:", error);
      res.status(500).json({ error: "Failed to process chat message" });
    }
  });

  app.delete("/api/chat/messages", async (req, res) => {
    try {
      await storage.clearChatHistory();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to clear chat history" });
    }
  });

  app.post("/api/sync", async (req, res) => {
    try {
      const { count = 6, scope = "all", stateId, countyId, meetingTypeId } = req.body;
      const meetingCount = Math.min(Math.max(1, parseInt(count, 10) || 6), 12);
      
      console.log(`Starting manual sync: count=${meetingCount}, scope=${scope}`);
      await syncMeetings({ count: meetingCount, scope, stateId, countyId, meetingTypeId });
      res.json({ success: true, message: "Sync completed" });
    } catch (error) {
      console.error("Sync error:", error);
      res.status(500).json({ error: "Failed to sync meetings" });
    }
  });

  interface SyncOptions {
    count: number;
    scope: "all" | "state" | "county" | "meetingType";
    stateId?: string;
    countyId?: string;
    meetingTypeId?: string;
  }

  async function syncMeetings(options: SyncOptions) {
    const { count, scope, stateId, countyId, meetingTypeId } = options;
    
    try {
      console.log("Syncing meetings...");
      
      let meetingTypesToSync: Array<{ id: string; name: string; sourceType: string; swagitBaseUrl: string | null; swagitViewId: string | null; youtubePlaylistUrl: string | null; titleFilter: string | null; countyId: string }> = [];
      
      if (scope === "meetingType" && meetingTypeId) {
        const meetingType = await storage.getMeetingType(meetingTypeId);
        if (!meetingType) {
          console.log(`Meeting type ${meetingTypeId} not found`);
          return;
        }
        meetingTypesToSync = [meetingType];
      } else if (scope === "county" && countyId) {
        const types = await storage.getMeetingTypesByCounty(countyId);
        meetingTypesToSync.push(...types);
      } else if (scope === "state" && stateId) {
        const countiesInState = await storage.getCountiesByState(stateId);
        for (const county of countiesInState) {
          const types = await storage.getMeetingTypesByCounty(county.id);
          meetingTypesToSync.push(...types);
        }
      } else {
        const counties = await storage.getAllCounties();
        if (counties.length === 0) {
          console.log("No counties configured, skipping sync");
          return;
        }
        for (const county of counties) {
          const types = await storage.getMeetingTypesByCounty(county.id);
          meetingTypesToSync.push(...types);
        }
      }

      console.log(`Found ${meetingTypesToSync.length} meeting types to sync`);

      for (const meetingType of meetingTypesToSync) {
        const county = await storage.getCounty(meetingType.countyId);
        if (!county) {
          console.log(`County not found for meeting type ${meetingType.id}`);
          continue;
        }

        const sourceType = meetingType.sourceType || "swagit";
        console.log(`Fetching ${count} meetings for ${county.name} - ${meetingType.name} (source: ${sourceType})`);

        if (sourceType === "youtube") {
          await syncYouTubeMeetings(meetingType, county.name, count);
        } else {
          await syncSwagitMeetings(meetingType, county.name, count);
        }
      }

      console.log("Sync completed successfully");
    } catch (error) {
      console.error("Error during sync:", error);
      throw error;
    }
  }

  async function syncSwagitMeetings(meetingType: { id: string; name: string; swagitBaseUrl: string | null; swagitViewId: string | null; titleFilter: string | null }, countyName: string, count: number = 6) {
    if (!meetingType.swagitBaseUrl || !meetingType.swagitViewId) {
      console.log(`Swagit configuration missing for meeting type ${meetingType.id}`);
      return;
    }

    const scrapedMeetings = await scraper.fetchMeetingList(
      meetingType.swagitBaseUrl,
      meetingType.swagitViewId,
      count,
      meetingType.titleFilter || undefined
    );

    const existingMeetings = await storage.getMeetingsByType(meetingType.id);
    const existingVideoIds = new Set(existingMeetings.map(m => m.videoId));

    for (const scraped of scrapedMeetings) {
      if (existingVideoIds.has(scraped.swagitVideoId)) {
        console.log(`Meeting ${scraped.swagitVideoId} already exists, skipping`);
        continue;
      }

      console.log(`Processing new Swagit meeting: ${scraped.title}`);
      
      const transcript = await scraper.fetchTranscript(scraped.transcriptUrl);
      const analysis = await aiService.analyzeMeetingTranscript(transcript, scraped.title);

      const meeting = await storage.createMeeting({
        meetingTypeId: meetingType.id,
        title: scraped.title,
        date: scraped.date,
        sourceType: "swagit",
        videoId: scraped.swagitVideoId,
        videoUrl: `${meetingType.swagitBaseUrl}/videos/${scraped.swagitVideoId}`,
        swagitVideoId: scraped.swagitVideoId,
        transcriptUrl: scraped.transcriptUrl,
        transcript,
        summary: analysis.summary,
        motions: analysis.motions as any,
        boardMemberRequests: analysis.boardMemberRequests as any,
        disagreements: analysis.disagreements as any,
        citizenComplaints: analysis.citizenComplaints as any,
        keywords: analysis.keywords as any,
        sectionSummaries: analysis.sectionSummaries as any,
        processedAt: new Date(),
      });

      await generateAndStoreEmbeddings(meeting.id, scraped.title, transcript);
    }
  }

  async function syncYouTubeMeetings(meetingType: { id: string; name: string; youtubePlaylistUrl: string | null; titleFilter: string | null }, countyName: string, count: number = 6) {
    if (!meetingType.youtubePlaylistUrl) {
      console.log(`YouTube playlist URL missing for meeting type ${meetingType.id}`);
      return;
    }

    // Fetch extra videos to account for filtering - fetch up to 50 to find enough matches
    const fetchCount = meetingType.titleFilter ? Math.max(count * 5, 50) : count;
    const allVideos = await youtubeService.fetchPlaylistVideos(meetingType.youtubePlaylistUrl, fetchCount);
    
    const existingMeetings = await storage.getMeetingsByType(meetingType.id);
    const existingVideoIds = new Set(existingMeetings.map(m => m.videoId));

    // Filter videos by title if filter is set
    let filteredVideos = allVideos;
    if (meetingType.titleFilter) {
      filteredVideos = allVideos.filter(video => {
        const matches = video.title.toLowerCase().includes(meetingType.titleFilter!.toLowerCase());
        if (!matches) {
          console.log(`YouTube video "${video.title}" doesn't match filter "${meetingType.titleFilter}", skipping`);
        }
        return matches;
      });
      console.log(`Title filter matched ${filteredVideos.length} of ${allVideos.length} videos`);
    }

    // Keep trying videos until we've synced the requested count (or run out of videos)
    let syncedCount = 0;

    for (const video of filteredVideos) {
      // Stop once we've synced enough meetings
      if (syncedCount >= count) {
        break;
      }

      if (existingVideoIds.has(video.videoId)) {
        console.log(`YouTube video ${video.videoId} already exists, skipping`);
        continue;
      }

      console.log(`Processing new YouTube video: ${video.title}`);
      
      const transcript = await youtubeService.fetchTranscript(video.videoId);
      
      if (!transcript || transcript.startsWith("Transcript not available") || transcript.startsWith("Error")) {
        console.log(`No transcript available for video ${video.videoId}, skipping`);
        continue;
      }

      const analysis = await aiService.analyzeMeetingTranscript(transcript, video.title);

      const meeting = await storage.createMeeting({
        meetingTypeId: meetingType.id,
        title: video.title,
        date: video.publishedAt,
        sourceType: "youtube",
        videoId: video.videoId,
        videoUrl: youtubeService.getVideoUrl(video.videoId),
        transcriptUrl: null,
        transcript,
        summary: analysis.summary,
        motions: analysis.motions as any,
        boardMemberRequests: analysis.boardMemberRequests as any,
        disagreements: analysis.disagreements as any,
        citizenComplaints: analysis.citizenComplaints as any,
        keywords: analysis.keywords as any,
        sectionSummaries: analysis.sectionSummaries as any,
        processedAt: new Date(),
      });

      await generateAndStoreEmbeddings(meeting.id, video.title, transcript);
      syncedCount++;
      console.log(`Successfully synced meeting ${syncedCount}/${count}: ${video.title}`);
    }

    console.log(`YouTube sync complete: ${syncedCount} meetings synced out of ${count} requested`);
  }

  async function generateAndStoreEmbeddings(meetingId: string, title: string, transcript: string) {
    console.log(`Generating embeddings for meeting: ${title}`);
    const chunks = await embeddingService.processTranscript(meetingId, transcript);
    
    const chunkInserts = chunks.map(chunk => ({
      meetingId: chunk.meetingId,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      embedding: JSON.stringify(chunk.embedding),
    }));

    await storage.createTranscriptChunks(chunkInserts);
    console.log(`Stored ${chunks.length} embeddings for meeting: ${title}`);
  }

  cron.schedule('0 0 * * 0', async () => {
    console.log("Running weekly sync at", new Date().toISOString());
    try {
      await syncMeetings({ count: 6, scope: "all" });
    } catch (error) {
      console.error("Weekly sync failed:", error);
    }
  });

  app.post("/api/init", async (req, res) => {
    try {
      console.log("Init called with body:", req.body);
      const { countyName, stateId, meetingTypes } = req.body;

      if (!countyName || !meetingTypes || !Array.isArray(meetingTypes)) {
        return res.status(400).json({ error: "Invalid initialization data" });
      }

      console.log("Creating county:", countyName);
      const county = await storage.createCounty({
        name: countyName,
        stateId,
      });

      for (const mt of meetingTypes) {
        console.log("Creating meeting type:", mt.name);
        await storage.createMeetingType({
          countyId: county.id,
          name: mt.name,
          sourceType: mt.sourceType || "swagit",
          swagitBaseUrl: mt.swagitBaseUrl,
          swagitViewId: mt.swagitViewId,
          youtubePlaylistUrl: mt.youtubePlaylistUrl,
          titleFilter: mt.titleFilter,
        });
      }

      console.log("Starting sync...");
      await syncMeetings({ count: 6, scope: "all" });
      console.log("Sync complete");

      res.json({ success: true, county });
    } catch (error) {
      console.error("Init error:", error);
      res.status(500).json({ error: "Failed to initialize" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
