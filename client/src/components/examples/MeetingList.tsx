import { MeetingList } from "../MeetingList";
import { useState } from "react";

export default function MeetingListExample() {
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>("m1");

  const mockMeetings = [
    {
      id: "m1",
      title: "Regular Board Meeting",
      date: new Date(2024, 10, 14),
      summary: "Discussion of budget allocations, new curriculum proposals, and facility improvements for the upcoming fiscal year.",
      motionCount: 5,
      disagreementCount: 1,
      complaintCount: 3,
    },
    {
      id: "m2",
      title: "Special Session - Budget Review",
      date: new Date(2024, 9, 28),
      summary: "Comprehensive review of the proposed 2025 budget with public input and board deliberations.",
      motionCount: 8,
      disagreementCount: 2,
      complaintCount: 0,
    },
    {
      id: "m3",
      title: "Monthly Board Meeting",
      date: new Date(2024, 9, 10),
      summary: "Routine business including approval of minutes, staff reports, and community updates.",
      motionCount: 3,
      disagreementCount: 0,
      complaintCount: 1,
    },
  ];

  return (
    <div className="p-6 max-w-4xl">
      <MeetingList
        meetings={mockMeetings}
        selectedMeetingId={selectedMeetingId}
        onSelectMeeting={(id) => {
          console.log("Selected meeting:", id);
          setSelectedMeetingId(id);
        }}
      />
    </div>
  );
}
