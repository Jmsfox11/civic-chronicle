import { Chatbot } from "../Chatbot";
import { useState } from "react";

export default function ChatbotExample() {
  const [messages, setMessages] = useState([
    {
      id: "1",
      role: "user" as const,
      content: "What were the main topics discussed in the November 14 meeting?",
    },
    {
      id: "2",
      role: "assistant" as const,
      content: "The November 14 Regular Board Meeting covered three main topics: 1) Budget allocations for the 2025 fiscal year, 2) New curriculum proposals for mathematics and science programs, and 3) Facility improvement projects. The board also received public comments on transportation, cafeteria food quality, and class sizes.",
      meetingReference: "Nov 14, 2024 - Regular Board Meeting",
    },
  ]);

  const suggestedQuestions = [
    "What motions were passed recently?",
    "Show me disagreements about the budget",
    "What citizen complaints were raised?",
    "Summarize transportation discussions",
  ];

  const handleSendMessage = (message: string) => {
    console.log("Sending message:", message);
    const userMessage = {
      id: Date.now().toString(),
      role: "user" as const,
      content: message,
    };
    setMessages([...messages, userMessage]);

    setTimeout(() => {
      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant" as const,
        content: "This is a demo response. In the full application, I'll provide detailed answers based on meeting transcripts and summaries.",
        meetingReference: "Multiple meetings",
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }, 500);
  };

  return (
    <div className="p-6 max-w-5xl">
      <Chatbot
        messages={messages}
        onSendMessage={handleSendMessage}
        suggestedQuestions={suggestedQuestions}
      />
    </div>
  );
}
