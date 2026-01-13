import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ShoppingCart,
  Building2,
  ShieldCheck,
  Wallet,
  Activity as ActivityIcon,
  FileText,
  TrendingUp,
  Download,
} from "lucide-react";
import { candidateProfiles, findCandidateProfile } from "@/data/candidateProfiles";

type DetailTab = "overview" | "purchases" | "applications" | "verifications" | "documents";

const purchaseTypesOrder: Array<"course" | "webinar" | "podcast" | "event"> = ["course", "webinar", "podcast", "event"];

const typeLabelMap: Record<(typeof purchaseTypesOrder)[number], string> = {
  course: "Courses",
  webinar: "Webinars",
  podcast: "Podcasts",
  event: "Events",
};

const purchaseStatusOptions: Array<{
  value: "all" | "active" | "completed" | "registered" | "refunded" | "expired";
  label: string;
}> = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "registered", label: "Registered" },
  { value: "refunded", label: "Refunded" },
  { value: "expired", label: "Expired" },
];

const accountStatusBadgeClass = (status: string) => {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "suspended":
      return "bg-rose-100 text-rose-700 border-rose-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

const verificationStatusBadgeClass = (status: string) => {
  const normalized = status.toLowerCase();
  if (normalized.includes("verified")) return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (normalized.includes("review")) return "bg-blue-100 text-blue-700 border-blue-200";
  if (normalized.includes("pending")) return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-gray-100 text-gray-600 border-gray-200";
};

const applicationStatusBadgeClass = (status: string) => {
  switch (status) {
    case "Hired":
    case "Selected":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "Shortlisted":
    case "In Review":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "On Hold":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "Rejected":
      return "bg-rose-100 text-rose-700 border-rose-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

const verificationPaymentBadgeClass = (status: string) => {
  switch (status) {
    case "Paid":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "Pending":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "Refund Initiated":
      return "bg-sky-100 text-sky-700 border-sky-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

const purchaseStatusBadgeClass = (status: string) => {
  switch (status) {
    case "active":
      return "bg-purple-100 text-purple-700 border-purple-200";
    case "completed":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "registered":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "refunded":
      return "bg-rose-100 text-rose-700 border-rose-200";
    case "expired":
      return "bg-gray-200 text-gray-600 border-gray-300";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

const buildNotFoundCandidate = (fallbackId: string | undefined) => ({
  fullName: fallbackId ? `Candidate ${fallbackId}` : "Candidate",
});

const findLastPurchaseDate = (candidateId: string) => {
  const candidate = candidateProfiles.find((profile) => profile.id === candidateId);
  if (!candidate || !candidate.purchases.length) {
    return null;
  }
  return candidate.purchases
    .map((purchase) => purchase.purchasedOn)
    .sort((a, b) => (a < b ? 1 : -1))[0];
};

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<DetailTab>("overview");
  const [purchaseTypeFilter, setPurchaseTypeFilter] =
    useState<"all" | "course" | "webinar" | "podcast" | "event">("all");
  const [purchaseStatusFilter, setPurchaseStatusFilter] =
    useState<"all" | "active" | "completed" | "registered" | "refunded" | "expired">("all");
  const [purchaseSearchTerm, setPurchaseSearchTerm] = useState("");

  const candidate = useMemo(() => {
    if (!id) return undefined;
    return findCandidateProfile({ id }) ?? findCandidateProfile(id);
  }, [id]);

  const fallbackTitle = buildNotFoundCandidate(id).fullName;

  const purchasesByType = useMemo(() => {
    if (!candidate) return [];
    const base: Record<string, { count: number; spend: number }> = {};
    purchaseTypesOrder.forEach((type) => {
      base[type] = { count: 0, spend: 0 };
    });
    candidate.purchases.forEach((purchase) => {
      if (!base[purchase.type]) {
        base[purchase.type] = { count: 0, spend: 0 };
      }
      base[purchase.type].count += 1;
      base[purchase.type].spend += purchase.price;
    });
    return purchaseTypesOrder.map((type) => ({
      type,
      label: typeLabelMap[type],
      count: base[type]?.count ?? 0,
      spend: base[type]?.spend ?? 0,
    }));
  }, [candidate]);

  const totalSpend = useMemo(() => {
    if (!candidate) return 0;
    return candidate.purchases.reduce((sum, purchase) => sum + purchase.price, 0);
  }, [candidate]);

  const filteredPurchases = useMemo(() => {
    if (!candidate) return [];
    return candidate.purchases.filter((purchase) => {
      const matchesType = purchaseTypeFilter === "all" || purchase.type === purchaseTypeFilter;
      const matchesStatus = purchaseStatusFilter === "all" || purchase.status === purchaseStatusFilter;
      const matchesSearch =
        !purchaseSearchTerm.trim() ||
        purchase.title.toLowerCase().includes(purchaseSearchTerm.trim().toLowerCase());
      return matchesType && matchesStatus && matchesSearch;
    });
  }, [candidate, purchaseTypeFilter, purchaseStatusFilter, purchaseSearchTerm]);

  const filteredSpend = useMemo(
    () => filteredPurchases.reduce((sum, purchase) => sum + purchase.price, 0),
    [filteredPurchases]
  );

  const verificationTimeline = useMemo(() => {
    if (!candidate?.verificationPayments?.length) return [];
    const sorted = [...candidate.verificationPayments].sort((a, b) =>
      a.paidOn < b.paidOn ? -1 : a.paidOn > b.paidOn ? 1 : 0
    );
    const coverage = new Set<string>();
    return sorted.map((payment) => {
      coverage.add(payment.category);
      return {
        ...payment,
        coverageAfter: Array.from(coverage),
      };
    });
  }, [candidate]);

  const totalVerificationSpend = useMemo(() => {
    if (!candidate?.verificationPayments?.length) return 0;
    return candidate.verificationPayments.reduce((sum, payment) => sum + payment.amount, 0);
  }, [candidate]);

  const verificationCoverageOverall = useMemo(() => {
    if (!verificationTimeline.length) return [];
    const coverageSet = new Set<string>();
    verificationTimeline.forEach((entry) => {
      entry.coverageAfter.forEach((category) => coverageSet.add(category));
    });
    return Array.from(coverageSet);
  }, [verificationTimeline]);

  const lastVerificationPayment = verificationTimeline.length ? verificationTimeline[verificationTimeline.length - 1] : null;

  const lastPurchaseOn = candidate ? findLastPurchaseDate(candidate.id) : null;

  const purchaseActivities = useMemo(() => {
    if (!candidate) return [];
    return candidate.activities.filter((activity) => activity.type === "purchase");
  }, [candidate]);

  const handleDocumentDownload = (url?: string) => {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (!candidate) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-bold text-gray-900">Candidate Not Found</h1>
          <Button variant="outline" className="text-xs" onClick={() => navigate("/super-admin?view=users")}>
            Back to Users
          </Button>
        </div>
        <Card className="border border-amber-200 bg-amber-50/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-amber-800">{fallbackTitle}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-amber-700 space-y-2">
            <p>The requested candidate profile could not be located. Please verify the link or return to the users list.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            className="text-xs h-7 px-2"
            onClick={() => navigate("/super-admin?view=users")}
          >
            <ArrowLeft className="h-3 w-3 mr-1" />
            Back to Users
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={`text-[10px] px-2 py-0.5 ${accountStatusBadgeClass(candidate.accountStatus)}`}>
            Account {candidate.accountStatus}
          </Badge>
          <Badge className={`text-[10px] px-2 py-0.5 ${verificationStatusBadgeClass(candidate.verificationStatus)}`}>
            Verification {candidate.verificationStatus.replace("_", " ")}
          </Badge>
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-purple-200 text-purple-700">
            Credits: {candidate.credits}
          </Badge>
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-gray-300 text-gray-600">
            Last login: {candidate.lastLoginRelative}
          </Badge>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">{candidate.fullName}</h1>
          <p className="text-xs text-gray-600 mt-1 flex flex-wrap items-center gap-2">
            <span>{candidate.email}</span>
            <span className="text-border">•</span>
            <span>{candidate.mobile}</span>
            <span className="text-border">•</span>
            <span>{candidate.location}</span>
            <span className="text-border">•</span>
            <span>{candidate.experience}</span>
            <span className="text-border">•</span>
            <span>Digital CV: {candidate.digitalCV}</span>
          </p>
        </div>
        {candidate.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 text-[10px]">
            {candidate.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="border-gray-200 text-gray-600">
                #{tag}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-gray-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2 text-gray-600">
              <ShoppingCart className="h-4 w-4 text-purple-500" />
              Active Services
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-gray-900">
              {candidate.purchases.filter((purchase) => purchase.status === "active").length}
            </div>
            <p className="text-[11px] text-gray-500">
              {candidate.purchases.length} total purchases worth ₹{totalSpend.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2 text-gray-600">
              <Building2 className="h-4 w-4 text-blue-500" />
              Job Applications
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-gray-900">{candidate.applications.length}</div>
            <p className="text-[11px] text-gray-500">
              {
                candidate.applications.filter((application) =>
                  ["In Review", "Shortlisted", "Selected", "On Hold"].includes(application.status)
                ).length
              }{" "}
              currently moving
            </p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2 text-gray-600">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Verification Queue
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-gray-900">{candidate.verifications.length}</div>
            <p className="text-[11px] text-gray-500">
              {
                candidate.verifications.filter((item) =>
                  ["Submission Pending", "Under Review", "Not Submitted", "Reverification Pending"].includes(item.status)
                ).length
              }{" "}
              pending tasks
            </p>
          </CardContent>
        </Card>

        <Card className="border border-gray-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2 text-gray-600">
              <Wallet className="h-4 w-4 text-amber-500" />
              Wallet
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-1">
            <div className="text-2xl font-bold text-gray-900">{candidate.wallet.creditsBalance}</div>
            <p className="text-[11px] text-gray-500">Spent {candidate.wallet.totalCreditsSpent} credits till date</p>
            <p className="text-[11px] text-gray-500">
              Last top-up: {candidate.wallet.lastTopUpOn} (₹{candidate.wallet.lastTopUpAmount})
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as DetailTab)} className="space-y-4">
        <TabsList className="flex flex-wrap gap-2 bg-gray-100 rounded-lg p-1">
          <TabsTrigger value="overview" className="text-xs px-3 py-1">
            Overview
          </TabsTrigger>
          <TabsTrigger value="purchases" className="text-xs px-3 py-1">
            Purchases
          </TabsTrigger>
          <TabsTrigger value="applications" className="text-xs px-3 py-1">
            Applications
          </TabsTrigger>
          <TabsTrigger value="verifications" className="text-xs px-3 py-1">
            Verifications
          </TabsTrigger>
          <TabsTrigger value="documents" className="text-xs px-3 py-1">
            Documents
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card className="border border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <TrendingUp className="h-4 w-4 text-purple-500" />
                Activity Snapshot
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-gray-600 space-y-1">
              <p>
                • <strong className="text-gray-800">{candidate.purchases.length}</strong> purchases totalling{" "}
                <strong className="text-gray-800">₹{totalSpend.toLocaleString()}</strong> with last access on{" "}
                {lastPurchaseOn ?? "—"}.
              </p>
              <p>
                • <strong className="text-gray-800">
                    {
                      candidate.purchases.filter((purchase) => purchase.status === "active").length
                    }
                  </strong>{" "}
                active services in progress.
              </p>
              <p>
                • <strong className="text-gray-800">{candidate.applications.length}</strong> job applications,{" "}
                {
                  candidate.applications.filter((application) =>
                    ["In Review", "Shortlisted", "Selected", "On Hold"].includes(application.status)
                  ).length
                }{" "}
                currently moving through the pipeline.
              </p>
              <p>
                • <strong className="text-gray-800">{candidate.verificationPayments.length}</strong> verification payments
                covering{" "}
                {verificationCoverageOverall.length
                  ? verificationCoverageOverall.join(", ")
                  : "no categories yet"}
                .
              </p>
              <p>
                • Last verification payment: {lastVerificationPayment?.paidOn ?? "—"} (
                {lastVerificationPayment ? lastVerificationPayment.category : "no payments"}).
              </p>
            </CardContent>
          </Card>

          <Card className="border border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <ActivityIcon className="h-4 w-4 text-purple-500" />
                Recent Highlights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {candidate.activities.slice(0, 4).map((activity) => (
                <div key={activity.id} className="flex items-start justify-between gap-3 text-[11px]">
                  <div className="space-y-1">
                    <p className="font-semibold text-gray-900">{activity.description}</p>
                    <p className="text-gray-500">
                      {activity.actor} — {activity.type.toUpperCase()}
                      {activity.context ? ` · ${activity.context}` : ""}
                    </p>
                  </div>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap">{activity.timestamp}</span>
                </div>
              ))}
              {!candidate.activities.length && <p className="text-xs text-gray-500">No recent activity recorded.</p>}
            </CardContent>
          </Card>

          <Card className="border border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <FileText className="h-4 w-4 text-blue-500" />
                Verification Snapshot
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {candidate.verifications.map((item) => (
                <div key={item.category} className="rounded-md border border-gray-200 bg-gray-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-900">{item.category}</span>
                    <Badge className={`text-[10px] px-2 py-0.5 ${verificationStatusBadgeClass(item.status)}`}>
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-gray-600">
                    Updated on {item.updatedOn} • Owner {item.lastActionBy}
                  </p>
                  <p className="text-[10px] text-gray-500">{item.remarks || "No remarks provided."}</p>
                </div>
              ))}
              {!candidate.verifications.length && (
                <p className="text-xs text-gray-500">No verification items have been created.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="purchases" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={purchaseTypeFilter}
                onValueChange={(value) => setPurchaseTypeFilter(value as typeof purchaseTypeFilter)}
              >
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue placeholder="Service type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">
                    All services
                  </SelectItem>
                  {purchaseTypesOrder.map((type) => (
                    <SelectItem key={type} value={type} className="text-xs">
                      {typeLabelMap[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={purchaseStatusFilter}
                onValueChange={(value) => setPurchaseStatusFilter(value as typeof purchaseStatusFilter)}
              >
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {purchaseStatusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="text-xs">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                value={purchaseSearchTerm}
                onChange={(event) => setPurchaseSearchTerm(event.target.value)}
                placeholder="Search by title..."
                className="h-8 w-48 text-xs"
              />
            </div>
            <div className="text-[11px] text-gray-500">
              Showing <span className="font-semibold text-gray-700">{filteredPurchases.length}</span> of{" "}
              {candidate.purchases.length} purchases • Filtered spend{" "}
              <span className="font-semibold text-gray-700">₹{filteredSpend.toLocaleString()}</span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {purchasesByType.map((item) => (
              <Card key={item.type} className="border border-gray-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold text-gray-600 flex items-center justify-between">
                    {item.label}
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-gray-200 text-gray-700">
                      {item.count}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-[11px] text-gray-600">
                    Spend ₹{item.spend.toLocaleString()}
                  </p>
                </CardContent>
              </Card>
            ))}
            <Card className="border border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-gray-600 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-500" />
                  Purchase Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-[11px] text-gray-600 space-y-1">
                <p>Total purchases: {candidate.purchases.length}</p>
                <p>Total spend: ₹{totalSpend.toLocaleString()}</p>
                <p>Last purchase: {lastPurchaseOn ?? "—"}</p>
              </CardContent>
            </Card>
          </div>

          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Purchased On</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Last Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPurchases.map((purchase) => (
                <TableRow key={purchase.id}>
                  <TableCell className="font-semibold text-xs text-gray-900">
                    <div>{purchase.title}</div>
                    {purchase.expiresOn && (
                      <p className="text-[10px] text-gray-500">Expires {purchase.expiresOn}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-[10px] capitalize text-gray-600">{purchase.type}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{purchase.purchasedOn}</TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] px-2 py-0.5 ${purchaseStatusBadgeClass(purchase.status)}`}>
                      {purchase.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[10px] text-gray-600">{purchase.creditsUsed}</TableCell>
                  <TableCell className="text-[10px] text-gray-900 font-semibold">
                    ₹{purchase.price.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-[10px] text-gray-600">{purchase.lastAccessedOn ?? "—"}</TableCell>
                </TableRow>
              ))}
              {!filteredPurchases.length && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-xs text-gray-500 py-6">
                    No purchases match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="applications">
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead>Payment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidate.applications.map((application) => (
                <TableRow key={application.id}>
                  <TableCell className="text-xs font-semibold text-gray-900">
                    <div>{application.jobTitle}</div>
                    <p className="text-[10px] text-gray-500">
                      {application.company} • {application.location} • {application.workMode}
                    </p>
                  </TableCell>
                  <TableCell className="text-[10px] text-gray-600">{application.appliedOn}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{application.stage}</TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] px-2 py-0.5 ${applicationStatusBadgeClass(application.status)}`}>
                      {application.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] px-2 py-0.5 ${verificationStatusBadgeClass(application.verificationStatus)}`}>
                      {application.verificationStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] px-2 py-0.5 ${verificationPaymentBadgeClass(application.verificationPaymentStatus)}`}>
                      {application.verificationPaymentStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {!candidate.applications.length && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-xs text-gray-500 py-6">
                    No job applications yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="verifications" className="space-y-4">
          <Card className="border border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Verification Payments Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-gray-600 space-y-1">
              <p>
                • <strong className="text-gray-800">₹{totalVerificationSpend.toLocaleString()}</strong> spent across{" "}
                {candidate.verificationPayments.length} verification payments.
              </p>
              <p>
                • Coverage achieved:{" "}
                {verificationCoverageOverall.length
                  ? verificationCoverageOverall.join(", ")
                  : "No categories covered yet"}
                .
              </p>
              <p>
                • Last payment: {lastVerificationPayment ? `${lastVerificationPayment.paidOn} (${lastVerificationPayment.category} - ${lastVerificationPayment.type})` : "—"}.
              </p>
            </CardContent>
          </Card>

          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated On</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Turnaround / Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidate.verifications.map((item) => (
                <TableRow key={item.category}>
                  <TableCell className="text-xs font-semibold text-gray-900">{item.category}</TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] px-2 py-0.5 ${verificationStatusBadgeClass(item.status)}`}>
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[10px] text-gray-600">{item.updatedOn}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{item.lastActionBy}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">
                    {item.turnaround}
                    {item.remarks ? ` — ${item.remarks}` : ""}
                  </TableCell>
                </TableRow>
              ))}
              {!candidate.verifications.length && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-xs text-gray-500 py-6">
                    No verification records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {candidate.verificationPayments.length > 0 && (
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Paid On</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Coverage After Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {verificationTimeline.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-[10px] text-gray-600">{entry.paidOn}</TableCell>
                    <TableCell className="text-xs font-semibold text-gray-900">{entry.category}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-gray-200 text-gray-700">
                        {entry.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[10px] text-gray-900 font-semibold">
                      ₹{entry.amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-[10px] px-2 py-0.5 ${verificationPaymentBadgeClass(entry.status)}`}>
                        {entry.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[10px] text-gray-600">{entry.reference}</TableCell>
                    <TableCell className="text-[10px] text-gray-600">
                      {entry.coverageAfter.length ? entry.coverageAfter.join(" + ") : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="documents">
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Reviewer</TableHead>
                <TableHead>Remarks</TableHead>
                <TableHead>Download</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidate.documents.map((document) => (
                <TableRow key={document.id}>
                  <TableCell className="text-xs font-semibold text-gray-900">{document.name}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{document.category}</TableCell>
                  <TableCell>
                    <Badge
                      className={`text-[10px] px-2 py-0.5 ${
                        document.status === "Verified"
                          ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                          : document.status === "Rejected"
                          ? "bg-rose-100 text-rose-700 border-rose-200"
                          : document.status === "Submitted"
                          ? "bg-blue-100 text-blue-700 border-blue-200"
                          : "bg-amber-100 text-amber-700 border-amber-200"
                      }`}
                    >
                      {document.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-[10px] text-gray-600">{document.uploadedOn}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{document.verifiedOn ?? "—"}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{document.reviewer ?? "—"}</TableCell>
                  <TableCell className="text-[10px] text-gray-600">{document.remarks ?? "—"}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1"
                      onClick={() => handleDocumentDownload(document.downloadUrl)}
                      disabled={!document.downloadUrl}
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!candidate.documents.length && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-xs text-gray-500 py-6">
                    No documents uploaded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card className="border border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <ShoppingCart className="h-4 w-4 text-purple-500" />
                Purchase Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-[11px] text-gray-600">
              {purchaseActivities.map((activity) => (
                <div key={activity.id} className="rounded border border-gray-200 bg-gray-50 p-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-800">{activity.description}</span>
                    <span className="text-[10px] text-gray-500">{activity.timestamp}</span>
                  </div>
                  {activity.context && <p className="text-[10px] text-gray-500 mt-1">{activity.context}</p>}
                </div>
              ))}
              {!purchaseActivities.length && <p>No purchase events recorded yet.</p>}
            </CardContent>
          </Card>

          <Card className="border border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <ActivityIcon className="h-4 w-4 text-blue-500" />
                Full Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {candidate.activities.map((activity, index) => (
                <div key={activity.id} className="rounded border border-gray-200 p-3 text-[11px] text-gray-600">
                  <div className="flex items-center justify-between text-gray-500">
                    <span>
                      #{index + 1} • {activity.actor}
                    </span>
                    <span>{activity.timestamp}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-gray-900">{activity.description}</p>
                  <p className="text-[10px] text-gray-600">
                    Type: {activity.type.toUpperCase()}
                    {activity.context ? ` — ${activity.context}` : ""}
                  </p>
                </div>
              ))}
              {!candidate.activities.length && (
                <p className="text-xs text-gray-500">No tracked events for this candidate yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Separator />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
        <div>
          Candidate ID: <span className="font-semibold text-gray-800">{candidate.id}</span>
        </div>
        <Button variant="outline" className="text-xs h-8" onClick={() => navigate("/super-admin?view=users")}>
          Close
        </Button>
      </div>
    </div>
  );
}

