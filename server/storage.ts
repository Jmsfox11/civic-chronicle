import {
  type County,
  type InsertCounty,
  type MeetingType,
  type InsertMeetingType,
  type Meeting,
  type InsertMeeting,
  type ChatMessage,
  type InsertChatMessage,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getAllCounties(): Promise<County[]>;
  getCounty(id: string): Promise<County | undefined>;
  createCounty(county: InsertCounty): Promise<County>;

  getAllMeetingTypes(): Promise<MeetingType[]>;
  getMeetingTypesByCounty(countyId: string): Promise<MeetingType[]>;
  getMeetingType(id: string): Promise<MeetingType | undefined>;
  createMeetingType(meetingType: InsertMeetingType): Promise<MeetingType>;

  getMeetingsByType(meetingTypeId: string): Promise<Meeting[]>;
  getMeeting(id: string): Promise<Meeting | undefined>;
  getAllMeetings(): Promise<Meeting[]>;
  createMeeting(meeting: InsertMeeting): Promise<Meeting>;
  updateMeeting(id: string, meeting: Partial<Meeting>): Promise<Meeting | undefined>;

  getChatMessages(): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  clearChatHistory(): Promise<void>;

  findSimilarChunks(queryEmbedding: number[], limit?: number): Promise<Array<{
    id: string;
    meetingId: string;
    content: string;
    similarity: number;
  }>>;
}

export class MemStorage implements IStorage {
  private counties: Map<string, County>;
  private meetingTypes: Map<string, MeetingType>;
  private meetings: Map<string, Meeting>;
  private chatMessages: Map<string, ChatMessage>;

  constructor() {
    this.counties = new Map();
    this.meetingTypes = new Map();
    this.meetings = new Map();
    this.chatMessages = new Map();
  }

  async getAllCounties(): Promise<County[]> {
    return Array.from(this.counties.values());
  }

  async getCounty(id: string): Promise<County | undefined> {
    return this.counties.get(id);
  }

  async createCounty(insertCounty: InsertCounty): Promise<County> {
    const id = randomUUID();
    const county: County = { ...insertCounty, id };
    this.counties.set(id, county);
    return county;
  }

  async getAllMeetingTypes(): Promise<MeetingType[]> {
    return Array.from(this.meetingTypes.values());
  }

  async getMeetingTypesByCounty(countyId: string): Promise<MeetingType[]> {
    return Array.from(this.meetingTypes.values()).filter(
      (mt) => mt.countyId === countyId
    );
  }

  async getMeetingType(id: string): Promise<MeetingType | undefined> {
    return this.meetingTypes.get(id);
  }

  async createMeetingType(insertMeetingType: InsertMeetingType): Promise<MeetingType> {
    const id = randomUUID();
    const meetingType: MeetingType = { 
      ...insertMeetingType, 
      id,
      titleFilter: insertMeetingType.titleFilter ?? null
    };
    this.meetingTypes.set(id, meetingType);
    return meetingType;
  }

  async getMeetingsByType(meetingTypeId: string): Promise<Meeting[]> {
    return Array.from(this.meetings.values())
      .filter((m) => m.meetingTypeId === meetingTypeId)
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  async getMeeting(id: string): Promise<Meeting | undefined> {
    return this.meetings.get(id);
  }

  async getAllMeetings(): Promise<Meeting[]> {
    return Array.from(this.meetings.values()).sort(
      (a, b) => b.date.getTime() - a.date.getTime()
    );
  }

  async createMeeting(insertMeeting: InsertMeeting): Promise<Meeting> {
    const id = randomUUID();
    const meeting: Meeting = {
      id,
      meetingTypeId: insertMeeting.meetingTypeId,
      title: insertMeeting.title,
      date: insertMeeting.date,
      swagitVideoId: insertMeeting.swagitVideoId,
      transcriptUrl: insertMeeting.transcriptUrl,
      transcript: insertMeeting.transcript ?? null,
      summary: insertMeeting.summary ?? null,
      motions: insertMeeting.motions ?? null,
      boardMemberRequests: insertMeeting.boardMemberRequests ?? null,
      disagreements: insertMeeting.disagreements ?? null,
      citizenComplaints: insertMeeting.citizenComplaints ?? null,
      keywords: insertMeeting.keywords ?? null,
      sectionSummaries: insertMeeting.sectionSummaries ?? null,
      processedAt: insertMeeting.processedAt ?? null,
    };
    this.meetings.set(id, meeting);
    return meeting;
  }

  async updateMeeting(id: string, updates: Partial<Meeting>): Promise<Meeting | undefined> {
    const meeting = this.meetings.get(id);
    if (!meeting) return undefined;

    const updated = { ...meeting, ...updates };
    this.meetings.set(id, updated);
    return updated;
  }

  async getChatMessages(): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values()).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    );
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      ...insertMessage,
      id,
      createdAt: new Date(),
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async clearChatHistory(): Promise<void> {
    this.chatMessages.clear();
  }

  async findSimilarChunks(queryEmbedding: number[], limit: number = 5): Promise<Array<{
    id: string;
    meetingId: string;
    content: string;
    similarity: number;
  }>> {
    throw new Error("findSimilarChunks not implemented in MemStorage");
  }
}

import { dbStorage } from "./db-storage";
export const storage = dbStorage;
