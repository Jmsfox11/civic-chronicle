# Local Government Meeting Tracker

## Overview

A web application for tracking, analyzing, and searching local government meeting transcripts from school boards and county supervisors. The system automatically scrapes meeting data from Swagit video platforms, processes transcripts using AI to extract structured information (summaries, motions, disagreements, citizen complaints, keywords), and provides an interactive interface for browsing meetings, searching keywords, and querying meeting content via an AI chatbot.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Updates

### November 25, 2025 (Latest)
- ✅ **Implemented hierarchical State → County → Meeting Types structure**
  - Added `states` table with name and abbreviation columns
  - Linked counties to states via `stateId` foreign key (nullable for migration)
  - Full CRUD operations for states, counties, and meeting types in storage layer and API routes
  - Updated sidebar to display collapsible hierarchy: State → County → Meeting Types
  - States and counties expand/collapse independently with chevron indicators
  - Migrated existing data: Created "Virginia" state and linked Warren County and WCPS
- ✅ **Created comprehensive Admin page** with tabbed interface
  - States tab: Add/edit/delete states with name and abbreviation
  - Counties tab: Add/edit/delete counties with state selection and Swagit URL
  - Meeting Types tab: Add/edit/delete meeting types with county selection, view ID, and title filter
  - All forms include validation and real-time feedback via toast notifications
  - Table views show all entities with inline edit and delete actions
  - Accessible via "Admin" button in header (Settings icon)
- ✅ **Enhanced data flow and error handling**
  - App.tsx constructs hierarchical state tree from flat API responses
  - Defensive checks ensure arrays are never undefined during data fetching
  - Empty state message in sidebar when no states are configured
  - Loading states properly handled to prevent React hook errors

### November 18, 2025
- ✅ **Updated section header parsing** to support all meeting type formats
  - Regex now matches School Board `[2.B. text]`, Supervisors `[B. text]`, and Planning Commission `[III. text]` formats
  - Meetings now properly segmented for detailed section-level analysis across all county types
  - Updated AI prompt to recognize all three header formats
- ✅ **Enhanced meeting summaries** to be more comprehensive
  - Summaries now combine overview, key topics (bulleted), and key takeaways (bulleted)
  - Replaced truncated 2-3 sentence summaries with detailed multi-paragraph summaries
  - Implemented buildComprehensiveSummary method in AI service
- ✅ **Modified Sync Now to sync only selected meeting type**
  - Sync button now syncs only the currently selected meeting type instead of all types
  - Users can efficiently sync specific meeting types (e.g., just Work Sessions)
  - Backend accepts optional meetingTypeId parameter for targeted syncing
  - Toast notifications indicate whether syncing specific type or all types
- ✅ **Added Warren County government** with multi-meeting-type support
  - Single Swagit view (180) hosts three distinct meeting types
  - Board of Supervisors, Work Sessions, and Planning Commission tracked separately
  - Implemented title filtering system to categorize meetings from shared views
  - Filter syntax: space-separated tokens with "!" prefix for exclusion (e.g., "Supervisors !Work !Planning")
  - 30 Work Sessions and 28 Planning Commission meetings available (ready to sync)
- ✅ **Optimized meeting type data loading** for sidebar performance
  - Added `/api/meeting-types` endpoint to fetch all types in single query
  - Eliminated N+1 query pattern when loading sidebar
  - Aligned IStorage interface with all implementations (including findSimilarChunks)
- ✅ **Updated Meeting Details layout** with dropdown selector
  - Replaced sidebar meeting cards with thin dropdown at top of page
  - Dropdown shows meeting title and date in clean format
  - Meeting details now display in full width for better readability
- ✅ **Fixed date parsing** to prevent timezone shifts
  - Dates now display correctly (e.g., Nov 5 shows as Nov 5, not Nov 4)
  - Uses noon local time to avoid DST and timezone edge cases
- ✅ **Implemented Board Member Requests feature**
  - Separates formal motions (voted items) from non-voted board member requests
  - AI now only includes items with actual votes as "motions"
  - Board member requests include: future agenda items, staff directions, information requests
  - UI displays requests between Motions and Disagreements sections
  - Database column: `board_member_requests` jsonb with migration (`migrations/0002_skinny_vampiro.sql`)
  - Request display shows member name, optional category badge, and request description
