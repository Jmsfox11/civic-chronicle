# summarize_meeting.py
import os
import re
import json
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

# -------------------------------
# Load environment and initialize client
# -------------------------------
load_dotenv()
api_key = os.getenv("OPENAI_API_KEY")
if not api_key:
    raise ValueError("Missing OPENAI_API_KEY in .env file")
client = OpenAI(api_key=api_key)

# -------------------------------
# Constants & folders
# -------------------------------
TRANSCRIPTS_DIR = Path("transcripts")
SUMMARIES_DIR = Path("summaries")
SUMMARIES_DIR.mkdir(exist_ok=True)

SYSTEM_PROMPT = (
    "You are a civic meeting summarization assistant. Be concise, factual, and neutral. "
    "The input contains section headers in square brackets like '[5.A. Budget - Smith]'. "
    "Use them as context anchors."
)

# -------------------------------
# Helpers
# -------------------------------
def extract_sections(transcript_text):
    """
    Splits transcript text by headers like [5.A. Budget - Stefnoski].
    Returns list of (header, body).
    """
    parts = re.split(r"(\[[0-9]+\.[A-Z].*?\])", transcript_text)
    structured = []
    for i in range(1, len(parts), 2):
        header = parts[i].strip()
        body = parts[i + 1].strip() if i + 1 < len(parts) else ""
        structured.append((header, body))
    if not structured:
        structured.append(("General Discussion", transcript_text.strip()))
    return structured

def safe_parse_json_from_text(text):
    """
    Try to parse text into JSON. If the text contains extra pre/post text,
    this will try to extract the first JSON object substring.
    """
    try:
        return json.loads(text)
    except Exception:
        # attempt to extract JSON substring with regex
        m = re.search(r"(\{.*\})", text, flags=re.DOTALL)
        if m:
            try:
                return json.loads(m.group(1))
            except Exception:
                pass
    # fallback: return raw text inside a dict
    return {"__raw_text__": text}

def chat_completion_json(system_prompt, user_prompt, model="gpt-4o-mini", temperature=0.2):
    """
    Run a chat completion and attempt to parse JSON from the model's response text.
    Returns a Python object (dict/list) or a dict with '__raw_text__' on parse failure.
    """
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
    resp = client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
    )
    text = resp.choices[0].message.content
    parsed = safe_parse_json_from_text(text)
    return parsed

# -------------------------------
# Section summarizer
# -------------------------------
def summarize_section(header, body):
    """
    Summarize a single section. Returns a dict with the expected keys.
    """
    prompt = f"""
Summarize the following section from a local government meeting transcript.
Return JSON with this structure exactly:

{{
  "section": "{header}",
  "summary": "short summary of this section",
  "motions": [{{"motion": "...", "result": "...", "proposed_by": "..."}}],
  "disagreements": [{{"members_involved": ["..."], "topic": "...", "summary": "..."}}],
  "complaints": [{{"citizen_name": "...", "target": "...", "complaint_summary": "..."}}]
}}

Section text:
{body}
"""
    result = chat_completion_json(SYSTEM_PROMPT, prompt)
    # Ensure keys exist and have the right types
    if isinstance(result, dict):
        for k in ["section", "summary", "motions", "disagreements", "complaints"]:
            if k not in result:
                result[k] = [] if k != "section" and k != "summary" else (header if k == "section" else "")
        # guarantee types
        if not isinstance(result["motions"], list):
            result["motions"] = []
        if not isinstance(result["disagreements"], list):
            result["disagreements"] = []
        if not isinstance(result["complaints"], list):
            result["complaints"] = []
    else:
        result = {
            "section": header,
            "summary": "",
            "motions": [],
            "disagreements": [],
            "complaints": [],
        }
    return result

# -------------------------------
# Aggregation summarizer
# -------------------------------
def aggregate_meeting_summary(all_sections):
    """
    Combine section summaries into a single meeting-level summary JSON.
    """
    prompt = f"""
You are a civic meeting summarization assistant.

You are given a list of section-level JSON summaries (each has keys: section, summary, motions, disagreements, complaints).
Combine them into one unified JSON summary with the following structure:

{{
  "meeting_overview": "2-3 sentence overall summary of main themes",
  "key_topics": ["list of key themes discussed"],
  "motions": ["concise combined list of motions and results"],
  "notable_disagreements": ["short summaries of significant disagreements"],
  "citizen_concerns": ["summary of public comments or directed complaints"],
  "overall_sentiment": "short phrase (e.g. 'contentious', 'cooperative', 'neutral')",
  "key_takeaways": ["3-5 bullet points of highlights or policy decisions"]
}}

Here are the section summaries:
{json.dumps(all_sections, indent=2)}
"""
    result = chat_completion_json(SYSTEM_PROMPT, prompt)
    # Ensure it's a dict and has expected keys
    if isinstance(result, dict):
        for k in ["meeting_overview", "key_topics", "motions", "notable_disagreements", "citizen_concerns", "overall_sentiment", "key_takeaways"]:
            if k not in result:
                result[k] = [] if k not in ["meeting_overview", "overall_sentiment"] else ""
        # normalize types
        if not isinstance(result["key_topics"], list):
            result["key_topics"] = []
        if not isinstance(result["motions"], list):
            result["motions"] = []
        if not isinstance(result["notable_disagreements"], list):
            result["notable_disagreements"] = []
        if not isinstance(result["citizen_concerns"], list):
            result["citizen_concerns"] = []
        if not isinstance(result["key_takeaways"], list):
            result["key_takeaways"] = []
    else:
        result = {
            "meeting_overview": "",
            "key_topics": [],
            "motions": [],
            "notable_disagreements": [],
            "citizen_concerns": [],
            "overall_sentiment": "",
            "key_takeaways": []
        }
    return result

# -------------------------------
# Main processing loop
# -------------------------------
def process_transcript_folder():
    transcript_folder = TRANSCRIPTS_DIR
    if not transcript_folder.exists():
        raise FileNotFoundError(f"Transcripts folder not found: {transcript_folder.resolve()}")
    for transcript_path in transcript_folder.glob("*.txt"):
        print(f"\nProcessing: {transcript_path.name}")
        text = transcript_path.read_text(encoding="utf-8")
        sections = extract_sections(text)
        all_sections = []
        for header, body in sections:
            print(f"  Summarizing section: {header}")
            try:
                sec_summary = summarize_section(header, body)
            except Exception as e:
                print(f"    Error summarizing section {header}: {e}")
                sec_summary = {
                    "section": header,
                    "summary": "",
                    "motions": [],
                    "disagreements": [],
                    "complaints": []
                }
            all_sections.append(sec_summary)

        print("  Aggregating section summaries...")
        try:
            aggregated = aggregate_meeting_summary(all_sections)
        except Exception as e:
            print(f"  Error during aggregation: {e}")
            aggregated = {
                "meeting_overview": "",
                "key_topics": [],
                "motions": [],
                "notable_disagreements": [],
                "citizen_concerns": [],
                "overall_sentiment": "",
                "key_takeaways": []
            }

        output = {
            "meeting_title": transcript_path.stem,
            "sections": all_sections,
            "aggregated_summary": aggregated
        }
        out_file = SUMMARIES_DIR / f"{transcript_path.stem}_summary.json"
        out_file.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Saved summary → {out_file.name}")

# -------------------------------
# Run
# -------------------------------
if __name__ == "__main__":
    process_transcript_folder()