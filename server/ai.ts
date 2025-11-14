import OpenAI from "openai";
import type { Motion, Disagreement, CitizenComplaint, KeywordData } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface MeetingAnalysis {
  summary: string;
  motions: Motion[];
  disagreements: Disagreement[];
  citizenComplaints: CitizenComplaint[];
  keywords: KeywordData[];
}

export class AIService {
  async analyzeMeetingTranscript(transcript: string, meetingTitle: string): Promise<MeetingAnalysis> {
    try {
      const prompt = `Analyze this government meeting transcript and extract the following information:

Meeting: ${meetingTitle}

Transcript:
${transcript.slice(0, 15000)}

Please provide a JSON response with:
1. A concise summary (2-3 sentences) of the main topics discussed
2. An array of motions with their results and votes (if any)
3. An array of disagreements between board members (if any)
4. An array of citizen complaints or public comments (if any)
5. An array of the top 10-15 most important keywords with their frequency

Format your response as valid JSON matching this structure:
{
  "summary": "string",
  "motions": [{"text": "string", "result": "passed" | "failed", "votes": [{"member": "string", "vote": "yes" | "no" | "abstain"}]}],
  "disagreements": [{"topic": "string", "members": ["string"], "description": "string"}],
  "citizenComplaints": [{"speaker": "string", "topic": "string", "summary": "string"}],
  "keywords": [{"keyword": "string", "count": number}]
}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an expert at analyzing government meeting transcripts. Extract structured information and provide it in valid JSON format.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.3,
      });

      const content = completion.choices[0].message.content;
      if (!content) {
        throw new Error("No response from OpenAI");
      }

      const analysis = JSON.parse(content);
      
      return {
        summary: analysis.summary || "No summary available",
        motions: analysis.motions || [],
        disagreements: analysis.disagreements || [],
        citizenComplaints: analysis.citizenComplaints || [],
        keywords: analysis.keywords || [],
      };
    } catch (error) {
      console.error("Error analyzing transcript:", error);
      return {
        summary: "Error analyzing meeting transcript",
        motions: [],
        disagreements: [],
        citizenComplaints: [],
        keywords: [],
      };
    }
  }

  async chatWithMeetings(messages: Array<{ role: string; content: string }>, meetingContext: string): Promise<string> {
    try {
      const systemMessage = `You are a helpful assistant that answers questions about local government meetings. 
You have access to meeting transcripts and summaries. When answering questions, be specific and cite which meetings you're referencing when possible.

Meeting Context:
${meetingContext.slice(0, 10000)}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemMessage },
          ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      return completion.choices[0].message.content || "I couldn't generate a response.";
    } catch (error) {
      console.error("Error in chat:", error);
      return "I'm having trouble processing your question. Please try again.";
    }
  }

  extractKeywords(text: string): KeywordData[] {
    const commonWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'been',
      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
      'could', 'may', 'might', 'can', 'this', 'that', 'these', 'those',
      'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what', 'which', 'who',
      'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few',
      'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
      'own', 'same', 'so', 'than', 'too', 'very', 'just', 'about'
    ]);

    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && !commonWords.has(word));

    const wordCount = new Map<string, number>();
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    return Array.from(wordCount.entries())
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  }
}

export const aiService = new AIService();
