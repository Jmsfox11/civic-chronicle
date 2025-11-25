import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc } from "drizzle-orm";
import {
  states,
  counties,
  meetingTypes,
  meetings,
  chatMessages,
  transcriptChunks,
  type State,
  type InsertState,
  type County,
  type InsertCounty,
  type MeetingType,
  type InsertMeetingType,
  type Meeting,
  type InsertMeeting,
  type ChatMessage,
  type InsertChatMessage,
  type TranscriptChunk,
  type InsertTranscriptChunk,
} from "@shared/schema";
import type { IStorage } from "./storage";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

export class DbStorage implements IStorage {
  async getAllStates(): Promise<State[]> {
    return await db.select().from(states);
  }

  async getState(id: string): Promise<State | undefined> {
    const result = await db.select().from(states).where(eq(states.id, id));
    return result[0];
  }

  async createState(insertState: InsertState): Promise<State> {
    const result = await db.insert(states).values(insertState).returning();
    return result[0];
  }

  async updateState(id: string, updates: Partial<State>): Promise<State | undefined> {
    const result = await db
      .update(states)
      .set(updates)
      .where(eq(states.id, id))
      .returning();
    return result[0];
  }

  async deleteState(id: string): Promise<void> {
    await db.delete(states).where(eq(states.id, id));
  }

  async getAllCounties(): Promise<County[]> {
    return await db.select().from(counties);
  }

  async getCountiesByState(stateId: string): Promise<County[]> {
    return await db
      .select()
      .from(counties)
      .where(eq(counties.stateId, stateId));
  }

  async getCounty(id: string): Promise<County | undefined> {
    const result = await db.select().from(counties).where(eq(counties.id, id));
    return result[0];
  }

  async createCounty(insertCounty: InsertCounty): Promise<County> {
    const result = await db.insert(counties).values(insertCounty).returning();
    return result[0];
  }

  async updateCounty(id: string, updates: Partial<County>): Promise<County | undefined> {
    const result = await db
      .update(counties)
      .set(updates)
      .where(eq(counties.id, id))
      .returning();
    return result[0];
  }

  async deleteCounty(id: string): Promise<void> {
    await db.delete(counties).where(eq(counties.id, id));
  }

  async getAllMeetingTypes(): Promise<MeetingType[]> {
    return await db.select().from(meetingTypes);
  }

  async getMeetingTypesByCounty(countyId: string): Promise<MeetingType[]> {
    return await db
      .select()
      .from(meetingTypes)
      .where(eq(meetingTypes.countyId, countyId));
  }

  async getMeetingType(id: string): Promise<MeetingType | undefined> {
    const result = await db
      .select()
      .from(meetingTypes)
      .where(eq(meetingTypes.id, id));
    return result[0];
  }

  async createMeetingType(insertMeetingType: InsertMeetingType): Promise<MeetingType> {
    const result = await db
      .insert(meetingTypes)
      .values(insertMeetingType)
      .returning();
    return result[0];
  }

  async updateMeetingType(id: string, updates: Partial<MeetingType>): Promise<MeetingType | undefined> {
    const result = await db
      .update(meetingTypes)
      .set(updates)
      .where(eq(meetingTypes.id, id))
      .returning();
    return result[0];
  }

  async deleteMeetingType(id: string): Promise<void> {
    await db.delete(meetingTypes).where(eq(meetingTypes.id, id));
  }

  async getMeetingsByType(meetingTypeId: string): Promise<Meeting[]> {
    return await db
      .select()
      .from(meetings)
      .where(eq(meetings.meetingTypeId, meetingTypeId))
      .orderBy(desc(meetings.date));
  }

  async getMeeting(id: string): Promise<Meeting | undefined> {
    const result = await db.select().from(meetings).where(eq(meetings.id, id));
    return result[0];
  }

  async getAllMeetings(): Promise<Meeting[]> {
    return await db.select().from(meetings).orderBy(desc(meetings.date));
  }

  async createMeeting(insertMeeting: InsertMeeting): Promise<Meeting> {
    const result = await db.insert(meetings).values(insertMeeting).returning();
    return result[0];
  }

  async updateMeeting(id: string, updates: Partial<Meeting>): Promise<Meeting | undefined> {
    const result = await db
      .update(meetings)
      .set(updates)
      .where(eq(meetings.id, id))
      .returning();
    return result[0];
  }

  async getChatMessages(): Promise<ChatMessage[]> {
    return await db.select().from(chatMessages).orderBy(chatMessages.createdAt);
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const result = await db
      .insert(chatMessages)
      .values(insertMessage)
      .returning();
    return result[0];
  }

  async clearChatHistory(): Promise<void> {
    await db.delete(chatMessages);
  }

  async createTranscriptChunk(insertChunk: InsertTranscriptChunk): Promise<TranscriptChunk> {
    const result = await db
      .insert(transcriptChunks)
      .values(insertChunk)
      .returning();
    return result[0];
  }

  async createTranscriptChunks(insertChunks: InsertTranscriptChunk[]): Promise<TranscriptChunk[]> {
    if (insertChunks.length === 0) return [];
    const result = await db
      .insert(transcriptChunks)
      .values(insertChunks)
      .returning();
    return result;
  }

  async getTranscriptChunksByMeeting(meetingId: string): Promise<TranscriptChunk[]> {
    return await db
      .select()
      .from(transcriptChunks)
      .where(eq(transcriptChunks.meetingId, meetingId));
  }

  async getAllTranscriptChunks(): Promise<TranscriptChunk[]> {
    return await db.select().from(transcriptChunks);
  }

  async deleteTranscriptChunksByMeeting(meetingId: string): Promise<void> {
    await db.delete(transcriptChunks).where(eq(transcriptChunks.meetingId, meetingId));
  }

  async findSimilarChunks(queryEmbedding: number[], limit: number = 5): Promise<Array<{
    id: string;
    meetingId: string;
    content: string;
    similarity: number;
  }>> {
    const embeddingStr = JSON.stringify(queryEmbedding);
    
    const result = await sql`
      WITH chunk_similarities AS (
        SELECT 
          id,
          meeting_id,
          content,
          embedding,
          (
            SELECT SUM((a.value)::float * (b.value)::float) / (
              SQRT(SUM((a.value)::float * (a.value)::float)) * 
              SQRT(SUM((b.value)::float * (b.value)::float))
            )
            FROM jsonb_array_elements_text(embedding::jsonb) WITH ORDINALITY AS a(value, idx)
            JOIN jsonb_array_elements_text(${embeddingStr}::jsonb) WITH ORDINALITY AS b(value, idx)
              ON a.idx = b.idx
          ) AS similarity
        FROM transcript_chunks
      )
      SELECT id, meeting_id, content, similarity
      FROM chunk_similarities
      WHERE similarity IS NOT NULL
      ORDER BY similarity DESC
      LIMIT ${limit}
    `;
    
    return result.map((row: any) => ({
      id: row.id,
      meetingId: row.meeting_id,
      content: row.content,
      similarity: parseFloat(row.similarity),
    }));
  }
}

export const dbStorage = new DbStorage();
