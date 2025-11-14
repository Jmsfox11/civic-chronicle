import { MeetingDetail } from "../MeetingDetail";

export default function MeetingDetailExample() {
  const mockMeeting = {
    id: "m1",
    title: "Regular Board Meeting",
    date: new Date(2024, 10, 14),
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
        description: "Disagreement over allocation of funds between technology upgrades and teacher salary increases. Davis advocated for prioritizing teacher compensation while Chen emphasized the need for modern educational technology infrastructure.",
      },
    ],
    citizenComplaints: [
      {
        speaker: "James Anderson",
        topic: "School Bus Routes",
        summary: "Expressed concerns about extended bus routes affecting student arrival times and requested review of current transportation schedules.",
      },
      {
        speaker: "Maria Rodriguez",
        topic: "Cafeteria Food Quality",
        summary: "Raised issues about nutritional value and variety of school lunch options, requesting more healthy and diverse meal choices.",
      },
      {
        speaker: "David Thompson",
        topic: "Class Sizes",
        summary: "Highlighted overcrowding in elementary classrooms and urged the board to hire additional teachers to reduce class sizes.",
      },
    ],
  };

  return (
    <div className="p-6 max-w-5xl">
      <MeetingDetail meeting={mockMeeting} />
    </div>
  );
}
