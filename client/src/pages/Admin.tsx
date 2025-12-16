import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, Building2, FileText, Pencil, Trash2, Plus, RefreshCw } from "lucide-react";
import type { State, County, MeetingType } from "@shared/schema";

export default function Admin() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("states");

  // State management
  const [stateName, setStateName] = useState("");
  const [stateAbbr, setStateAbbr] = useState("");
  const [editingStateId, setEditingStateId] = useState<string | null>(null);

  // County management
  const [countyName, setCountyName] = useState("");
  const [countyStateId, setCountyStateId] = useState("");
  const [editingCountyId, setEditingCountyId] = useState<string | null>(null);

  // Meeting Type management
  const [mtName, setMtName] = useState("");
  const [mtCountyId, setMtCountyId] = useState("");
  const [mtSourceType, setMtSourceType] = useState<"swagit" | "youtube">("swagit");
  const [mtSwagitUrl, setMtSwagitUrl] = useState("");
  const [mtSwagitViewId, setMtSwagitViewId] = useState("");
  const [mtYoutubePlaylistUrl, setMtYoutubePlaylistUrl] = useState("");
  const [mtTitleFilter, setMtTitleFilter] = useState("");
  const [editingMtId, setEditingMtId] = useState<string | null>(null);

  // Sync configuration
  const [syncCount, setSyncCount] = useState("6");
  const [syncScope, setSyncScope] = useState<"all" | "state" | "county" | "meetingType">("all");
  const [syncStateId, setSyncStateId] = useState("");
  const [syncCountyId, setSyncCountyId] = useState("");
  const [syncMeetingTypeId, setSyncMeetingTypeId] = useState("");

  // Fetch data
  const { data: states = [] } = useQuery<State[]>({
    queryKey: ["/api/states"],
  });

  const { data: counties = [] } = useQuery<County[]>({
    queryKey: ["/api/counties"],
  });

  const { data: meetingTypes = [] } = useQuery<MeetingType[]>({
    queryKey: ["/api/meeting-types"],
  });

  // State mutations
  const createStateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/states", {
        name: stateName,
        abbreviation: stateAbbr,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/states"] });
      setStateName("");
      setStateAbbr("");
      toast({ title: "Success", description: "State created" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to create state" });
    },
  });

  const updateStateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PUT", `/api/states/${id}`, {
        name: stateName,
        abbreviation: stateAbbr,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/states"] });
      setStateName("");
      setStateAbbr("");
      setEditingStateId(null);
      toast({ title: "Success", description: "State updated" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to update state" });
    },
  });

  const deleteStateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/states/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/states"] });
      toast({ title: "Success", description: "State deleted" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete state" });
    },
  });

  // County mutations
  const createCountyMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/counties", {
        name: countyName,
        stateId: countyStateId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/counties"] });
      setCountyName("");
      setCountyStateId("");
      toast({ title: "Success", description: "County created" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to create county" });
    },
  });

  const updateCountyMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PUT", `/api/counties/${id}`, {
        name: countyName,
        stateId: countyStateId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/counties"] });
      setCountyName("");
      setCountyStateId("");
      setEditingCountyId(null);
      toast({ title: "Success", description: "County updated" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to update county" });
    },
  });

  const deleteCountyMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/counties/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/counties"] });
      toast({ title: "Success", description: "County deleted" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete county" });
    },
  });

  // Meeting Type mutations
  const createMeetingTypeMutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        name: mtName.trim(),
        countyId: mtCountyId,
        sourceType: mtSourceType,
        titleFilter: mtTitleFilter.trim() || null,
      };
      
      if (mtSourceType === "swagit") {
        payload.swagitBaseUrl = mtSwagitUrl.trim();
        payload.swagitViewId = mtSwagitViewId.trim();
      } else {
        payload.youtubePlaylistUrl = mtYoutubePlaylistUrl.trim();
      }
      
      const res = await apiRequest("POST", "/api/meeting-types", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meeting-types"] });
      resetMeetingTypeForm();
      toast({ title: "Success", description: "Meeting type created" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to create meeting type" });
    },
  });

  const updateMeetingTypeMutation = useMutation({
    mutationFn: async (id: string) => {
      const payload: Record<string, unknown> = {
        name: mtName.trim(),
        countyId: mtCountyId,
        sourceType: mtSourceType,
        titleFilter: mtTitleFilter.trim() || null,
      };
      
      if (mtSourceType === "swagit") {
        payload.swagitBaseUrl = mtSwagitUrl.trim();
        payload.swagitViewId = mtSwagitViewId.trim();
        payload.youtubePlaylistUrl = null;
      } else {
        payload.youtubePlaylistUrl = mtYoutubePlaylistUrl.trim();
        payload.swagitBaseUrl = null;
        payload.swagitViewId = null;
      }
      
      const res = await apiRequest("PUT", `/api/meeting-types/${id}`, payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meeting-types"] });
      resetMeetingTypeForm();
      setEditingMtId(null);
      toast({ title: "Success", description: "Meeting type updated" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to update meeting type" });
    },
  });
  
  const resetMeetingTypeForm = () => {
    setMtName("");
    setMtCountyId("");
    setMtSourceType("swagit");
    setMtSwagitUrl("");
    setMtSwagitViewId("");
    setMtYoutubePlaylistUrl("");
    setMtTitleFilter("");
  };

  const deleteMeetingTypeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/meeting-types/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meeting-types"] });
      toast({ title: "Success", description: "Meeting type deleted" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete meeting type" });
    },
  });

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {
        count: parseInt(syncCount, 10),
        scope: syncScope,
      };
      if (syncScope === "state" && syncStateId) {
        payload.stateId = syncStateId;
      } else if (syncScope === "county" && syncCountyId) {
        payload.countyId = syncCountyId;
      } else if (syncScope === "meetingType" && syncMeetingTypeId) {
        payload.meetingTypeId = syncMeetingTypeId;
      }
      const res = await apiRequest("POST", "/api/sync", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meetings"] });
      toast({ title: "Success", description: "Sync completed successfully" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Sync failed. Check server logs for details." });
    },
  });

  // Filtered options for sync scope
  const countiesForSyncState = syncStateId 
    ? counties.filter(c => c.stateId === syncStateId) 
    : counties;
  const meetingTypesForSyncCounty = syncCountyId 
    ? meetingTypes.filter(mt => mt.countyId === syncCountyId) 
    : meetingTypes;

  // Handlers
  const handleStateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStateId) {
      updateStateMutation.mutate(editingStateId);
    } else {
      createStateMutation.mutate();
    }
  };

  const handleEditState = (state: State) => {
    setStateName(state.name);
    setStateAbbr(state.abbreviation);
    setEditingStateId(state.id);
  };

  const handleCountySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCountyId) {
      updateCountyMutation.mutate(editingCountyId);
    } else {
      createCountyMutation.mutate();
    }
  };

  const handleEditCounty = (county: County) => {
    setCountyName(county.name);
    setCountyStateId(county.stateId || "");
    setEditingCountyId(county.id);
  };

  const handleMeetingTypeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMtId) {
      updateMeetingTypeMutation.mutate(editingMtId);
    } else {
      createMeetingTypeMutation.mutate();
    }
  };

  const handleEditMeetingType = (mt: MeetingType) => {
    setMtName(mt.name);
    setMtCountyId(mt.countyId);
    setMtSourceType((mt.sourceType as "swagit" | "youtube") || "swagit");
    setMtSwagitUrl(mt.swagitBaseUrl || "");
    setMtSwagitViewId(mt.swagitViewId?.toString() || "");
    setMtYoutubePlaylistUrl(mt.youtubePlaylistUrl || "");
    setMtTitleFilter(mt.titleFilter || "");
    setEditingMtId(mt.id);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="border-b px-6 py-3 flex-shrink-0">
        <h2 className="text-lg font-semibold">Admin Configuration</h2>
        <p className="text-sm text-muted-foreground">Manage states, counties, and meeting types</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <div className="border-b px-6 pt-4 flex-shrink-0">
          <TabsList className="w-full justify-start" data-testid="tabs-admin">
            <TabsTrigger value="states" data-testid="tab-states">
              <MapPin className="h-4 w-4 mr-2" />
              States
            </TabsTrigger>
            <TabsTrigger value="counties" data-testid="tab-counties">
              <Building2 className="h-4 w-4 mr-2" />
              Counties
            </TabsTrigger>
            <TabsTrigger value="meeting-types" data-testid="tab-meeting-types">
              <FileText className="h-4 w-4 mr-2" />
              Meeting Types
            </TabsTrigger>
            <TabsTrigger value="sync" data-testid="tab-sync">
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync Meetings
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6">
          <TabsContent value="states" className="mt-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{editingStateId ? "Edit State" : "Add New State"}</CardTitle>
                <CardDescription>Create or modify a state in the system</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStateSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="state-name">State Name</Label>
                      <Input
                        id="state-name"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="Virginia"
                        required
                        data-testid="input-state-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state-abbr">Abbreviation</Label>
                      <Input
                        id="state-abbr"
                        value={stateAbbr}
                        onChange={(e) => setStateAbbr(e.target.value)}
                        placeholder="VA"
                        required
                        data-testid="input-state-abbr"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" data-testid="button-submit-state">
                      <Plus className="h-4 w-4 mr-2" />
                      {editingStateId ? "Update State" : "Add State"}
                    </Button>
                    {editingStateId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingStateId(null);
                          setStateName("");
                          setStateAbbr("");
                        }}
                        data-testid="button-cancel-state"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>States</CardTitle>
                <CardDescription>Manage existing states</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Abbreviation</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {states.map((state) => (
                      <TableRow key={state.id}>
                        <TableCell>{state.name}</TableCell>
                        <TableCell>{state.abbreviation}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditState(state)}
                              data-testid={`button-edit-state-${state.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteStateMutation.mutate(state.id)}
                              data-testid={`button-delete-state-${state.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="counties" className="mt-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{editingCountyId ? "Edit County" : "Add New County"}</CardTitle>
                <CardDescription>Create or modify a county in the system</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCountySubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="county-state">State</Label>
                    <Select value={countyStateId} onValueChange={setCountyStateId} required>
                      <SelectTrigger id="county-state" data-testid="select-county-state">
                        <SelectValue placeholder="Select a state" />
                      </SelectTrigger>
                      <SelectContent>
                        {states.map((state) => (
                          <SelectItem key={state.id} value={state.id}>
                            {state.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="county-name">County Name</Label>
                    <Input
                      id="county-name"
                      value={countyName}
                      onChange={(e) => setCountyName(e.target.value)}
                      placeholder="Warren County"
                      required
                      data-testid="input-county-name"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" data-testid="button-submit-county">
                      <Plus className="h-4 w-4 mr-2" />
                      {editingCountyId ? "Update County" : "Add County"}
                    </Button>
                    {editingCountyId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingCountyId(null);
                          setCountyName("");
                          setCountyStateId("");
                        }}
                        data-testid="button-cancel-county"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Counties</CardTitle>
                <CardDescription>Manage existing counties</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {counties.map((county) => {
                      const state = states.find(s => s.id === county.stateId);
                      return (
                        <TableRow key={county.id}>
                          <TableCell>{county.name}</TableCell>
                          <TableCell>{state?.name || "—"}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditCounty(county)}
                                data-testid={`button-edit-county-${county.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteCountyMutation.mutate(county.id)}
                                data-testid={`button-delete-county-${county.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="meeting-types" className="mt-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{editingMtId ? "Edit Meeting Type" : "Add New Meeting Type"}</CardTitle>
                <CardDescription>Create or modify a meeting type in the system</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleMeetingTypeSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="mt-county">County</Label>
                    <Select value={mtCountyId} onValueChange={setMtCountyId} required>
                      <SelectTrigger id="mt-county" data-testid="select-mt-county">
                        <SelectValue placeholder="Select a county" />
                      </SelectTrigger>
                      <SelectContent>
                        {counties.map((county) => (
                          <SelectItem key={county.id} value={county.id}>
                            {county.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mt-name">Meeting Type Name</Label>
                    <Input
                      id="mt-name"
                      value={mtName}
                      onChange={(e) => setMtName(e.target.value)}
                      placeholder="Board of Supervisors"
                      required
                      data-testid="input-mt-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Video Source</Label>
                    <Select 
                      value={mtSourceType} 
                      onValueChange={(val) => {
                        const newSourceType = val as "swagit" | "youtube";
                        setMtSourceType(newSourceType);
                        if (newSourceType === "swagit") {
                          setMtYoutubePlaylistUrl("");
                        } else {
                          setMtSwagitUrl("");
                          setMtSwagitViewId("");
                        }
                      }}
                    >
                      <SelectTrigger data-testid="select-mt-source-type">
                        <SelectValue placeholder="Select source type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="swagit">Swagit</SelectItem>
                        <SelectItem value="youtube">YouTube</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Choose where meeting videos are hosted
                    </p>
                  </div>
                  
                  {mtSourceType === "swagit" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="mt-swagit-url">Swagit Base URL</Label>
                        <Input
                          id="mt-swagit-url"
                          value={mtSwagitUrl}
                          onChange={(e) => setMtSwagitUrl(e.target.value)}
                          placeholder="https://warrencountyva.new.swagit.com"
                          required
                          data-testid="input-mt-swagit-url"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="mt-view-id">Swagit View ID</Label>
                        <Input
                          id="mt-view-id"
                          value={mtSwagitViewId}
                          onChange={(e) => setMtSwagitViewId(e.target.value)}
                          placeholder="180"
                          required
                          data-testid="input-mt-view-id"
                        />
                      </div>
                    </>
                  )}
                  
                  {mtSourceType === "youtube" && (
                    <div className="space-y-2">
                      <Label htmlFor="mt-youtube-url">YouTube Playlist URL</Label>
                      <Input
                        id="mt-youtube-url"
                        value={mtYoutubePlaylistUrl}
                        onChange={(e) => setMtYoutubePlaylistUrl(e.target.value)}
                        placeholder="https://www.youtube.com/playlist?list=..."
                        required
                        data-testid="input-mt-youtube-url"
                      />
                      <p className="text-xs text-muted-foreground">
                        Enter the full YouTube playlist URL containing meeting videos
                      </p>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor="mt-title-filter">Title Filter (optional)</Label>
                    <Input
                      id="mt-title-filter"
                      value={mtTitleFilter}
                      onChange={(e) => setMtTitleFilter(e.target.value)}
                      placeholder="Supervisors !Work !Planning"
                      data-testid="input-mt-title-filter"
                    />
                    <p className="text-xs text-muted-foreground">
                      Space-separated keywords. Use "!" prefix to exclude (e.g., "Supervisors !Work")
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" data-testid="button-submit-mt">
                      <Plus className="h-4 w-4 mr-2" />
                      {editingMtId ? "Update Meeting Type" : "Add Meeting Type"}
                    </Button>
                    {editingMtId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingMtId(null);
                          resetMeetingTypeForm();
                        }}
                        data-testid="button-cancel-mt"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Meeting Types</CardTitle>
                <CardDescription>Manage existing meeting types</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>County</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Source URL</TableHead>
                      <TableHead>Title Filter</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {meetingTypes.map((mt) => {
                      const county = counties.find(c => c.id === mt.countyId);
                      const sourceUrl = mt.sourceType === "youtube" 
                        ? mt.youtubePlaylistUrl 
                        : `${mt.swagitBaseUrl} (ID: ${mt.swagitViewId || "—"})`;
                      return (
                        <TableRow key={mt.id}>
                          <TableCell>{mt.name}</TableCell>
                          <TableCell>{county?.name || "—"}</TableCell>
                          <TableCell>
                            <span className={`text-xs px-2 py-1 rounded ${mt.sourceType === "youtube" ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" : "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"}`}>
                              {mt.sourceType === "youtube" ? "YouTube" : "Swagit"}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate" title={sourceUrl || ""}>
                            {sourceUrl || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{mt.titleFilter || "—"}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditMeetingType(mt)}
                                data-testid={`button-edit-mt-${mt.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteMeetingTypeMutation.mutate(mt.id)}
                                data-testid={`button-delete-mt-${mt.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sync" className="mt-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Sync Meetings</CardTitle>
                <CardDescription>
                  Fetch and process new meetings from video sources. Meetings are only summarized once - 
                  previously synced meetings will be skipped.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Number of Meetings</Label>
                      <Select value={syncCount} onValueChange={setSyncCount}>
                        <SelectTrigger data-testid="select-sync-count">
                          <SelectValue placeholder="Select count" />
                        </SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                            <SelectItem key={n} value={n.toString()}>
                              {n} most recent
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        How many recent meetings to check from each source
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Sync Scope</Label>
                      <Select 
                        value={syncScope} 
                        onValueChange={(val) => {
                          setSyncScope(val as typeof syncScope);
                          setSyncStateId("");
                          setSyncCountyId("");
                          setSyncMeetingTypeId("");
                        }}
                      >
                        <SelectTrigger data-testid="select-sync-scope">
                          <SelectValue placeholder="Select scope" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Meeting Types</SelectItem>
                          <SelectItem value="state">By State</SelectItem>
                          <SelectItem value="county">By County</SelectItem>
                          <SelectItem value="meetingType">Specific Meeting Type</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Which meeting types to sync
                      </p>
                    </div>
                  </div>

                  {syncScope === "state" && (
                    <div className="space-y-2">
                      <Label>Select State</Label>
                      <Select value={syncStateId} onValueChange={setSyncStateId}>
                        <SelectTrigger data-testid="select-sync-state">
                          <SelectValue placeholder="Choose a state" />
                        </SelectTrigger>
                        <SelectContent>
                          {states.map((state) => (
                            <SelectItem key={state.id} value={state.id}>
                              {state.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {syncScope === "county" && (
                    <div className="space-y-2">
                      <Label>Select County</Label>
                      <Select value={syncCountyId} onValueChange={setSyncCountyId}>
                        <SelectTrigger data-testid="select-sync-county">
                          <SelectValue placeholder="Choose a county" />
                        </SelectTrigger>
                        <SelectContent>
                          {counties.map((county) => {
                            const state = states.find(s => s.id === county.stateId);
                            return (
                              <SelectItem key={county.id} value={county.id}>
                                {county.name}{state ? ` (${state.abbreviation})` : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {syncScope === "meetingType" && (
                    <div className="space-y-2">
                      <Label>Select Meeting Type</Label>
                      <Select value={syncMeetingTypeId} onValueChange={setSyncMeetingTypeId}>
                        <SelectTrigger data-testid="select-sync-meeting-type">
                          <SelectValue placeholder="Choose a meeting type" />
                        </SelectTrigger>
                        <SelectContent>
                          {meetingTypes.map((mt) => {
                            const county = counties.find(c => c.id === mt.countyId);
                            return (
                              <SelectItem key={mt.id} value={mt.id}>
                                {mt.name}{county ? ` - ${county.name}` : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <Button 
                    onClick={() => syncMutation.mutate()} 
                    disabled={syncMutation.isPending || 
                      (syncScope === "state" && !syncStateId) ||
                      (syncScope === "county" && !syncCountyId) ||
                      (syncScope === "meetingType" && !syncMeetingTypeId)
                    }
                    className="w-full"
                    data-testid="button-start-sync"
                  >
                    {syncMutation.isPending ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Start Sync
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
