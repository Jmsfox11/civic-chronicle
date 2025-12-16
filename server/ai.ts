import OpenAI from "openai";
import type { Motion, BoardMemberRequest, Disagreement, CitizenComplaint, KeywordData } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface MeetingAnalysis {
  summary: string;
  motions: Motion[];
  boardMemberRequests: BoardMemberRequest[];
  disagreements: Disagreement[];
  citizenComplaints: CitizenComplaint[];
  keywords: KeywordData[];
  sectionSummaries: Array<{ section: string; summary: string }>;
}

interface SectionSummary {
  section: string;
  summary: string;
  motions: Array<{ motion: string; result: string; proposed_by: string; vote_tally: string }>;
  boardMemberRequests: Array<{ member: string; request: string; category?: string }>;
  disagreements: Array<{ members_involved: string[]; topic: string; summary: string }>;
  complaints: Array<{ citizen_name: string; target: string; complaint_summary: string }>;
}

interface AggregatedSummary {
  meeting_overview: string;
  key_topics: string[];
  motions: string[];
  notable_disagreements: string[];
  citizen_concerns: string[];
  overall_sentiment: string;
  key_takeaways: string[];
}

const SYSTEM_PROMPT = 
  "You are a civic meeting summarization assistant. Be concise, factual, and neutral. " +
  "The input contains section headers in square brackets like '[2.B. Budget - Smith]', '[B. Adoption of Agenda]', or '[III. Public Comments]'. " +
  "Use them as context anchors.";

export class AIService {
  private extractSections(transcript: string): Array<{ header: string; body: string }> {
    // Match section headers in any of these formats:
    // School Board: [2.B. Accept or Modify the Agenda - School Board]
    // Board of Supervisors: [B. Adoption of Agenda – Additions or Deletions]
    // Planning Commission: [III. Adoption of the Agenda]
    const headerPattern = /(\[(?:[0-9]+\.[A-Z]|[A-Z]|[IVX]+)\.?\s+.*?\])/g;
    const parts = transcript.split(headerPattern);
    const structured: Array<{ header: string; body: string }> = [];

    for (let i = 1; i < parts.length; i += 2) {
      const header = parts[i].trim();
      const body = parts[i + 1]?.trim() || "";
      if (body) {
        structured.push({ header, body });
      }
    }

    // If no structured sections found, split large transcripts into chunks
    // to ensure the entire meeting is analyzed
    if (structured.length === 0) {
      const CHUNK_SIZE = 7000; // Slightly less than the 8000 limit to leave room
      const trimmedTranscript = transcript.trim();
      
      if (trimmedTranscript.length <= CHUNK_SIZE) {
        structured.push({ header: "General Discussion", body: trimmedTranscript });
      } else {
        // Split into multiple chunks for full coverage
        let partNumber = 1;
        let start = 0;
        
        while (start < trimmedTranscript.length) {
          let end = Math.min(start + CHUNK_SIZE, trimmedTranscript.length);
          
          // Try to break at a sentence boundary if not at the end
          if (end < trimmedTranscript.length) {
            const chunk = trimmedTranscript.slice(start, end);
            const lastPeriod = chunk.lastIndexOf('. ');
            const lastQuestion = chunk.lastIndexOf('? ');
            const lastExclamation = chunk.lastIndexOf('! ');
            const breakPoint = Math.max(lastPeriod, lastQuestion, lastExclamation);
            
            if (breakPoint > CHUNK_SIZE * 0.5) {
              end = start + breakPoint + 2; // Include the punctuation and space
            }
          }
          
          const chunkText = trimmedTranscript.slice(start, end).trim();
          if (chunkText.length > 0) {
            structured.push({ 
              header: `Meeting Part ${partNumber}`, 
              body: chunkText 
            });
            partNumber++;
          }
          
          start = end;
        }
        
        console.log(`  Split unstructured transcript into ${structured.length} parts for analysis`);
      }
    }

    return structured;
  }

  private parseVoteTally(voteTally: string): { yesVotes: number; noVotes: number } | null {
    const normalized = voteTally.trim().replace(/[()]/g, '');
    const patterns = [
      /(\d+)\s*[-–—\/]\s*(\d+)/,
      /(\d+)\s+to\s+(\d+)/i,
    ];
    
    for (const pattern of patterns) {
      const match = normalized.match(pattern);
      if (match) {
        return {
          yesVotes: parseInt(match[1], 10),
          noVotes: parseInt(match[2], 10),
        };
      }
    }
    
    return null;
  }

