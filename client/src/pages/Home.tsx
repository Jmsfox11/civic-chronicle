import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MeetingList } from "@/components/MeetingList";
import { MeetingDetail } from "@/components/MeetingDetail";
import { KeywordSearch } from "@/components/KeywordSearch";
import { Chatbot } from "@/components/Chatbot";
import { FileText } from "lucide-react";

export default function Home() {
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>("m1");
  const [activeTab, setActiveTab] = useState("meetings");
  const [currentKeyword, setCurrentKeyword] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  const mockMeetings = [
    {
      id: "m1",
      title: "Regular Board Meeting",
      date: new Date(2024, 10, 14),
      summary: "Discussion of budget allocations, new curriculum proposals, and facility improvements for the upcoming fiscal year.",
      motionCount: 5,
      disagreementCount: 1,
      complaintCount: 3,
    },
    {
      id: "m2",
      title: "Special Session - Budget Review",
      date: new Date(2024, 9, 28),
      summary: "Comprehensive review of the proposed 2025 budget with public input and board deliberations.",
      motionCount: 8,
      disagreementCount: 2,
      complaintCount: 0,
    },
    {
      id: "m3",
      title: "Monthly Board Meeting",
      date: new Date(2024, 9, 10),
      summary: "Routine business including approval of minutes, staff reports, and community updates.",
      motionCount: 3,
      disagreementCount: 0,
      complaintCount: 1,
    },
  ];

  const selectedMeeting = mockMeetings.find((m) => m.id === selectedMeetingId);

  const fullMeetingData = {
    id: selectedMeeting?.id || "m1",
    title: selectedMeeting?.title || "",
    date: selectedMeeting?.date || new Date(),
    summary: "The board convened to discuss critical budget allocations for the upcoming fiscal year, review new curriculum proposals for mathematics and science programs, and evaluate facility improvement projects. The meeting included extensive public comment and board deliberations on key policy matters affecting students and staff.",
    motions: [
      {
        text: "Approve the 2025 fiscal year budget with amendments",
        result: "passed" as const,
        votes: [
          { member: "Sarah Johnson", vote: "yes" as const },
          { member: "Michael Chen", vote: "yes" as const },
          { member: "Patricia Davis", vote: "no" as const },
          { member: "Robert Williams", vote: "yes" as const },
          { member: "Linda Martinez", vote: "yes" as const },
        ],
      },
      {
        text: "Adopt new STEM curriculum for grades 6-8",
        result: "passed" as const,
        votes: [
          { member: "Sarah Johnson", vote: "yes" as const },
          { member: "Michael Chen", vote: "yes" as const },
          { member: "Patricia Davis", vote: "yes" as const },
          { member: "Robert Williams", vote: "abstain" as const },
          { member: "Linda Martinez", vote: "yes" as const },
        ],
      },
    ],
    disagreements: [
      {
        topic: "Budget Priorities",
        members: ["Patricia Davis", "Michael Chen"],
        description: "Disagreement over allocation of funds between technology upgrades and teacher salary increases.",
      },
    ],
    citizenComplaints: [
      {
        speaker: "James Anderson",
        topic: "School Bus Routes",
        summary: "Expressed concerns about extended bus routes affecting student arrival times.",
      },
      {
        speaker: "Maria Rodriguez",
        topic: "Cafeteria Food Quality",
        summary: "Raised issues about nutritional value and variety of school lunch options.",
      },
      {
        speaker: "David Thompson",
        topic: "Class Sizes",
        summary: "Highlighted overcrowding in elementary classrooms.",
      },
    ],
  };

  const topKeywords = [
    { keyword: "budget", totalCount: 164 },
    { keyword: "curriculum", totalCount: 98 },
    { keyword: "facilities", totalCount: 76 },
    { keyword: "transportation", totalCount: 54 },
    { keyword: "staffing", totalCount: 47 },
    { keyword: "technology", totalCount: 43 },
    { keyword: "safety", totalCount: 38 },
  ];

  const handleSearch = (keyword: string) => {
    console.log("Searching for:", keyword);
    setCurrentKeyword(keyword);
    setSearchResults([
      { meetingDate: "Oct 10", count: Math.floor(Math.random() * 50) + 20 },
      { meetingDate: "Oct 28", count: Math.floor(Math.random() * 50) + 20 },
      { meetingDate: "Nov 14", count: Math.floor(Math.random() * 50) + 20 },
    ]);
  };

  const suggestedQuestions = [
    "What motions were passed recently?",
    "Show me disagreements about the budget",
    "What citizen complaints were raised?",
    "Summarize transportation discussions",
  ];

  const handleSendMessage = (message: string) => {
    console.log("Sending message:", message);
    const userMessage = {
      id: Date.now().toString(),
      role: "user" as const,
      content: message,
    };
    setChatMessages([...chatMessages, userMessage]);

    setTimeout(() => {
      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant" as const,
        content: "This is a demo response. In the full application, I'll analyze meeting transcripts and provide detailed answers based on the actual content.",
        meetingReference: "Multiple meetings",
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
    }, 500);
  };

  return (
    <div className="flex-1 overflow-hidden">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
        <div className="border-b px-6 pt-4">
          <TabsList className="w-full justify-start" data-testid="tabs-main">
            <TabsTrigger value="meetings" data-testid="tab-meetings">
              <FileText className="h-4 w-4 mr-2" />
              Meeting Details
            </TabsTrigger>
            <TabsTrigger value="search" data-testid="tab-search">
              Keyword Search
            </TabsTrigger>
            <TabsTrigger value="chat" data-testid="tab-chat">
              Chatbot
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-auto">
          <TabsContent value="meetings" className="mt-0 h-full">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 h-full">
              <div className="lg:col-span-1 overflow-auto">
                <h3 className="text-lg font-semibold mb-4">Recent Meetings</h3>
                <MeetingList
                  meetings={mockMeetings}
                  selectedMeetingId={selectedMeetingId}
                  onSelectMeeting={setSelectedMeetingId}
                />
              </div>
              <div className="lg:col-span-2 overflow-auto">
                {selectedMeeting && <MeetingDetail meeting={fullMeetingData} />}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="search" className="mt-0 h-full p-6">
            <KeywordSearch
              topKeywords={topKeywords}
              onSearch={handleSearch}
              searchResults={searchResults}
              currentKeyword={currentKeyword}
            />
          </TabsContent>

          <TabsContent value="chat" className="mt-0 h-full p-6">
            <Chatbot
              messages={chatMessages}
              onSendMessage={handleSendMessage}
              suggestedQuestions={suggestedQuestions}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