- ✅ **Fixed vote tally parsing** to handle multiple formats: "3-2", "3 – 2", "3 to 2", "Vote: 3-2)", etc.
- ✅ **Added section summaries feature** to Meeting Details tab
  - Collapsible UI with expand/collapse functionality (collapsed by default)
  - Uses shadcn Button component with ghost variant
  - ChevronRight/ChevronDown icons indicate state
- ✅ **Database migrations generated** for production deployments
  - `migrations/0001_windy_otto_octavius.sql`: section_summaries and transcript_chunks table
  - `migrations/0002_skinny_vampiro.sql`: board_member_requests column
  - Dev database already in sync via `npm run db:push`
- ✅ **Fixed frontend data flow** to include sectionSummaries in meeting details response

### November 18, 2025 (Earlier)
- ✅ **Implemented vector embedding system** for chatbot semantic search
- ✅ **Database-level cosine similarity search** using PostgreSQL with Neon tagged template literals
- ✅ **Transcript chunking**: ~1500 character chunks with 200 char overlap for efficient embedding
- ✅ **OpenAI text-embedding-3-small integration**: 1536-dimension embeddings for semantic search
- ✅ **Testing verified**: 75 chunks indexed, semantic search retrieves top-5 relevant chunks per query
- ✅ **Chatbot improvement**: Now accesses full transcripts via embeddings instead of just summaries
- ℹ️ **Known limitation**: Full table scan acceptable for current scale; pgvector migration planned for larger datasets

### November 14, 2025
- ✅ **Completed full implementation** of all core features
- ✅ **Fixed Swagit scraper** based on user-provided Python reference (corrected column order, simplified transcript fetching)
- ✅ **Successfully tested end-to-end**: Scraped 12 meetings, AI analysis completed, all three interfaces working
- ✅ **Verified features**:
  - Meeting Details: View meetings with AI-generated summaries, motions, disagreements, and citizen complaints
  - Keyword Search: Search transcripts and view frequency charts
  - Chatbot: Ask questions about meetings with AI-powered responses
  - Manual Sync: "Sync Now" button to fetch latest meetings
  - Automated Sync: Weekly cron job configured for Sunday midnight

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript running on Vite for fast development and optimized production builds
- Single Page Application (SPA) architecture using Wouter for client-side routing
- Component library built with Radix UI primitives and shadcn/ui components following Material Design principles
- Styling via Tailwind CSS with custom design tokens for consistent theming

**State Management**
- TanStack Query (React Query) for server state management, data fetching, and caching
- Local component state using React hooks (useState, useEffect)
- Form state managed via React Hook Form with Zod validation

**UI Component Strategy**
- Design system based on shadcn/ui "new-york" style variant
- Comprehensive set of pre-built components (buttons, cards, dialogs, forms, navigation)
- Responsive layout with mobile-first approach using Tailwind breakpoints
- Dark/light theme support through CSS custom properties and ThemeProvider context
- Sidebar navigation pattern for county/meeting type selection

**Data Visualization**
- Recharts library for keyword frequency charts and trend analysis
- Custom components for meeting details, motions/votes display, and disagreement summaries

### Backend Architecture

**Server Framework**
- Express.js REST API server running on Node.js
- TypeScript for type safety across server codebase
- Development mode with Vite middleware for HMR (Hot Module Replacement)
- Production build using esbuild for optimized server bundle

**API Design**
- RESTful endpoints for CRUD operations on counties, meeting types, and meetings
- Endpoints: `/api/counties`, `/api/meeting-types/:typeId/meetings`, `/api/meetings/:id`, `/api/keywords/top`, `/api/chat/messages`, `/api/sync`
- JSON request/response format with middleware for logging and error handling

**Business Logic Layers**
1. **Storage Layer** (`server/storage.ts`, `server/db-storage.ts`): Abstraction for data persistence with PostgreSQL implementation via Drizzle ORM
2. **Scraper Service** (`server/scraper.ts`): Swagit platform integration for fetching meeting lists and transcript URLs
3. **AI Service** (`server/ai.ts`): OpenAI GPT-4o-mini integration for transcript analysis and structured data extraction
4. **Embedding Service** (`server/embedding.ts`): OpenAI text-embedding-3-small for semantic search and transcript chunking
5. **Cron Jobs**: Automated meeting synchronization using node-cron scheduler

