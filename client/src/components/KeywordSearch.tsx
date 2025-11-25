import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface KeywordFrequency {
  meetingId: string;
  meetingDate: string;
  meetingTitle: string;
  count: number;
  snippets?: string[];
}

interface TopKeyword {
  keyword: string;
  totalCount: number;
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

interface KeywordSearchProps {
  topKeywords: TopKeyword[];
  onSearch: (keyword: string) => void;
  searchResults: KeywordFrequency[];
  currentKeyword: string;
  onMeetingClick?: (meetingId: string) => void;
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

export function KeywordSearch({
  topKeywords,
  onSearch,
  searchResults,
  currentKeyword,
  onMeetingClick,
  states,
  counties,
  meetingTypes,
  selectedStateId,
  selectedCountyId,
  selectedMeetingTypeId,
  onStateChange,
  onCountyChange,
  onMeetingTypeChange,
}: KeywordSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");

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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onSearch(searchTerm.trim());
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filter Scope
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">State</label>
              <Select value={selectedStateId || "all"} onValueChange={handleStateChange}>
                <SelectTrigger data-testid="select-search-state">
                  <SelectValue placeholder="All States" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All States</SelectItem>
                  {states.map(state => (
                    <SelectItem key={state.id} value={state.id}>{state.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">County</label>
              <Select 
                value={selectedCountyId || "all"} 
                onValueChange={handleCountyChange}
                disabled={!selectedStateId}
              >
                <SelectTrigger data-testid="select-search-county">
                  <SelectValue placeholder="All Counties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Counties</SelectItem>
                  {filteredCounties.map(county => (
                    <SelectItem key={county.id} value={county.id}>{county.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Meeting Type</label>
              <Select 
                value={selectedMeetingTypeId || "all"} 
                onValueChange={handleMeetingTypeChange}
                disabled={!selectedCountyId}
              >
                <SelectTrigger data-testid="select-search-meeting-type">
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
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Search Keywords</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search keywords across meetings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                data-testid="input-keyword-search"
              />
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Keywords Across All Meetings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {topKeywords.map((item) => (
              <Badge
                key={item.keyword}
                variant="secondary"
                className="cursor-pointer hover-elevate active-elevate-2 px-3 py-1.5"
                onClick={() => {
                  setSearchTerm(item.keyword);
                  onSearch(item.keyword);
                }}
                data-testid={`badge-keyword-${item.keyword}`}
              >
                {item.keyword}
                <span className="ml-2 text-xs opacity-70">({item.totalCount})</span>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {currentKeyword && searchResults.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                Meetings Containing "{currentKeyword}"
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {searchResults.map((result) => (
                  <div
                    key={result.meetingId}
                    className="border rounded-md p-4 hover-elevate cursor-pointer"
                    onClick={() => onMeetingClick?.(result.meetingId)}
                    data-testid={`meeting-result-${result.meetingId}`}
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold text-base mb-1 hover:text-primary">
                          {result.meetingTitle}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {new Date(result.meetingDate).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                      <Badge variant="secondary" className="flex-shrink-0">
                        {result.count} {result.count === 1 ? 'occurrence' : 'occurrences'}
                      </Badge>
                    </div>
                    {result.snippets && result.snippets.length > 0 && (
                      <div className="space-y-2 mt-3">
                        {result.snippets.map((snippet, idx) => {
                          const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                          const escapedKeyword = escapeRegex(currentKeyword);
                          const parts = snippet.split(new RegExp(`(${escapedKeyword})`, 'gi'));
                          
                          return (
                            <div
                              key={idx}
                              className="text-sm bg-muted/50 p-2 rounded border-l-2 border-primary/50"
                            >
                              <span className="text-muted-foreground">
                                ...{parts.map((part, i) => {
                                  if (i % 2 === 1) {
                                    return <mark key={i} className="bg-primary/20 font-semibold">{part}</mark>;
                                  }
                                  return part;
                                })}...
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Frequency of "{currentKeyword}" Across Meetings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={searchResults}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="meetingDate"
                      className="text-xs"
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                    />
                    <YAxis
                      className="text-xs"
                      tick={{ fill: "hsl(var(--muted-foreground))" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="hsl(var(--chart-1))"
                      strokeWidth={2}
                      dot={{ fill: "hsl(var(--chart-1))" }}
                      name="Occurrences"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
