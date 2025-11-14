import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar, FileText, CheckCircle2, Users, MessageSquare } from "lucide-react";
import { format } from "date-fns";

interface Motion {
  text: string;
  result: "passed" | "failed";
  votes: {
    member: string;
    vote: "yes" | "no" | "abstain";
  }[];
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

interface MeetingDetailProps {
  meeting: {
    id: string;
    title: string;
    date: Date;
    summary: string;
    motions: Motion[];
    disagreements: Disagreement[];
    citizenComplaints: CitizenComplaint[];
  };
}

export function MeetingDetail({ meeting }: MeetingDetailProps) {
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
          <p className="text-sm leading-relaxed">{meeting.summary}</p>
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
                        <TableHead>Member</TableHead>
                        <TableHead>Vote</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {motion.votes.map((vote, vIdx) => (
                        <TableRow key={vIdx}>
                          <TableCell className="font-medium">{vote.member}</TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                vote.vote === "yes"
                                  ? "default"
                                  : vote.vote === "no"
                                  ? "destructive"
                                  : "secondary"
                              }
                              className="text-xs"
                            >
                              {vote.vote}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {idx < meeting.motions.length - 1 && <Separator />}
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
    </div>
  );
}
