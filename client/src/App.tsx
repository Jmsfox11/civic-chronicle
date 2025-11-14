import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import Home from "@/pages/Home";
import NotFound from "@/pages/not-found";
import { useState } from "react";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [selectedMeetingTypeId, setSelectedMeetingTypeId] = useState<string | null>("mt1");

  const mockCounties = [
    {
      id: "c1",
      name: "Washington County",
      meetingTypes: [
        { id: "mt1", name: "School Board", count: 12 },
        { id: "mt2", name: "Board of Supervisors", count: 8 },
      ],
    },
  ];

  const handleSelectMeetingType = (countyId: string, meetingTypeId: string) => {
    console.log("Selected:", countyId, meetingTypeId);
    setSelectedMeetingTypeId(meetingTypeId);
  };

  const style = {
    "--sidebar-width": "16rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <SidebarProvider style={style as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar
                counties={mockCounties}
                selectedMeetingTypeId={selectedMeetingTypeId}
                onSelectMeetingType={handleSelectMeetingType}
              />
              <div className="flex flex-col flex-1 overflow-hidden">
                <header className="flex items-center justify-between p-3 border-b">
                  <div className="flex items-center gap-3">
                    <SidebarTrigger data-testid="button-sidebar-toggle" />
                    <h1 className="text-xl font-semibold">Local Government Meeting Tracker</h1>
                  </div>
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-hidden">
                  <Router />
                </main>
              </div>
            </div>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