  private normalizeMotionResult(result: string, voteTally?: string): "passed" | "failed" {
    if (voteTally) {
      const votes = this.parseVoteTally(voteTally);
      if (votes) {
        return votes.yesVotes > votes.noVotes ? 'passed' : 'failed';
      }
    }
    
    const normalized = result.toLowerCase().trim();
    
    const passingTerms = [
      'pass', 'passed', 'approve', 'approved', 'adopt', 'adopted',
      'carry', 'carried', 'unanimous', 'yes', 'aye', 'ayes',
      'consent', 'accepted', 'affirm', 'affirmed', 'ratify', 'ratified'
    ];
    
    const failingTerms = [
      'fail', 'failed', 'deny', 'denied', 'reject', 'rejected',
      'table', 'tabled', 'postpone', 'postponed', 'withdraw', 'withdrawn',
      'no', 'nay', 'nays', 'defeat', 'defeated'
    ];
    
    for (const term of passingTerms) {
      if (normalized.includes(term)) {
        return 'passed';
      }
    }
    
    for (const term of failingTerms) {
      if (normalized.includes(term)) {
        return 'failed';
      }
    }
    
    console.warn(`Could not classify motion result: "${result}" - defaulting to "passed"`);
    return 'passed';
  }

  private async summarizeSection(header: string, body: string): Promise<SectionSummary> {
    try {
      const prompt = `Summarize the following section from a local government meeting transcript.
Return JSON with this structure exactly:

{
  "section": "${header}",
  "summary": "short summary of this section",
  "motions": [{"motion": "description of the motion", "result": "passed OR failed", "proposed_by": "member name if mentioned", "vote_tally": "numerical vote count like 4-1, 5-0, 3-2, or unanimous"}],
  "board_member_requests": [{"member": "board member name", "request": "what they requested or brought up", "category": "optional category like 'future agenda item', 'staff direction', 'information request', etc"}],
  "disagreements": [{"members_involved": ["member1", "member2"], "topic": "topic of disagreement", "summary": "brief description"}],
  "complaints": [{"citizen_name": "speaker name", "target": "who/what the complaint is about", "complaint_summary": "brief summary"}]
}

IMPORTANT INSTRUCTIONS FOR MOTIONS:
- ONLY include items that were ACTUALLY VOTED ON by the board/council
- Do NOT include items that were merely discussed, suggested, requested, or proposed for future consideration
- A motion MUST have had a formal vote (voice vote, roll call, unanimous consent, etc.) to be included
- If an item was mentioned in "board member requests" or "future agenda items" but NOT voted on, DO NOT include it as a motion
- If you're unsure whether something was voted on, do NOT include it

INSTRUCTIONS FOR BOARD MEMBER REQUESTS:
- Include items that board members requested, suggested, or brought up that were NOT formally voted on
- Common categories: future agenda items, staff direction/requests, information requests, policy suggestions
- These are typically found in sections like "Board Member Requests", "Board Comments", or at the end of meetings
- Do NOT duplicate items that were already voted on as motions

For each motion's "result" field, use ONLY the exact words "passed" or "failed": 
  - Use "passed" if the motion was approved, adopted, carried, or received majority support
  - Use "failed" if the motion was rejected, denied, tabled, or did not receive majority support
  - If you cannot determine the result, use "passed"
  
For "vote_tally", provide the vote count:
  - If approved unanimously, use "Approved unanimously"
  - If rejected unanimously, use "Rejected unanimously"
  - If numerical vote count is available, use format like "4-1", "5-0", "3-2"
  - If voice vote or other method, use descriptive text like "Voice vote"
  - If no vote tally is mentioned, use "Not recorded"

Section text:
${body.slice(0, 8000)}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      const content = completion.choices[0].message.content;
      if (!content) {
        throw new Error("No response from OpenAI");
      }

      const result = JSON.parse(content);
      
      return {
        section: result.section || header,
        summary: result.summary || "",
        motions: Array.isArray(result.motions) ? result.motions : [],
        boardMemberRequests: Array.isArray(result.board_member_requests) ? result.board_member_requests : [],
        disagreements: Array.isArray(result.disagreements) ? result.disagreements : [],
        complaints: Array.isArray(result.complaints) ? result.complaints : [],
      };
    } catch (error) {
      console.error(`Error summarizing section ${header}:`, error);
      return {
        section: header,
        summary: "",
        motions: [],
        boardMemberRequests: [],
        disagreements: [],
        complaints: [],
      };
    }
  }

  private async aggregateSectionSummaries(sections: SectionSummary[]): Promise<AggregatedSummary> {
    try {
      const prompt = `You are a civic meeting summarization assistant.

You are given a list of section-level JSON summaries (each has keys: section, summary, motions, disagreements, complaints).
Combine them into one unified JSON summary with the following structure:

{
  "meeting_overview": "2-3 sentence overall summary of main themes",
  "key_topics": ["list of key themes discussed"],
  "motions": ["concise combined list of motions and results"],
  "notable_disagreements": ["short summaries of significant disagreements"],
  "citizen_concerns": ["summary of public comments or directed complaints"],
  "overall_sentiment": "short phrase (e.g. 'contentious', 'cooperative', 'neutral')",
  "key_takeaways": ["3-5 bullet points of highlights or policy decisions"]
}

Here are the section summaries:
${JSON.stringify(sections, null, 2)}`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
      });

      const content = completion.choices[0].message.content;
      if (!content) {
        throw new Error("No response from OpenAI");
      }

      const result = JSON.parse(content);

      return {
        meeting_overview: result.meeting_overview || "",
        key_topics: Array.isArray(result.key_topics) ? result.key_topics : [],
        motions: Array.isArray(result.motions) ? result.motions : [],
        notable_disagreements: Array.isArray(result.notable_disagreements) ? result.notable_disagreements : [],
        citizen_concerns: Array.isArray(result.citizen_concerns) ? result.citizen_concerns : [],
        overall_sentiment: result.overall_sentiment || "neutral",
        key_takeaways: Array.isArray(result.key_takeaways) ? result.key_takeaways : [],
      };
    } catch (error) {
      console.error("Error aggregating summaries:", error);
      return {
        meeting_overview: "",
        key_topics: [],
        motions: [],
        notable_disagreements: [],
        citizen_concerns: [],
        overall_sentiment: "neutral",
        key_takeaways: [],
      };
    }
  }

  private buildComprehensiveSummary(aggregated: AggregatedSummary): string {
    const parts: string[] = [];
    
    if (aggregated.meeting_overview) {
      parts.push(aggregated.meeting_overview);
    }
    
    if (aggregated.key_topics && aggregated.key_topics.length > 0) {
      parts.push(`\n\nKey Topics:\n${aggregated.key_topics.map(t => `  • ${t}`).join('\n')}`);
    }
    
    if (aggregated.key_takeaways && aggregated.key_takeaways.length > 0) {
      parts.push(`\n\nKey Takeaways:\n${aggregated.key_takeaways.map(t => `  • ${t}`).join('\n')}`);
    }
    
    return parts.join('') || "No summary available";
  }

  async analyzeMeetingTranscript(transcript: string, meetingTitle: string): Promise<MeetingAnalysis> {
    try {
      console.log(`Analyzing transcript for: ${meetingTitle}`);
      
      const sections = this.extractSections(transcript);
      console.log(`  Found ${sections.length} sections`);
      
      const sectionSummaries: SectionSummary[] = [];
      for (const { header, body } of sections) {
        console.log(`  Summarizing section: ${header}`);
        const summary = await this.summarizeSection(header, body);
        sectionSummaries.push(summary);
      }

      console.log(`  Aggregating ${sectionSummaries.length} section summaries...`);
      const aggregated = await this.aggregateSectionSummaries(sectionSummaries);

      const allMotions: Motion[] = [];
      const allBoardMemberRequests: BoardMemberRequest[] = [];
      const allDisagreements: Disagreement[] = [];
      const allComplaints: CitizenComplaint[] = [];

      sectionSummaries.forEach(section => {
        section.motions.forEach(m => {
          allMotions.push({
            text: m.motion,
            result: this.normalizeMotionResult(m.result, m.vote_tally),
            proposedBy: m.proposed_by || "Unknown",
            voteTally: m.vote_tally || "Not recorded",
          });
        });

        section.boardMemberRequests.forEach(r => {
          allBoardMemberRequests.push({
            member: r.member,
            request: r.request,
            category: r.category,
          });
        });

        section.disagreements.forEach(d => {
          allDisagreements.push({
            topic: d.topic,
            members: d.members_involved,
            description: d.summary,
          });
        });

        section.complaints.forEach(c => {
          allComplaints.push({
            speaker: c.citizen_name,
            topic: c.target,
            summary: c.complaint_summary,
          });
        });
      });

      const keywords = this.extractKeywords(transcript);

      const sectionSummariesForDisplay = sectionSummaries.map(s => ({
        section: s.section,
        summary: s.summary,
      }));

      console.log(`  Analysis complete: ${allMotions.length} motions, ${allBoardMemberRequests.length} requests, ${allDisagreements.length} disagreements, ${allComplaints.length} complaints`);

      const comprehensiveSummary = this.buildComprehensiveSummary(aggregated);

      return {
        summary: comprehensiveSummary,
        motions: allMotions,
        boardMemberRequests: allBoardMemberRequests,
        disagreements: allDisagreements,
        citizenComplaints: allComplaints,
        keywords,
        sectionSummaries: sectionSummariesForDisplay,
      };
    } catch (error) {
      console.error("Error analyzing transcript:", error);
      return {
        summary: "Error analyzing meeting transcript",
        motions: [],
        boardMemberRequests: [],
        disagreements: [],
        citizenComplaints: [],
        keywords: [],
        sectionSummaries: [],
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
      // Articles, conjunctions, prepositions
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'be', 'been',
      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
      'could', 'may', 'might', 'can', 'this', 'that', 'these', 'those',
      'i', 'you', 'he', 'she', 'it', 'we', 'they', 'what', 'which', 'who',
      'when', 'where', 'why', 'how', 'all', 'each', 'every', 'both', 'few',
      'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
      'own', 'same', 'so', 'than', 'too', 'very', 'just', 'about',
      // Conversational filler words
      'okay', 'yeah', 'like', 'think', 'know', 'then', 'well', 'going',
      'really', 'want', 'said', 'also', 'make', 'get', 'got', 'now',
      'see', 'look', 'come', 'came', 'take', 'took', 'give', 'gave',
      'tell', 'told', 'ask', 'asked', 'mean', 'right', 'thing', 'things',
      'kind', 'here', 'there', 'back', 'after', 'use', 'used', 'way',
      'even', 'need', 'needs', 'actually', 'basically', 'literally',
      // Meeting-specific common words that aren't descriptive
      'meeting', 'agenda', 'item', 'motion', 'second', 'vote', 'thank', 'thanks'
    ]);

    // Extract single words
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && !commonWords.has(word));

    // Extract 2-3 word phrases
    const sentences = text.toLowerCase().match(/[^.!?]+/g) || [];
    const phrases: string[] = [];
    
    sentences.forEach(sentence => {
      const sentenceWords = sentence
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 0);
      
      // Extract 2-word phrases
      for (let i = 0; i < sentenceWords.length - 1; i++) {
        const phrase = `${sentenceWords[i]} ${sentenceWords[i + 1]}`;
        if (!commonWords.has(sentenceWords[i]) || !commonWords.has(sentenceWords[i + 1])) {
          phrases.push(phrase);
        }
      }
      
      // Extract 3-word phrases
      for (let i = 0; i < sentenceWords.length - 2; i++) {
        const phrase = `${sentenceWords[i]} ${sentenceWords[i + 1]} ${sentenceWords[i + 2]}`;
        if (!commonWords.has(sentenceWords[i]) && !commonWords.has(sentenceWords[i + 2])) {
          phrases.push(phrase);
        }
      }
    });

    // Count single words
    const wordCount = new Map<string, number>();
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    // Count phrases
    const phraseCount = new Map<string, number>();
    phrases.forEach(phrase => {
      phraseCount.set(phrase, (phraseCount.get(phrase) || 0) + 1);
    });

    // Get top single words and phrases
    const topWords = Array.from(wordCount.entries())
      .filter(([_, count]) => count >= 3) // Only words that appear 3+ times
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const topPhrases = Array.from(phraseCount.entries())
      .filter(([_, count]) => count >= 2) // Only phrases that appear 2+ times
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Combine and return top 15
    return [...topPhrases, ...topWords]
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);
  }
}

export const aiService = new AIService();
