import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Search, MoreVertical, UserCheck, FileCheck } from "lucide-react";
import { fetchAllVerifications } from "../../features/verifications/store/api/verificationsAPI.js";
import { useToast } from "@/hooks/use-toast";

export function VerificationView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;
    const loadVerifications = async () => {
      try {
        setIsLoading(true);
        const response = await fetchAllVerifications();
        if (!isMounted) return;
        setVerifications(response.verifications);
      } catch (error: any) {
        if (!isMounted) return;
        toast({
          title: "Failed to load verifications",
          description: error?.message || "Please try again.",
          variant: "destructive",
        });
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadVerifications();
    return () => {
      isMounted = false;
    };
  }, [toast]);

  const handleAssign = (candidateId: string) => {
    navigate(`/super-admin/verification/assign/${candidateId}`);
  };

  const handleVerify = (candidateId: string) => {
    navigate(`/super-admin/verification/verify/${candidateId}`);
  };

  const filteredVerifications = verifications.filter((verification) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      verification.candidateName.toLowerCase().includes(term) ||
      verification.email.toLowerCase().includes(term) ||
      verification.digitalCv.toLowerCase().includes(term)
    );
  });

  const formatStatus = (status: string) => {
    const statusMap: Record<string, string> = {
      'not_submitted': 'Not Submitted',
      'submission_pending': 'Submission Pending',
      'full_verification_pending': 'Full Verification Pending',
      'verified': 'Verified',
      're_verification_pending': 'Re-Verification Pending'
    };
    return statusMap[status] || status;
  };

  const getStatusBadgeClass = (status: string) => {
    const statusMap: Record<string, string> = {
      'verified': 'bg-green-100 text-green-700 border-green-300',
      'full_verification_pending': 'bg-blue-100 text-blue-700 border-blue-300',
      'submission_pending': 'bg-orange-100 text-orange-700 border-orange-300',
      'not_submitted': 'bg-red-100 text-red-700 border-red-300',
      're_verification_pending': 'bg-yellow-100 text-yellow-700 border-yellow-300'
    };
    return statusMap[status] || 'bg-gray-100 text-gray-600 border-gray-300';
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-lg font-bold text-gray-900">Verification Management</h1>
        <p className="text-[10px] text-gray-600 font-medium mt-1">Review and approve user verification requests</p>
      </div>

      <Card className="border border-gray-200 shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search verifications..."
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
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Id</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Candidate Name</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Email</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Digital CV</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Documents</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Submitted</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-xs text-gray-500">
                      Loading verifications...
                    </td>
                  </tr>
                ) : filteredVerifications.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-xs text-gray-500">
                      No verifications found.
                    </td>
                  </tr>
                ) : (
                  filteredVerifications.map((verification) => (
                    <tr key={verification.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                      <td className="px-4 py-4 text-xs font-semibold text-gray-900">{verification.id.substring(0, 8)}...</td>
                      <td className="px-4 py-4 text-xs font-semibold text-gray-900">{verification.candidateName}</td>
                      <td className="px-4 py-4 text-xs text-gray-700">{verification.email}</td>
                      <td className="px-4 py-4 text-xs text-blue-600">{verification.digitalCv}</td>
                      <td className="px-4 py-4 text-xs text-gray-700">{verification.documentsCount} files</td>
                      <td className="px-4 py-4">
                        <Badge 
                          className={`text-[10px] px-2 py-0.5 border ${getStatusBadgeClass(verification.verificationStatus)}`}
                        >
                          {formatStatus(verification.verificationStatus)}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-600">
                        {verification.submittedAt ? new Date(verification.submittedAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem 
                              onClick={() => handleAssign(verification.candidateId)}
                              className="text-xs cursor-pointer"
                            >
                              <UserCheck className="h-3 w-3 mr-2" />
                              Assign
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleVerify(verification.candidateId)}
                              className="text-xs cursor-pointer"
                            >
                              <FileCheck className="h-3 w-3 mr-2" />
                              Verify
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