**Processing Pipeline**
1. Scraper fetches meeting metadata from Swagit platform (title, date, video ID, transcript URL)
2. Transcript text retrieved and passed to AI service
3. AI extracts: summary, motions with votes, disagreements, citizen complaints, keywords with frequencies
4. **Embedding service chunks transcript** (~1500 chars with 200 char overlap) and generates vector embeddings
5. Structured data and embeddings stored in PostgreSQL and made available via API endpoints

### Data Storage

**Database Technology**
- PostgreSQL via Neon serverless driver for production
- Drizzle ORM for type-safe database queries and schema management
- Schema migrations managed through Drizzle Kit

**Schema Design**
- `counties`: County information with Swagit base URL configuration
- `meetingTypes`: Meeting type categories (e.g., "School Board", "Board of Supervisors") linked to counties and Swagit view IDs
- `meetings`: Meeting records with transcript, AI-generated analysis (summary, motions, disagreements, complaints), and keywords stored as JSONB
- `chatMessages`: Chat history for AI assistant conversations
- `transcriptChunks`: Chunked transcripts with vector embeddings (1536-dimensional) stored as JSON text

**Data Relationships**
- Counties → Meeting Types (one-to-many)
- Meeting Types → Meetings (one-to-many)
- Meetings → Transcript Chunks (one-to-many)
- Chat messages stored independently with role and content fields

### Vector Embedding System

**Architecture**
- Transcript chunks stored with 1536-dimensional embeddings from OpenAI text-embedding-3-small
- Chunks are ~1500 characters with 200 character overlap for context preservation
- Embeddings stored as JSON-encoded text in PostgreSQL
- Database-level semantic search using SQL cosine similarity computation

**Semantic Search Pipeline**
1. User submits chat question
2. Question embedded using OpenAI text-embedding-3-small (same model as transcript chunks)
3. PostgreSQL computes cosine similarity between query embedding and all stored chunk embeddings
4. Top-5 most relevant chunks retrieved based on similarity score
5. Relevant chunks + chat history sent to GPT-4o-mini for response generation
6. AI generates contextual response using actual transcript content

**SQL Implementation**
- Uses Neon tagged template literals for parameterized queries: `` sql`...${param}...` ``
- IMPORTANT: Never use `sql(query, [params])` syntax - it will fail with Neon serverless
- Cosine similarity computed in-database using JSONB array operations and float casting
- Returns top-K chunks ordered by similarity score (descending)

**Performance Characteristics**
- Current approach performs full table scan (acceptable for small/medium datasets)
- Returns only top-5 chunks to minimize context size and OpenAI costs
- For larger datasets (1000+ meetings), consider migrating to pgvector extension for indexed search
- Each chunk averages ~1500 chars, so 5 chunks ≈ 7500 chars of context per query

### External Dependencies

**Third-Party Services**
- **OpenAI API**: GPT-4o-mini model for natural language processing of meeting transcripts
  - Used for: summarization, entity extraction, structured data generation
  - Configuration: API key via environment variable `OPENAI_API_KEY`
  
- **Swagit Platform**: Government meeting video hosting service
  - Integration: Web scraping via Axios and Cheerio
  - Data fetched: Meeting lists, titles, dates, video IDs, transcript URLs
  - Configurable base URL and view ID per meeting type

- **Neon Database**: Serverless PostgreSQL hosting
  - Connection: Via `@neondatabase/serverless` driver
  - Configuration: `DATABASE_URL` environment variable

**Key NPM Packages**
- **UI Framework**: React, React DOM, Wouter (routing)
- **Data Fetching**: TanStack Query, Axios
- **Database**: Drizzle ORM, Drizzle Kit, pg
- **AI Integration**: OpenAI SDK
- **Web Scraping**: Cheerio
- **Validation**: Zod
- **Styling**: Tailwind CSS, class-variance-authority, clsx
- **Component Libraries**: Radix UI primitives, Recharts
- **Forms**: React Hook Form, @hookform/resolvers
- **Development**: Vite, TypeScript, esbuild

**Environment Variables Required**
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: OpenAI API authentication
- `NODE_ENV`: Environment mode (development/production)