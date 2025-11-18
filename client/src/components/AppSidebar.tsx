import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Building2, FileText } from "lucide-react";

interface County {
  id: string;
  name: string;
  meetingTypes: MeetingTypeItem[];
}

interface MeetingTypeItem {
  id: string;
  name: string;
  count: number;
}

interface AppSidebarProps {
  counties: County[];
  selectedMeetingTypeId: string | null;
  onSelectMeetingType: (countyId: string, meetingTypeId: string) => void;
}

export function AppSidebar({
  counties,
  selectedMeetingTypeId,
  onSelectMeetingType,
}: AppSidebarProps) {
  return (
    <Sidebar>
      <SidebarContent>
        {counties.map((county) => (
          <SidebarGroup key={county.id}>
            <SidebarGroupLabel className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              {county.name}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {county.meetingTypes.map((meetingType) => (
                  <SidebarMenuItem key={meetingType.id}>
                    <SidebarMenuButton
                      onClick={() => onSelectMeetingType(county.id, meetingType.id)}
                      isActive={selectedMeetingTypeId === meetingType.id}
                      data-testid={`button-meeting-type-${meetingType.id}`}
                      className="h-auto min-h-8 py-2"
                    >
                      <FileText className="h-4 w-4 shrink-0 mt-0.5" />
                      <span className="flex-1 text-left">{meetingType.name}</span>
                      <span className="text-xs text-muted-foreground shrink-0 ml-2">
                        {meetingType.count}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
