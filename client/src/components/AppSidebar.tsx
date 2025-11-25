import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Building2, FileText, ChevronRight, MapPin } from "lucide-react";

interface State {
  id: string;
  name: string;
  counties: County[];
}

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
  states: State[];
  selectedMeetingTypeId: string | null;
  onSelectMeetingType: (countyId: string, meetingTypeId: string) => void;
}

export function AppSidebar({
  states,
  selectedMeetingTypeId,
  onSelectMeetingType,
}: AppSidebarProps) {
  const [openStates, setOpenStates] = useState<Record<string, boolean>>({});
  const [openCounties, setOpenCounties] = useState<Record<string, boolean>>({});

  const toggleState = (stateId: string) => {
    setOpenStates(prev => ({ ...prev, [stateId]: !prev[stateId] }));
  };

  const toggleCounty = (countyId: string) => {
    setOpenCounties(prev => ({ ...prev, [countyId]: !prev[countyId] }));
  };

  if (!states || states.length === 0) {
    return (
      <Sidebar>
        <SidebarContent>
          <div className="p-4 text-sm text-muted-foreground">
            No states configured yet. Use the Admin page to add states.
          </div>
        </SidebarContent>
      </Sidebar>
    );
  }

  return (
    <Sidebar>
      <SidebarContent>
        {states.map((state) => (
          <Collapsible
            key={state.id}
            open={openStates[state.id] ?? true}
            onOpenChange={() => toggleState(state.id)}
          >
            <SidebarGroup>
              <SidebarGroupLabel asChild>
                <CollapsibleTrigger className="flex items-center gap-2 w-full hover-elevate" data-testid={`button-state-${state.id}`}>
                  <ChevronRight className={`h-4 w-4 transition-transform ${openStates[state.id] ?? true ? 'rotate-90' : ''}`} />
                  <MapPin className="h-4 w-4" />
                  {state.name}
                </CollapsibleTrigger>
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  {state.counties.map((county) => (
                    <Collapsible
                      key={county.id}
                      open={openCounties[county.id] ?? true}
                      onOpenChange={() => toggleCounty(county.id)}
                    >
                      <SidebarMenu>
                        <SidebarMenuItem>
                          <CollapsibleTrigger asChild>
                            <SidebarMenuButton className="hover-elevate" data-testid={`button-county-${county.id}`}>
                              <ChevronRight className={`h-4 w-4 transition-transform ${openCounties[county.id] ?? true ? 'rotate-90' : ''}`} />
                              <Building2 className="h-4 w-4" />
                              <span>{county.name}</span>
                            </SidebarMenuButton>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <SidebarMenuSub>
                              {county.meetingTypes.map((meetingType) => (
                                <SidebarMenuSubItem key={meetingType.id}>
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
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </SidebarMenuItem>
                      </SidebarMenu>
                    </Collapsible>
                  ))}
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
