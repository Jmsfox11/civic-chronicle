# Design Guidelines: Local Government Meeting Tracker

## Design Approach

**Selected System:** Material Design (adapted)
**Justification:** Data-heavy civic applications benefit from Material's clear information hierarchy, robust data visualization patterns, and established component library. The system's emphasis on clarity and usability aligns perfectly with government transparency tools.

## Core Design Elements

### Typography
- **Primary Font:** Inter (via Google Fonts)
  - Headings: 600 weight, sizes: 2xl (page titles), xl (section headers), lg (card titles)
  - Body: 400 weight, base size for content, sm for metadata
  - Data/Numbers: 500 weight for emphasis, tabular-nums for alignment

### Layout System
**Spacing Units:** Use Tailwind units of 2, 3, 4, 6, 8, 12, and 16
- Component padding: p-4 (cards), p-6 (larger containers)
- Section spacing: space-y-6 (between major sections)
- Element spacing: gap-3, gap-4 (flex/grid layouts)
- Page margins: px-6 lg:px-8 (responsive horizontal padding)

**Layout Structure:**
- Max-width container: max-w-7xl mx-auto for main content
- Sidebar for county/meeting type selector: w-64 (desktop), collapsible on mobile
- Main content area: flex-1 with appropriate padding

### Component Library

**Navigation & Structure:**
- Top app bar: Sticky header with app title, county selector dropdown, h-16
- Sidebar (desktop): Fixed county/meeting type tree navigation with expand/collapse
- Tab navigation: Underline style tabs (Meeting Details, Keyword Search, Chatbot)
- Breadcrumbs: Show navigation path (County > Meeting Type > Meeting)

**Data Display:**
- Meeting list cards: Elevated cards with meeting date (prominent), title, summary preview, border-l-4 accent for quick scanning
- Meeting detail sections: Organized with clear headers - Summary, Motions & Votes, Disagreements, Citizen Complaints
- Motion/vote display: Table format with columns for motion text, voting members, result badge
- Keyword chart: Line or bar chart using Chart.js with responsive container, legend, and axis labels
- Top keywords: Badge-style chips with frequency count, sorted by occurrence

**Forms & Input:**
- Search bar: Large, prominent with search icon, placeholder "Search keywords across meetings...", w-full md:max-w-2xl
- Date range picker: For filtering meetings
- County/meeting type selector: Dropdown with nested options showing hierarchy

**Chat Interface:**
- Chat container: flex flex-col h-[calc(100vh-16rem)] for proper scrolling
- Message bubbles: User messages (right-aligned, distinct treatment), AI responses (left-aligned)
- Input area: Fixed at bottom with textarea, send button, character count

**Overlays & Feedback:**
- Loading states: Skeleton loaders for cards while fetching data
- Empty states: Centered with icon and helpful message ("No meetings found for this date range")
- Toast notifications: For weekly sync status, errors

### Animations
Use sparingly and purposefully:
- Smooth tab transitions (150ms ease)
- Chart data loading animation (stagger entrance)
- Sidebar expand/collapse (200ms ease)
- No scroll-triggered or decorative animations

## Application-Specific Design Patterns

**County/Meeting Type Organization:**
- Persistent left sidebar (desktop) with collapsible tree structure
- Mobile: Drawer or top dropdown selector
- Visual hierarchy: County (bold, larger), Meeting Types (indented, smaller)

**Meeting Details Tab:**
- Sticky meeting header with date, title, attendance count
- Section cards with icons: Summary (document icon), Motions (checkmark), Disagreements (users icon), Complaints (message icon)
- Vote visualization: Green/red indicators for pass/fail, member names with vote direction

**Keyword Search Tab:**
- Two-column layout: Search controls (left 1/3), chart display (right 2/3)
- Top keywords panel: Horizontal scrollable row of badge chips above chart
- Chart responsive: Full width on mobile, scales appropriately

**Chatbot Tab:**
- Clean conversation layout with ample whitespace
- Source citations: Link to specific meetings when AI references them
- Suggested questions: Chips below input for common queries

**Data Visualization:**
- Consistent chart styling across all visualizations
- Tooltips on hover showing exact values
- Responsive breakpoints for mobile viewing
- Accessible labels and ARIA attributes for screen readers

This design emphasizes clarity, hierarchy, and efficient information access—essential for civic engagement tools where users need to quickly understand government proceedings.