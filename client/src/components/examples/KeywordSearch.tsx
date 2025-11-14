import { KeywordSearch } from "../KeywordSearch";
import { useState } from "react";

export default function KeywordSearchExample() {
  const [currentKeyword, setCurrentKeyword] = useState("budget");
  const [searchResults, setSearchResults] = useState([
    { meetingDate: "Oct 10", count: 45 },
    { meetingDate: "Oct 28", count: 67 },
    { meetingDate: "Nov 14", count: 52 },
  ]);

  const topKeywords = [
    { keyword: "budget", totalCount: 164 },
    { keyword: "curriculum", totalCount: 98 },
    { keyword: "facilities", totalCount: 76 },
    { keyword: "transportation", totalCount: 54 },
    { keyword: "staffing", totalCount: 47 },
    { keyword: "technology", totalCount: 43 },
    { keyword: "safety", totalCount: 38 },
  ];

  const handleSearch = (keyword: string) => {
    console.log("Searching for:", keyword);
    setCurrentKeyword(keyword);
    setSearchResults([
      { meetingDate: "Oct 10", count: Math.floor(Math.random() * 50) + 20 },
      { meetingDate: "Oct 28", count: Math.floor(Math.random() * 50) + 20 },
      { meetingDate: "Nov 14", count: Math.floor(Math.random() * 50) + 20 },
    ]);
  };

  return (
    <div className="p-6 max-w-6xl">
      <KeywordSearch
        topKeywords={topKeywords}
        onSearch={handleSearch}
        searchResults={searchResults}
        currentKeyword={currentKeyword}
      />
    </div>
  );
}
