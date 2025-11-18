import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface TranscriptChunk {
  meetingId: string;
  chunkIndex: number;
  content: string;
  embedding: number[];
}

export class EmbeddingService {
  private readonly CHUNK_SIZE = 1500;
  private readonly CHUNK_OVERLAP = 200;
  private readonly EMBEDDING_MODEL = "text-embedding-3-small";

  chunkText(text: string, meetingId: string): Array<{ meetingId: string; chunkIndex: number; content: string }> {
    const chunks: Array<{ meetingId: string; chunkIndex: number; content: string }> = [];
    let start = 0;
    let chunkIndex = 0;

    while (start < text.length) {
      const end = Math.min(start + this.CHUNK_SIZE, text.length);
      let chunk = text.slice(start, end);

      if (end < text.length) {
        const lastPeriod = chunk.lastIndexOf('.');
        const lastNewline = chunk.lastIndexOf('\n');
        const breakPoint = Math.max(lastPeriod, lastNewline);
        
        if (breakPoint > this.CHUNK_SIZE * 0.5) {
          chunk = text.slice(start, start + breakPoint + 1);
          start = start + breakPoint + 1 - this.CHUNK_OVERLAP;
        } else {
          start = end - this.CHUNK_OVERLAP;
        }
      } else {
        start = text.length;
      }

      if (chunk.trim().length > 0) {
        chunks.push({
          meetingId,
          chunkIndex,
          content: chunk.trim(),
        });
        chunkIndex++;
      }
    }

    return chunks;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await openai.embeddings.create({
        model: this.EMBEDDING_MODEL,
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error("Error generating embedding:", error);
      throw error;
    }
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      const response = await openai.embeddings.create({
        model: this.EMBEDDING_MODEL,
        input: texts,
      });

      return response.data.map(item => item.embedding);
    } catch (error) {
      console.error("Error generating embeddings:", error);
      throw error;
    }
  }

  async processTranscript(meetingId: string, transcript: string): Promise<TranscriptChunk[]> {
    console.log(`  Processing transcript for embeddings (${transcript.length} chars)...`);
    
    const chunks = this.chunkText(transcript, meetingId);
    console.log(`  Created ${chunks.length} chunks`);

    const chunkTexts = chunks.map(c => c.content);
    const embeddings = await this.generateEmbeddings(chunkTexts);
    console.log(`  Generated ${embeddings.length} embeddings`);

    return chunks.map((chunk, idx) => ({
      meetingId: chunk.meetingId,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      embedding: embeddings[idx],
    }));
  }

  cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  async findRelevantChunks(
    queryEmbedding: number[],
    allChunks: Array<{ content: string; embedding: number[]; meetingId: string; meetingTitle?: string }>,
    topK: number = 5
  ): Promise<Array<{ content: string; similarity: number; meetingId: string; meetingTitle?: string }>> {
    const scoredChunks = allChunks.map(chunk => ({
      content: chunk.content,
      meetingId: chunk.meetingId,
      meetingTitle: chunk.meetingTitle,
      similarity: this.cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    return scoredChunks
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }
}

export const embeddingService = new EmbeddingService();
