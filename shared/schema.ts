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
  swagitBaseUrl: text("swagit_base_url").notNull(),
  swagitViewId: text("swagit_view_id").notNull(),
  titleFilter: text("title_filter"),
});

export const meetings = pgTable("meetings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingTypeId: varchar("meeting_type_id").notNull(),
  title: text("title").notNull(),
  date: timestamp("date").notNull(),
  swagitVideoId: text("swagit_video_id").notNull(),
  transcriptUrl: text("transcript_url").notNull(),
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
const swagitBaseUrlValidation = z.string().trim().min(1, "Swagit Base URL is required").url("Must be a valid URL");
const swagitViewIdValidation = z.string().trim().min(1, "Swagit View ID is required");

export const insertMeetingTypeSchema = createInsertSchema(meetingTypes).omit({ id: true }).extend({
  swagitBaseUrl: swagitBaseUrlValidation,
  swagitViewId: swagitViewIdValidation,
  titleFilter: z.string().nullable().optional(),
});
export const updateMeetingTypeSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty").or(z.undefined()),
  countyId: z.string().trim().min(1, "County ID cannot be empty").or(z.undefined()),
  swagitBaseUrl: swagitBaseUrlValidation.or(z.undefined()),
  swagitViewId: swagitViewIdValidation.or(z.undefined()),
  titleFilter: z.string().nullable().optional(),
}).refine(
  (data) => {
    if (data.swagitBaseUrl !== undefined || data.swagitViewId !== undefined) {
      return data.swagitBaseUrl !== undefined && data.swagitViewId !== undefined;
    }
    return true;
  },
  { message: "Both swagitBaseUrl and swagitViewId must be provided together" }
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
