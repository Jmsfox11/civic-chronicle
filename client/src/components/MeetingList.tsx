import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, MessageSquare, FileText } from "lucide-react";
import { format } from "date-fns";

interface MeetingListItem {
  id: string;
  title: string;
  date: Date;
  summary?: string;
  motionCount?: number;
  disagreementCount?: number;
  complaintCount?: number;
}

interface MeetingListProps {
  meetings: MeetingListItem[];
  selectedMeetingId: string | null;
  onSelectMeeting: (id: string) => void;
}

export function MeetingList({
  meetings,
  selectedMeetingId,
  onSelectMeeting,
}: MeetingListProps) {
  if (meetings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <FileText className="h-12 w-12 mb-3" />
        <p>No meetings found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {meetings.map((meeting) => (
        <div
          key={meeting.id}
          onClick={() => onSelectMeeting(meeting.id)}
          data-testid={`card-meeting-${meeting.id}`}
          className="cursor-pointer"
        >
          <Card
            className={`transition-colors hover-elevate active-elevate-2 ${
              selectedMeetingId === meeting.id
                ? "bg-accent"
                : ""
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-lg font-semibold">
                  {meeting.title}
                </CardTitle>
                <Badge variant="secondary" className="shrink-0 pointer-events-none">
                  <Calendar className="h-3 w-3 mr-1" />
                  {format(meeting.date, "MMM d, yyyy")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {meeting.summary && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {meeting.summary}
                </p>
              )}
              <div className="flex gap-3 text-xs text-muted-foreground">
                {meeting.motionCount !== undefined && (
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {meeting.motionCount} motions
                  </span>
                )}
                {meeting.disagreementCount !== undefined && meeting.disagreementCount > 0 && (
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {meeting.disagreementCount} disagreements
                  </span>
                )}
                {meeting.complaintCount !== undefined && meeting.complaintCount > 0 && (
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {meeting.complaintCount} complaints
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
