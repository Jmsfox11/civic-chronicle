# Local Government Meeting Tracker

## Overview
The Local Government Meeting Tracker is a web application designed to track, analyze, and search local government meeting transcripts from school boards and county supervisors. It automates the scraping of meeting data from **Swagit video platforms** and **YouTube playlists**, processes transcripts using AI to extract structured information (summaries, motions, disagreements, citizen complaints, keywords), and provides an interactive interface for browsing meetings, searching keywords, and querying meeting content via an AI chatbot. The project aims to provide comprehensive insights into local government proceedings, enhancing transparency and accessibility for citizens and stakeholders.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Frameworks**: React 18 with TypeScript, Vite for development, Wouter for client-side routing.
- **UI/UX**: Radix UI primitives and shadcn/ui components (New York style, Material Design principles), Tailwind CSS for styling, responsive mobile-first design, dark/light theme support.
- **State Management**: TanStack Query for server state, React hooks for local state, React Hook Form with Zod for form validation.
- **Data Visualization**: Recharts for keyword frequency and trend analysis.
- **Hierarchical Navigation**: Sidebar displays `State -> County -> Meeting Type` structure with collapsible elements.
- **Admin UI**: Tabbed interface for managing states, counties, and meeting types. Supports configuring video sources (Swagit or YouTube) per meeting type with conditional field rendering. Includes a "Sync Meetings" tab with configurable sync options: meeting count (1-12 most recent) and scope filtering (all, by state, by county, or specific meeting type).

### Backend Architecture
- **Server**: Express.js REST API on Node.js with TypeScript.
- **API Design**: RESTful endpoints for CRUD operations on states, counties, meeting types, and meetings; includes endpoints for keyword search, chat messages, and sync operations.
- **Business Logic**:
    - **Storage Layer**: Abstracts data persistence using Drizzle ORM with PostgreSQL.
    - **Scraper Service**: Integrates with Swagit for meeting metadata and transcript URLs.
    - **YouTube Service**: Fetches playlist videos and extracts auto-captions transcripts from YouTube.
    - **AI Service**: Uses OpenAI GPT-4o-mini for transcript analysis (summaries, motions, disagreements, complaints, keywords, section summaries, board member requests).
    - **Embedding Service**: Uses OpenAI text-embedding-3-small for semantic search, transcript chunking (~1500 chars with 200 char overlap), and vector embedding generation.
    - **Cron Jobs**: Scheduled tasks for automated meeting synchronization.
- **Processing Pipeline**: Scraper -> AI Analysis (structured data extraction, embedding generation) -> Storage.
- **Semantic Search**: User queries are embedded, cosine similarity is computed against stored chunk embeddings in PostgreSQL, and top relevant chunks are used by the chatbot for contextual responses.

### Data Storage
- **Database**: PostgreSQL via Neon serverless driver for production, Drizzle ORM for type-safe queries and schema management.
- **Schema**:
    - `states`: Stores state information.
    - `counties`: Stores county information, linked to states.
    - `meetingTypes`: Stores meeting categories, linked to counties, with source type (Swagit or YouTube), Swagit view IDs/base URLs, or YouTube playlist URLs.
    - `meetings`: Stores meeting records, transcripts, and AI-generated analysis (summary, motions, disagreements, complaints, keywords, section summaries, board member requests) as JSONB. Includes source type and video ID/URL fields for both Swagit and YouTube sources.
    - `transcriptChunks`: Stores chunked transcripts with 1536-dimensional vector embeddings as JSON text.
    - `chatMessages`: Stores chatbot conversation history.
- **Data Relationships**: Hierarchical structure: State → County → Meeting Types → Meetings → Transcript Chunks.
- **Vector Storage**: Embeddings are stored as JSON-encoded text; database-level cosine similarity search is performed using SQL.

## External Dependencies

### Third-Party Services
- **OpenAI API**:
    - GPT-4o-mini: For NLP tasks like summarization, entity extraction, and structured data generation.
    - text-embedding-3-small: For generating 1536-dimensional embeddings for semantic search.
- **Swagit Platform**: Government meeting video hosting service, integrated via web scraping (Axios, Cheerio) for meeting data, titles, dates, video IDs, and transcript URLs.
- **Neon Database**: Serverless PostgreSQL hosting, connected via `@neondatabase/serverless` driver.

### Key NPM Packages
- **UI**: `react`, `react-dom`, `wouter`, `tailwindcss`, `shadcn-ui`, `radix-ui`, `recharts`.
- **Data**: `@tanstack/react-query`, `axios`.
- **Database**: `drizzle-orm`, `drizzle-kit`, `pg`, `@neondatabase/serverless`.
- **AI**: `openai`.
- **Web Scraping**: `cheerio`.
- **Validation**: `zod`, `react-hook-form`, `@hookform/resolvers`.
- **Utilities**: `class-variance-authority`, `clsx`, `node-cron`.
- **Development**: `vite`, `typescript`, `esbuild`.

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string.
- `OPENAI_API_KEY`: OpenAI API authentication key.
- `NODE_ENV`: Application environment (development/production).