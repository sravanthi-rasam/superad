import { useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchAllCandidates, softDeleteCandidate, restoreCandidate } from "../../features/candidates/store/api/candidatesAPI.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Eye, Trash2, RotateCcw } from "lucide-react";

export function UserManagementView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch candidates from API
  const { data: candidates = [], isLoading, error } = useQuery({
    queryKey: ['candidates', showDeleted],
    queryFn: () => fetchAllCandidates(showDeleted),
    refetchOnWindowFocus: false,
  });

  // Soft delete mutation
  const softDeleteMutation = useMutation({
    mutationFn: softDeleteCandidate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      toast({
        title: "Success",
        description: "Candidate soft deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to soft delete candidate",
        variant: "destructive",
      });
    },
  });

  // Restore mutation
  const restoreMutation = useMutation({
    mutationFn: restoreCandidate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      toast({
        title: "Success",
        description: "Candidate restored successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to restore candidate",
        variant: "destructive",
      });
    },
  });

  if (error) {
    toast({
      title: "Failed to load candidates",
      description: error instanceof Error ? error.message : "Please try again.",
      variant: "destructive",
    });
  }

  const filteredCandidates = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) {
      return candidates;
    }
    return candidates.filter((candidate) =>
      [candidate.name, candidate.email, candidate.mobile, candidate.digitalCV]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    );
  }, [searchTerm, candidates]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Never";
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);
      
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins} min ago`;
      if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
      return date.toLocaleDateString();
    } catch {
      return "Invalid date";
    }
  };

  const getVerificationBadgeClass = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'verified':
        return "bg-green-100 text-green-700 border-green-300";
      case 'pending':
      case 'under_review':
        return "bg-orange-100 text-orange-700 border-orange-300";
      case 'rejected':
        return "bg-red-100 text-red-700 border-red-300";
      default:
        return "bg-gray-100 text-gray-600 border-gray-300";
    }
  };

  const formatVerificationStatus = (status: string) => {
    return status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Not Submitted';
  };

  const allPurchases = useMemo(
    () =>
      candidates.flatMap((candidate) =>
        (candidate.purchases || []).map((purchase: any) => ({
          id: purchase.id,
          userName: candidate.fullName || candidate.name,
          email: candidate.email,
          contentType: purchase.type,
          contentTitle: purchase.title,
          creditsUsed: purchase.creditsUsed,
          purchaseDate: purchase.purchasedOn,
          status: purchase.status,
          progress: purchase.progress,
          price: purchase.price,
        }))
      ),
    [candidates]
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-lg font-bold text-gray-900">Candidate Management</h1>
        <p className="text-[10px] text-gray-600 font-medium mt-1">Manage platform candidates and their accounts</p>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="users">All Candidates</TabsTrigger>
            <TabsTrigger value="purchases">Candidate Purchases</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Label htmlFor="show-deleted" className="text-xs font-medium text-gray-700">
              Show Soft Deleted
            </Label>
            <Switch
              id="show-deleted"
              checked={showDeleted}
              onCheckedChange={setShowDeleted}
            />
          </div>
        </div>

        <TabsContent value="users" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search candidates by name, email, or Digital CV..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Full Name</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Email</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Mobile</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Digital CV</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Verification</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Credits</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Last Login</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {isLoading ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-6 text-center text-xs text-gray-500">
                          Loading candidates...
                        </td>
                      </tr>
                    ) : filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-6 text-center text-xs text-gray-500">
                          {searchTerm ? "No candidates matched your search." : "No candidates found."}
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map((candidate) => (
                        <tr key={candidate.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                          <td className="px-4 py-4 text-xs font-semibold text-gray-900">{candidate.name || 'N/A'}</td>
                          <td className="px-4 py-4 text-xs text-gray-700">{candidate.email || 'N/A'}</td>
                          <td className="px-4 py-4 text-xs text-gray-700">{candidate.mobile || 'N/A'}</td>
                          <td className="px-4 py-4 text-xs text-blue-600">
                            {candidate.digitalCV ? (
                              <a href={candidate.digitalCV} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                View CV
                              </a>
                            ) : (
                              'N/A'
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <Badge className={`text-[10px] px-2 py-0.5 ${getVerificationBadgeClass(candidate.verificationStatus)}`}>
                              {formatVerificationStatus(candidate.verificationStatus)}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 text-xs text-gray-700">{candidate.credits || 0}</td>
                          <td className="px-4 py-4">
                            <Badge className={`text-[10px] px-2 py-0.5 ${
                              candidate.status === 'active' 
                                ? "bg-green-100 text-green-700 border-green-300"
                                : "bg-gray-100 text-gray-600 border-gray-300"
                            }`}>
                              {candidate.status || 'active'}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 text-xs text-gray-600">{formatDate(candidate.lastLogin)}</td>
                          <td className="px-4 py-4">
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs h-7 border-gray-300 hover:bg-gray-50"
                                onClick={() => navigate(`/super-admin/candidates/${candidate.id}`)}
                              >
                                <Eye className="h-3 w-3" />
                              </Button>
                              {showDeleted ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs h-7 border-green-300 hover:bg-green-50 text-green-600 gap-1.5"
                                  onClick={() => restoreMutation.mutate(candidate.id)}
                                  disabled={restoreMutation.isPending}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Restore
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-xs h-7 border-red-300 hover:bg-red-50 text-red-600 gap-1.5"
                                  onClick={() => softDeleteMutation.mutate(candidate.id)}
                                  disabled={softDeleteMutation.isPending}
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Soft Delete
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
              </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="purchases" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-gray-900">All Candidate Purchases</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Candidate Name</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Email</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Content Type</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Content Title</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Credits Used</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Purchase Date</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Progress</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {allPurchases.map((purchase) => (
                      <tr key={purchase.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">{purchase.userName}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{purchase.email}</td>
                        <td className="px-4 py-4">
                          <Badge variant="outline" className="capitalize text-[10px] px-2 py-0.5 border-gray-300 text-gray-700">{purchase.contentType}</Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{purchase.contentTitle}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{purchase.creditsUsed}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{purchase.purchaseDate}</td>
                        <td className="px-4 py-4">
                          <Badge 
                            className={`text-[10px] px-2 py-0.5 ${
                              purchase.status === "completed" 
                                ? "bg-green-100 text-green-700 border-green-300" 
                                : purchase.status === "active"
                                ? "bg-purple-100 text-purple-700 border-purple-300"
                                : "bg-gray-100 text-gray-600 border-gray-300"
                            }`}
                          >
                            {purchase.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-purple-600 h-2 rounded-full" 
                                style={{ width: `${purchase.progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-gray-600">{purchase.progress}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">₹{purchase.price.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>

              <div className="mt-6 p-5 bg-gray-50 rounded-lg border border-gray-200">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-white border border-gray-200">
                    <p className="text-xs text-gray-600 font-medium">Total Purchases</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">{allPurchases.length}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-white border border-gray-200">
                    <p className="text-xs text-gray-600 font-medium">Total Credits Used</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">
                      {allPurchases.reduce((sum, p) => sum + p.creditsUsed, 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-white border border-gray-200">
                    <p className="text-xs text-gray-600 font-medium">Active Enrollments</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">
                      {allPurchases.filter(p => p.status === "active").length}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
