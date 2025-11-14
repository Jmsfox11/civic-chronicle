import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Settings, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface MeetingTypeInput {
  name: string;
  swagitViewId: string;
}

interface InitSetupProps {
  onComplete: () => void;
}

export default function InitSetup({ onComplete }: InitSetupProps) {
  const { toast } = useToast();
  const [countyName, setCountyName] = useState("");
  const [swagitBaseUrl, setSwagitBaseUrl] = useState("https://wcps.new.swagit.com");
  const [meetingTypes, setMeetingTypes] = useState<MeetingTypeInput[]>([
    { name: "School Board", swagitViewId: "179" },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const addMeetingType = () => {
    setMeetingTypes([...meetingTypes, { name: "", swagitViewId: "" }]);
  };

  const removeMeetingType = (index: number) => {
    setMeetingTypes(meetingTypes.filter((_, i) => i !== index));
  };

  const updateMeetingType = (index: number, field: keyof MeetingTypeInput, value: string) => {
    const updated = [...meetingTypes];
    updated[index][field] = value;
    setMeetingTypes(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!countyName || !swagitBaseUrl || meetingTypes.some(mt => !mt.name || !mt.swagitViewId)) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in all fields",
      });
      return;
    }

    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/init", {
        countyName,
        swagitBaseUrl,
        meetingTypes,
      });

      toast({
        title: "Setup Complete",
        description: "Successfully initialized and synced meetings",
      });
      
      onComplete();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Setup Failed",
        description: error instanceof Error ? error.message : "Failed to initialize",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Settings className="h-8 w-8 text-primary" />
            <div>
              <CardTitle className="text-2xl">Initial Setup</CardTitle>
              <CardDescription className="mt-1">
                Configure your first county and meeting types to start tracking
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="countyName">County Name</Label>
              <Input
                id="countyName"
                placeholder="e.g., Washington County"
                value={countyName}
                onChange={(e) => setCountyName(e.target.value)}
                data-testid="input-county-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="swagitBaseUrl">Swagit Base URL</Label>
              <Input
                id="swagitBaseUrl"
                placeholder="https://county.new.swagit.com"
                value={swagitBaseUrl}
                onChange={(e) => setSwagitBaseUrl(e.target.value)}
                data-testid="input-swagit-url"
              />
              <p className="text-xs text-muted-foreground">
                The base URL for your Swagit site (without /views/)
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Meeting Types</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMeetingType}
                  data-testid="button-add-meeting-type"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Type
                </Button>
              </div>

              {meetingTypes.map((mt, index) => (
                <div key={index} className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="Meeting Type Name"
                      value={mt.name}
                      onChange={(e) => updateMeetingType(index, "name", e.target.value)}
                      data-testid={`input-meeting-type-name-${index}`}
                    />
                  </div>
                  <div className="w-32">
                    <Input
                      placeholder="View ID"
                      value={mt.swagitViewId}
                      onChange={(e) => updateMeetingType(index, "swagitViewId", e.target.value)}
                      data-testid={`input-meeting-type-id-${index}`}
                    />
                  </div>
                  {meetingTypes.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMeetingType(index)}
                      data-testid={`button-remove-meeting-type-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                The View ID is from the URL: /views/[VIEW_ID]/
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
              data-testid="button-submit-setup"
            >
              {isLoading ? "Setting up and syncing..." : "Complete Setup & Sync Meetings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
