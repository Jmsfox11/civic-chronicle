import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const states = pgTable("states", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  abbreviation: text("abbreviation").notNull(),
});

export const counties = pgTable("counties", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stateId: varchar("state_id"),
  name: text("name").notNull(),
});

export const meetingTypes = pgTable("meeting_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  countyId: varchar("county_id").notNull(),
  name: text("name").notNull(),
  sourceType: text("source_type").notNull().default("swagit"),
  swagitBaseUrl: text("swagit_base_url"),
  swagitViewId: text("swagit_view_id"),
  youtubePlaylistUrl: text("youtube_playlist_url"),
  titleFilter: text("title_filter"),
});

export const meetings = pgTable("meetings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingTypeId: varchar("meeting_type_id").notNull(),
  title: text("title").notNull(),
  date: timestamp("date").notNull(),
  sourceType: text("source_type").notNull().default("swagit"),
  videoId: text("video_id").notNull(),
  videoUrl: text("video_url"),
  swagitVideoId: text("swagit_video_id"),
  transcriptUrl: text("transcript_url"),
  transcript: text("transcript"),
  summary: text("summary"),
  motions: jsonb("motions"),
  boardMemberRequests: jsonb("board_member_requests"),
  disagreements: jsonb("disagreements"),
  citizenComplaints: jsonb("citizen_complaints"),
  keywords: jsonb("keywords"),
  sectionSummaries: jsonb("section_summaries"),
  processedAt: timestamp("processed_at"),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const transcriptChunks = pgTable("transcript_chunks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  content: text("content").notNull(),
  embedding: text("embedding").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertStateSchema = createInsertSchema(states).omit({ id: true });
export const insertCountySchema = createInsertSchema(counties).omit({ id: true });

export const sourceTypeEnum = z.enum(["swagit", "youtube"]);

const swagitBaseUrlValidation = z.string().trim().min(1, "Swagit Base URL is required").url("Must be a valid URL");
const swagitViewIdValidation = z.string().trim().min(1, "Swagit View ID is required");
const youtubePlaylistUrlValidation = z.string().trim().min(1, "YouTube Playlist URL is required").url("Must be a valid URL");

export const insertMeetingTypeSchema = createInsertSchema(meetingTypes).omit({ id: true }).extend({
  sourceType: sourceTypeEnum.default("swagit"),
  swagitBaseUrl: z.string().trim().optional().nullable().transform(v => v === "" ? null : v).pipe(z.string().url("Must be a valid URL").nullable().optional()),
  swagitViewId: z.string().trim().optional().nullable().transform(v => v === "" ? null : v),
  youtubePlaylistUrl: z.string().trim().optional().nullable().transform(v => v === "" ? null : v).pipe(z.string().url("Must be a valid URL").nullable().optional()),
  titleFilter: z.string().nullable().optional().transform(v => v === "" ? null : v),
}).refine(
  (data) => {
    if (data.sourceType === "swagit") {
      return data.swagitBaseUrl && data.swagitBaseUrl.length > 0 && 
             data.swagitViewId && data.swagitViewId.length > 0;
    }
    return true;
  },
  { message: "Swagit Base URL and View ID are required for Swagit sources" }
).refine(
  (data) => {
    if (data.sourceType === "youtube") {
      return data.youtubePlaylistUrl && data.youtubePlaylistUrl.length > 0;
    }
    return true;
  },
  { message: "YouTube Playlist URL is required for YouTube sources" }
);

export const updateMeetingTypeSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty").optional(),
  countyId: z.string().trim().min(1, "County ID cannot be empty").optional(),
  sourceType: sourceTypeEnum.optional(),
  swagitBaseUrl: z.string().trim().optional().nullable().transform(v => v === "" ? null : v).pipe(z.string().url("Must be a valid URL").nullable().optional()),
  swagitViewId: z.string().trim().optional().nullable().transform(v => v === "" ? null : v),
  youtubePlaylistUrl: z.string().trim().optional().nullable().transform(v => v === "" ? null : v).pipe(z.string().url("Must be a valid URL").nullable().optional()),
  titleFilter: z.string().nullable().optional().transform(v => v === "" ? null : v),
}).refine(
  (data) => {
    if (data.sourceType === "swagit") {
      return data.swagitBaseUrl && data.swagitViewId;
    }
    return true;
  },
  { message: "Swagit Base URL and View ID are required when switching to Swagit source" }
).refine(
  (data) => {
    if (data.sourceType === "youtube") {
      return data.youtubePlaylistUrl;
    }
    return true;
  },
  { message: "YouTube Playlist URL is required when switching to YouTube source" }
);
export const insertMeetingSchema = createInsertSchema(meetings).omit({ id: true });
export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({ id: true, createdAt: true });
export const insertTranscriptChunkSchema = createInsertSchema(transcriptChunks).omit({ id: true, createdAt: true });

export type InsertState = z.infer<typeof insertStateSchema>;
export type State = typeof states.$inferSelect;
export type InsertCounty = z.infer<typeof insertCountySchema>;
export type County = typeof counties.$inferSelect;
export type InsertMeetingType = z.infer<typeof insertMeetingTypeSchema>;
export type MeetingType = typeof meetingTypes.$inferSelect;
export type InsertMeeting = z.infer<typeof insertMeetingSchema>;
export type Meeting = typeof meetings.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertTranscriptChunk = z.infer<typeof insertTranscriptChunkSchema>;
export type TranscriptChunk = typeof transcriptChunks.$inferSelect;

export interface Motion {
  text: string;
  result: "passed" | "failed";
  proposedBy: string;
  voteTally: string;
}

export interface BoardMemberRequest {
  member: string;
  request: string;
  category?: string;
}

export interface Disagreement {
  topic: string;
  members: string[];
  description: string;
}

export interface CitizenComplaint {
  speaker: string;
  topic: string;
  summary: string;
  timestamp?: string;
}

export interface KeywordData {
  keyword: string;
  count: number;
}

export interface SectionSummary {
  section: string;
  summary: string;
}
