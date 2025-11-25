import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MeetingList } from "@/components/MeetingList";
import { MeetingDetail } from "@/components/MeetingDetail";
import { KeywordSearch } from "@/components/KeywordSearch";
import { Chatbot } from "@/components/Chatbot";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { FileText, RefreshCw } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import type { Meeting } from "@shared/schema";

interface HomeProps {
  selectedMeetingTypeId?: string | null;
}

export default function Home({ selectedMeetingTypeId }: HomeProps) {
  const { toast } = useToast();
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("meetings");
  const [currentKeyword, setCurrentKeyword] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  
  const [searchStateFilter, setSearchStateFilter] = useState<string>("");
  const [searchCountyFilter, setSearchCountyFilter] = useState<string>("");
  const [searchMeetingTypeFilter, setSearchMeetingTypeFilter] = useState<string>("");
  
  const [chatStateFilter, setChatStateFilter] = useState<string>("");
  const [chatCountyFilter, setChatCountyFilter] = useState<string>("");
  const [chatMeetingTypeFilter, setChatMeetingTypeFilter] = useState<string>("");

  // Clear selected meeting when meeting type filter changes
  useEffect(() => {
    setSelectedMeetingId(null);
  }, [selectedMeetingTypeId]);

  const { data: meetings = [], isLoading: meetingsLoading } = useQuery<Meeting[]>({
    queryKey: selectedMeetingTypeId 
      ? [`/api/meeting-types/${selectedMeetingTypeId}/meetings`]
      : ["/api/meetings"],
  });

  const { data: states = [] } = useQuery<any[]>({
    queryKey: ["/api/states"],
  });

  const { data: allCounties = [] } = useQuery<any[]>({
    queryKey: ["/api/counties"],
  });

  const { data: allMeetingTypes = [] } = useQuery<any[]>({
    queryKey: ["/api/meeting-types"],
  });

  const topKeywordsUrl = () => {
    const params = new URLSearchParams();
    if (searchStateFilter) params.append("stateId", searchStateFilter);
    if (searchCountyFilter) params.append("countyId", searchCountyFilter);
    if (searchMeetingTypeFilter) params.append("meetingTypeId", searchMeetingTypeFilter);
    const queryString = params.toString();
    return `/api/keywords/top${queryString ? `?${queryString}` : ''}`;
  };

  const { data: topKeywords = [] } = useQuery<any[]>({
    queryKey: ["/api/keywords/top", searchStateFilter, searchCountyFilter, searchMeetingTypeFilter],
    queryFn: async () => {
      const res = await fetch(topKeywordsUrl());
      return res.json();
    },
  });

  const { data: chatMessages = [] } = useQuery<any[]>({
    queryKey: ["/api/chat/messages"],
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      const body = selectedMeetingTypeId ? { meetingTypeId: selectedMeetingTypeId } : {};
      const res = await apiRequest("POST", "/api/sync", body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/meeting-types"] });
      if (selectedMeetingTypeId) {
        queryClient.invalidateQueries({ queryKey: [`/api/meeting-types/${selectedMeetingTypeId}/meetings`] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/keywords/top"] });
      toast({
        title: "Sync Complete",
        description: selectedMeetingTypeId 
          ? "Successfully synced meetings for selected meeting type"
          : "Successfully synced all meetings",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Sync Failed",
        description: "Failed to sync meetings",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (body: any) => {
      const res = await apiRequest("POST", "/api/chat/messages", body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Message Failed",
        description: "Failed to send message",
      });
    },
  });

  const searchKeywordMutation = useMutation({
    mutationFn: async (keyword: string) => {
      const body: any = { keyword };
      if (searchStateFilter) body.stateId = searchStateFilter;
      if (searchCountyFilter) body.countyId = searchCountyFilter;
      if (searchMeetingTypeFilter) body.meetingTypeId = searchMeetingTypeFilter;
      const res = await apiRequest("POST", "/api/keywords/search", body);
      return res.json();
    },
    onSuccess: (data: any) => {
      setSearchResults(data);
    },
  });

  const selectedMeeting = meetings.find((m) => m.id === selectedMeetingId);

  const handleSearch = async (keyword: string) => {
    setCurrentKeyword(keyword);
    await searchKeywordMutation.mutateAsync(keyword);
  };

  const handleSendMessage = async (content: string) => {
    const body: any = { content };
    if (chatStateFilter) body.stateId = chatStateFilter;
    if (chatCountyFilter) body.countyId = chatCountyFilter;
    if (chatMeetingTypeFilter) body.meetingTypeId = chatMeetingTypeFilter;
    await sendMessageMutation.mutateAsync(body);
  };

  const handleMeetingClickFromSearch = (meetingId: string) => {
    setSelectedMeetingId(meetingId);
    setActiveTab("meetings");
  };

  const meetingListData = meetings.map((m) => ({
    id: m.id,
    title: m.title,
    date: new Date(m.date),
    summary: m.summary || undefined,
    motionCount: Array.isArray(m.motions) ? m.motions.length : 0,
    disagreementCount: Array.isArray(m.disagreements) ? m.disagreements.length : 0,
    complaintCount: Array.isArray(m.citizenComplaints) ? m.citizenComplaints.length : 0,
  }));

  const fullMeetingData = selectedMeeting
    ? {
        id: selectedMeeting.id,
        title: selectedMeeting.title,
        date: new Date(selectedMeeting.date),
        summary: selectedMeeting.summary || "No summary available",
        motions: (selectedMeeting.motions as any) || [],
        boardMemberRequests: (selectedMeeting.boardMemberRequests as any) || [],
        disagreements: (selectedMeeting.disagreements as any) || [],
        citizenComplaints: (selectedMeeting.citizenComplaints as any) || [],
        sectionSummaries: (selectedMeeting.sectionSummaries as any) || [],
      }
    : null;

  const suggestedQuestions = [
    "What motions were passed recently?",
    "Show me disagreements about the budget",
    "What citizen complaints were raised?",
    "Summarize transportation discussions",
  ];

  const chatMessagesFormatted = chatMessages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
  }));

  return (
    <div className="h-full flex flex-col">
      <div className="border-b px-6 py-3 flex items-center justify-between flex-shrink-0">
        <h2 className="text-lg font-semibold">
          {meetings.length} meetings tracked
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
          data-testid="button-sync"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
          Sync Now
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <div className="border-b px-6 pt-4 flex-shrink-0">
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

        <div className="flex-1 min-h-0">
          <TabsContent value="meetings" className="h-full data-[state=active]:flex data-[state=active]:flex-col">
            {meetingsLoading ? (
              <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground">Loading meetings...</p>
              </div>
            ) : meetings.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center p-6">
                <FileText className="h-16 w-16 mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No Meetings Yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Click "Sync Now" to fetch the latest meetings from Swagit
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 p-6 flex-1 min-h-0">
                <div className="flex-shrink-0">
                  <Select
                    value={selectedMeetingId || ""}
                    onValueChange={setSelectedMeetingId}
                  >
                    <SelectTrigger className="w-full" data-testid="select-meeting">
                      <SelectValue placeholder="Select a meeting to view details" />
                    </SelectTrigger>
                    <SelectContent>
                      {meetings.map((meeting) => (
                        <SelectItem
                          key={meeting.id}
                          value={meeting.id}
                          data-testid={`select-item-meeting-${meeting.id}`}
                        >
                          <div className="flex items-center justify-between gap-4 w-full">
                            <span className="font-medium truncate">{meeting.title}</span>
                            <span className="text-sm text-muted-foreground whitespace-nowrap">
                              {format(new Date(meeting.date), "MMM d, yyyy")}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto">
                  {fullMeetingData ? (
                    <MeetingDetail meeting={fullMeetingData} />
                  ) : (
                    <div className="flex items-center justify-center h-64">
                      <p className="text-muted-foreground">Select a meeting to view details</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="search" className="mt-0 h-full p-6">
            <KeywordSearch
              topKeywords={topKeywords}
              onSearch={handleSearch}
              searchResults={searchResults}
              currentKeyword={currentKeyword}
              onMeetingClick={handleMeetingClickFromSearch}
              states={states}
              counties={allCounties}
              meetingTypes={allMeetingTypes}
              selectedStateId={searchStateFilter}
              selectedCountyId={searchCountyFilter}
              selectedMeetingTypeId={searchMeetingTypeFilter}
              onStateChange={setSearchStateFilter}
              onCountyChange={setSearchCountyFilter}
              onMeetingTypeChange={setSearchMeetingTypeFilter}
            />
          </TabsContent>

          <TabsContent value="chat" className="mt-0 h-full p-6">
            <Chatbot
              messages={chatMessagesFormatted}
              onSendMessage={handleSendMessage}
              suggestedQuestions={suggestedQuestions}
              states={states}
              counties={allCounties}
              meetingTypes={allMeetingTypes}
              selectedStateId={chatStateFilter}
              selectedCountyId={chatCountyFilter}
              selectedMeetingTypeId={chatMeetingTypeFilter}
              onStateChange={setChatStateFilter}
              onCountyChange={setChatCountyFilter}
              onMeetingTypeChange={setChatMeetingTypeFilter}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
