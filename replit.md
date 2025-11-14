# Local Government Meeting Tracker

## Overview

A web application for tracking, analyzing, and searching local government meeting transcripts from school boards and county supervisors. The system automatically scrapes meeting data from Swagit video platforms, processes transcripts using AI to extract structured information (summaries, motions, disagreements, citizen complaints, keywords), and provides an interactive interface for browsing meetings, searching keywords, and querying meeting content via an AI chatbot.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Updates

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
1. **Storage Layer** (`server/storage.ts`): Abstraction for data persistence with in-memory implementation (MemStorage) - designed to be swappable with database implementation
2. **Scraper Service** (`server/scraper.ts`): Swagit platform integration for fetching meeting lists and transcript URLs
3. **AI Service** (`server/ai.ts`): OpenAI GPT-4o-mini integration for transcript analysis and structured data extraction
4. **Cron Jobs**: Automated meeting synchronization using node-cron scheduler

**Processing Pipeline**
1. Scraper fetches meeting metadata from Swagit platform (title, date, video ID, transcript URL)
2. Transcript text retrieved and passed to AI service
3. AI extracts: summary, motions with votes, disagreements, citizen complaints, keywords with frequencies
4. Structured data stored and made available via API endpoints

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

**Data Relationships**
- Counties → Meeting Types (one-to-many)
- Meeting Types → Meetings (one-to-many)
- Chat messages stored independently with role and content fields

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