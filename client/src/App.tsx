import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import Home from "@/pages/Home";
import Admin from "@/pages/Admin";
import InitSetup from "@/pages/InitSetup";
import NotFound from "@/pages/not-found";
import { useState } from "react";
import type { State, County, MeetingType } from "@shared/schema";

function Router({ selectedMeetingTypeId }: { selectedMeetingTypeId: string | null }) {
  return (
    <Switch>
      <Route path="/">
        {() => <Home selectedMeetingTypeId={selectedMeetingTypeId} />}
      </Route>
      <Route path="/admin">
        {() => <Admin />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [selectedMeetingTypeId, setSelectedMeetingTypeId] = useState<string | null>(null);
  const [, setLocation] = useLocation();

  const { data: states = [], isLoading: statesLoading } = useQuery<State[]>({
    queryKey: ["/api/states"],
  });

  const { data: counties = [], isLoading: countiesLoading } = useQuery<County[]>({
    queryKey: ["/api/counties"],
  });

  const { data: allMeetingTypes = [] } = useQuery<MeetingType[]>({
    queryKey: ["/api/meeting-types"],
    enabled: counties.length > 0,
  });

  const { data: meetings = [] } = useQuery<any[]>({
    queryKey: ["/api/meetings"],
  });

  const handleSelectMeetingType = (countyId: string, meetingTypeId: string) => {
    console.log("Selected:", countyId, meetingTypeId);
    setSelectedMeetingTypeId(meetingTypeId);
    setLocation("/");
  };

  const handleSetupComplete = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/states"] });
    queryClient.invalidateQueries({ queryKey: ["/api/counties"] });
  };

  const isLoading = statesLoading || countiesLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (states.length === 0 && counties.length === 0) {
    return <InitSetup onComplete={handleSetupComplete} />;
  }

  const meetingCountByType = meetings.reduce((acc: Record<string, number>, meeting: any) => {
    acc[meeting.meetingTypeId] = (acc[meeting.meetingTypeId] || 0) + 1;
    return acc;
  }, {});

  console.log("Total meetings fetched:", meetings.length);
  console.log("Meeting counts by type:", meetingCountByType);

  const statesWithCounties = (states || []).map((state) => ({
    id: state.id,
    name: state.name,
    counties: (counties || [])
      .filter((county) => county.stateId === state.id)
      .map((county) => ({
        id: county.id,
        name: county.name,
        meetingTypes: (allMeetingTypes || [])
          .filter((mt) => mt.countyId === county.id)
          .map((mt) => ({
            id: mt.id,
            name: mt.name,
            count: meetingCountByType[mt.id] || 0,
          })),
      })),
  }));

  const style = {
    "--sidebar-width": "16rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar
          states={statesWithCounties}
          selectedMeetingTypeId={selectedMeetingTypeId}
          onSelectMeetingType={handleSelectMeetingType}
        />
        <div className="flex flex-col flex-1 min-h-0">
          <header className="flex items-center justify-between p-3 border-b flex-shrink-0">
            <div className="flex items-center gap-3">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <h1 className="text-xl font-semibold">Local Government Meeting Tracker</h1>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/admin">
                <Button variant="ghost" size="sm" data-testid="button-admin">
                  <Settings className="h-4 w-4 mr-2" />
                  Admin
                </Button>
              </Link>
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 min-h-0">
            <Router selectedMeetingTypeId={selectedMeetingTypeId} />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
