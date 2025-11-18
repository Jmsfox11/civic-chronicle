import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Calendar, FileText, CheckCircle2, Users, MessageSquare, ChevronDown, ChevronRight, List } from "lucide-react";
import { format } from "date-fns";

interface Motion {
  text: string;
  result: "passed" | "failed";
  proposedBy: string;
  voteTally: string;
}

interface BoardMemberRequest {
  member: string;
  request: string;
  category?: string;
}

interface Disagreement {
  topic: string;
  members: string[];
  description: string;
}

interface CitizenComplaint {
  speaker: string;
  topic: string;
  summary: string;
}

interface SectionSummary {
  section: string;
  summary: string;
}

interface MeetingDetailProps {
  meeting: {
    id: string;
    title: string;
    date: Date;
    summary: string;
    motions: Motion[];
    boardMemberRequests?: BoardMemberRequest[];
    disagreements: Disagreement[];
    citizenComplaints: CitizenComplaint[];
    sectionSummaries?: SectionSummary[];
  };
}

export function MeetingDetail({ meeting }: MeetingDetailProps) {
  const [openSections, setOpenSections] = useState<Set<number>>(new Set());

  const toggleSection = (index: number) => {
    setOpenSections(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const formatVoteResult = (motion: Motion): string => {
    const tally = motion.voteTally?.trim() || '';
    const result = motion.result.charAt(0).toUpperCase() + motion.result.slice(1);
    
    if (!tally) {
      return result;
    }
    
    const hasNumericVote = /\d+[-–—\/]\d+/.test(tally) || /\d+\s+to\s+\d+/i.test(tally);
    const isUnanimous = /unanimous/i.test(tally);
    
    if (hasNumericVote) {
      return `${result} ${tally}`;
    }
    
    if (isUnanimous) {
      return tally;
    }
    
    const isVoiceVote = /voice\s+vote/i.test(tally);
    const isNotRecorded = /not\s+recorded/i.test(tally);
    
    if (isVoiceVote || isNotRecorded) {
      return result;
    }
    
    return `${result} (${tally})`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold mb-2">{meeting.title}</h2>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{format(meeting.date, "MMMM d, yyyy")}</span>
          </div>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed whitespace-pre-line">{meeting.summary}</p>
        </CardContent>
      </Card>

      {meeting.motions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Motions & Votes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {meeting.motions.map((motion, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm font-medium">{motion.text}</p>
                    <Badge
                      variant={motion.result === "passed" ? "default" : "destructive"}
                      data-testid={`badge-motion-result-${idx}`}
                    >
                      {motion.result}
                    </Badge>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Proposed By</TableHead>
                        <TableHead>Result</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium" data-testid={`text-proposed-by-${idx}`}>
                          {motion.proposedBy}
                        </TableCell>
                        <TableCell data-testid={`text-vote-result-${idx}`}>
                          <span className="text-sm">{formatVoteResult(motion)}</span>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                  {idx < meeting.motions.length - 1 && <Separator />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {meeting.boardMemberRequests && meeting.boardMemberRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Board Member Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {meeting.boardMemberRequests.map((request, idx) => (
                <div key={idx}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-sm font-medium">{request.member}</span>
                    {request.category && (
                      <Badge variant="secondary" data-testid={`badge-request-category-${idx}`}>
                        {request.category}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground" data-testid={`text-request-${idx}`}>
                    {request.request}
                  </p>
                  {idx < (meeting.boardMemberRequests?.length ?? 0) - 1 && (
                    <Separator className="mt-4" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {meeting.disagreements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Board Member Disagreements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {meeting.disagreements.map((disagreement, idx) => (
                <div key={idx}>
                  <div className="flex items-start gap-3 mb-2">
                    <Badge variant="secondary">{disagreement.topic}</Badge>
                    <div className="flex gap-1 flex-wrap">
                      {disagreement.members.map((member, mIdx) => (
                        <span key={mIdx} className="text-xs text-muted-foreground">
                          {member}
                          {mIdx < disagreement.members.length - 1 && ","}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {disagreement.description}
                  </p>
                  {idx < meeting.disagreements.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {meeting.citizenComplaints.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Citizen Complaints
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {meeting.citizenComplaints.map((complaint, idx) => (
                <div key={idx}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-sm font-medium">{complaint.speaker}</span>
                    <Badge variant="outline">{complaint.topic}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{complaint.summary}</p>
                  {idx < meeting.citizenComplaints.length - 1 && (
                    <Separator className="mt-4" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {meeting.sectionSummaries && meeting.sectionSummaries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <List className="h-5 w-5" />
              Section Summaries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {meeting.sectionSummaries.map((section, idx) => (
                <Collapsible
                  key={idx}
                  open={openSections.has(idx)}
                  onOpenChange={() => toggleSection(idx)}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="flex items-center gap-2 w-full justify-start"
                      data-testid={`button-toggle-section-${idx}`}
                    >
                      {openSections.has(idx) ? (
                        <ChevronDown className="h-4 w-4 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 flex-shrink-0" />
                      )}
                      <span className="text-sm font-medium">{section.section}</span>
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pl-8 pr-3 pb-3 pt-2">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {section.summary}
                    </p>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
