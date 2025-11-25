import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Bot, User, Filter } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  meetingReference?: string;
}

interface State {
  id: string;
  name: string;
}

interface County {
  id: string;
  name: string;
  stateId: string | null;
}

interface MeetingType {
  id: string;
  name: string;
  countyId: string;
}

interface ChatbotProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  suggestedQuestions: string[];
  states: State[];
  counties: County[];
  meetingTypes: MeetingType[];
  selectedStateId: string;
  selectedCountyId: string;
  selectedMeetingTypeId: string;
  onStateChange: (id: string) => void;
  onCountyChange: (id: string) => void;
  onMeetingTypeChange: (id: string) => void;
}

export function Chatbot({
  messages,
  onSendMessage,
  suggestedQuestions,
  states,
  counties,
  meetingTypes,
  selectedStateId,
  selectedCountyId,
  selectedMeetingTypeId,
  onStateChange,
  onCountyChange,
  onMeetingTypeChange,
}: ChatbotProps) {
  const [input, setInput] = useState("");

  const filteredCounties = useMemo(() => {
    if (!selectedStateId) return counties;
    return counties.filter(c => c.stateId === selectedStateId);
  }, [counties, selectedStateId]);

  const filteredMeetingTypes = useMemo(() => {
    if (!selectedCountyId) return meetingTypes;
    return meetingTypes.filter(mt => mt.countyId === selectedCountyId);
  }, [meetingTypes, selectedCountyId]);

  const handleStateChange = (value: string) => {
    onStateChange(value === "all" ? "" : value);
    onCountyChange("");
    onMeetingTypeChange("");
  };

  const handleCountyChange = (value: string) => {
    onCountyChange(value === "all" ? "" : value);
    onMeetingTypeChange("");
  };

  const handleMeetingTypeChange = (value: string) => {
    onMeetingTypeChange(value === "all" ? "" : value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const handleSuggestionClick = (question: string) => {
    onSendMessage(question);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            Filter Scope
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select value={selectedStateId || "all"} onValueChange={handleStateChange}>
              <SelectTrigger data-testid="select-chat-state">
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                {states.map(state => (
                  <SelectItem key={state.id} value={state.id}>{state.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select 
              value={selectedCountyId || "all"} 
              onValueChange={handleCountyChange}
              disabled={!selectedStateId}
            >
              <SelectTrigger data-testid="select-chat-county">
                <SelectValue placeholder="All Counties" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Counties</SelectItem>
                {filteredCounties.map(county => (
                  <SelectItem key={county.id} value={county.id}>{county.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select 
              value={selectedMeetingTypeId || "all"} 
              onValueChange={handleMeetingTypeChange}
              disabled={!selectedCountyId}
            >
              <SelectTrigger data-testid="select-chat-meeting-type">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {filteredMeetingTypes.map(type => (
                  <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="flex-1 flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Meeting Assistant
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col gap-4 p-0">
          <ScrollArea className="flex-1 px-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <Bot className="h-16 w-16 mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-2">
                  Ask me anything about the meetings
                </p>
                <p className="text-sm text-muted-foreground">
                  I can help you find information, summarize discussions, and answer
                  questions
                </p>
              </div>
            ) : (
              <div className="space-y-4 py-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                    data-testid={`message-${message.id}`}
                  >
                    {message.role === "assistant" && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary">
                        <Bot className="h-4 w-4 text-primary-foreground" />
                      </div>
                    )}
                    <div
                      className={`flex flex-col gap-2 max-w-[80%] ${
                        message.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`rounded-md px-4 py-3 ${
                          message.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        }`}
                      >
                        <p className="text-sm leading-relaxed">{message.content}</p>
                      </div>
                      {message.meetingReference && (
                        <Badge variant="outline" className="text-xs">
                          Source: {message.meetingReference}
                        </Badge>
                      )}
                    </div>
                    {message.role === "user" && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {messages.length === 0 && suggestedQuestions.length > 0 && (
            <div className="px-6 pb-4">
              <p className="text-sm font-medium mb-2">Suggested questions:</p>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((question, idx) => (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="cursor-pointer hover-elevate active-elevate-2"
                    onClick={() => handleSuggestionClick(question)}
                    data-testid={`badge-suggestion-${idx}`}
                  >
                    {question}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="px-6 pb-6">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Textarea
                placeholder="Ask a question about the meetings..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                className="resize-none min-h-[60px]"
                data-testid="input-chat-message"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim()}
                data-testid="button-send-message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
