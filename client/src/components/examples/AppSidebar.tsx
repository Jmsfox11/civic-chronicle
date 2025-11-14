import { AppSidebar } from "../AppSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useState } from "react";

export default function AppSidebarExample() {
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

  const handleSelect = (countyId: string, meetingTypeId: string) => {
    console.log("Selected:", countyId, meetingTypeId);
    setSelectedMeetingTypeId(meetingTypeId);
  };

  const style = {
    "--sidebar-width": "16rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar
          counties={mockCounties}
          selectedMeetingTypeId={selectedMeetingTypeId}
          onSelectMeetingType={handleSelect}
        />
      </div>
    </SidebarProvider>
  );
}
