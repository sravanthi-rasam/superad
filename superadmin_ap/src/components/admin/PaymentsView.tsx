import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  SlidersHorizontal,
  GraduationCap,
  Radio,
  Video,
  Calendar,
  Download,
  Users,
  ShieldCheck,
  Building2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  collectPaymentRecords,
  collectPaymentStatuses,
  computePaymentStats,
  paymentCategoryFilters,
  paymentSourceFilters,
  PaymentRecord,
  PaymentSource,
  PaymentStatusKey,
} from "@/data/payments";

const CATEGORY_CONFIG = {
  course: {
    label: "Courses",
    description: "Total course payments",
    accent: "bg-purple-100 text-purple-700 border-purple-200",
    icon: <GraduationCap className="h-5 w-5 text-purple-600" />,
  },
  webinar: {
    label: "Webinars",
    description: "Total webinar payments",
    accent: "bg-blue-100 text-blue-700 border-blue-200",
    icon: <Video className="h-5 w-5 text-blue-600" />,
  },
  podcast: {
    label: "Podcasts",
    description: "Total podcast payments",
    accent: "bg-amber-100 text-amber-700 border-amber-200",
    icon: <Radio className="h-5 w-5 text-amber-600" />,
  },
  event: {
    label: "Events / Seminar",
    description: "Total event payments",
    accent: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: <Calendar className="h-5 w-5 text-emerald-600" />,
  },
} as const;

const SOURCE_CONFIG: Record<
  PaymentSource,
  { description: string; accent: string; icon: JSX.Element }
> = {
  "candidate-service": {
    description: "Candidate courses, webinars, podcasts & events",
    accent: "bg-purple-100 text-purple-700 border-purple-200",
    icon: <Users className="h-5 w-5 text-purple-600" />,
  },
  "candidate-verification": {
    description: "Candidate verification add-ons",
    accent: "bg-blue-100 text-blue-700 border-blue-200",
    icon: <ShieldCheck className="h-5 w-5 text-blue-600" />,
  },
  admin: {
    description: "Admin credit purchases and renewals",
    accent: "bg-slate-100 text-slate-700 border-slate-200",
    icon: <Building2 className="h-5 w-5 text-slate-600" />,
  },
};

type CategoryFilterKey = (typeof paymentCategoryFilters)[number]["key"];

const getStatusBadgeClass = (status: PaymentStatusKey) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-700 border-green-300";
    case "pending":
      return "bg-orange-100 text-orange-700 border-orange-300";
    case "failed":
      return "bg-red-100 text-red-700 border-red-300";
    case "refunded":
      return "bg-rose-100 text-rose-700 border-rose-300";
    case "processing":
    default:
      return "bg-indigo-100 text-indigo-700 border-indigo-300";
  }
};

const getCategoryBadgeClass = (categoryKey: string) => {
  if (categoryKey in CATEGORY_CONFIG) {
    return CATEGORY_CONFIG[categoryKey as keyof typeof CATEGORY_CONFIG].accent;
  }
  if (categoryKey === "verification") {
    return "bg-blue-100 text-blue-700 border-blue-200";
  }
  if (categoryKey === "admin") {
    return "bg-slate-100 text-slate-700 border-slate-200";
  }
  return "bg-gray-100 text-gray-700 border-gray-200";
};

const getSourceBadgeClass = (source: PaymentSource) => SOURCE_CONFIG[source].accent;

const formatDate = (date: string) => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export function PaymentsView() {
  const [activeTab, setActiveTab] = useState<"prices" | "details">("prices");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilterKey>("ALL");
  const [sourceFilter, setSourceFilter] = useState<"all" | PaymentSource>("all");
  const [statusFilter, setStatusFilter] = useState<PaymentStatusKey | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const payments = useMemo(() => collectPaymentRecords(), []);
  const paymentStats = useMemo(() => computePaymentStats(payments), [payments]);
  const statusOptions = useMemo(() => collectPaymentStatuses(payments), [payments]);
  const recentPayments = useMemo(() => payments.slice(0, 5), [payments]);

  const handleDownloadPayment = (payment: PaymentRecord) => {
    const csvContent = [
      ["Transaction ID", payment.transactionId],
      ["Source", payment.sourceLabel],
      ["Category", payment.categoryLabel],
      ["Item", payment.contentTitle],
      ["Payer Name", payment.payerName],
      ["Payer Email", payment.payerEmail ?? "—"],
      ["Payer Identifier", payment.payerIdentifier ?? "—"],
      ["Amount", payment.amount.toString()],
      ["Status", payment.statusLabel],
      ["Payment Method", payment.paymentMethod],
      ["Date", payment.date],
      ["Time", payment.time ?? "—"],
    ]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${payment.transactionId}-payment.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getFilteredPayments = () => {
    let filtered = [...payments];
    const normalizedQuery = searchQuery.trim().toLowerCase();

    if (normalizedQuery) {
      filtered = filtered.filter((payment) => {
        const haystack = [
          payment.payerName,
          payment.payerEmail,
          payment.payerIdentifier,
          payment.contentTitle,
          payment.transactionId,
          payment.sourceLabel,
          payment.categoryLabel,
        ]
          .filter(Boolean)
          .map((value) => String(value).toLowerCase());
        return haystack.some((value) => value.includes(normalizedQuery));
      });
    }

    if (sourceFilter !== "all") {
      filtered = filtered.filter((payment) => payment.source === sourceFilter);
    }

    if (categoryFilter !== "ALL") {
      filtered = filtered.filter((payment) => payment.categoryKey === categoryFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((payment) => payment.status === statusFilter);
    }

    if (dateFrom || dateTo) {
      filtered = filtered.filter((payment) => {
        const paymentDate = new Date(payment.date);
        if (Number.isNaN(paymentDate.getTime())) return true;
        if (dateFrom && paymentDate < new Date(dateFrom)) return false;
        if (dateTo && paymentDate > new Date(dateTo)) return false;
        return true;
      });
    }

    return filtered;
  };

  const filteredPayments = getFilteredPayments();

  const renderRevenueOverview = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Card className="border border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                Overall Revenue
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                ₹{paymentStats.overall.amount.toLocaleString()}
              </p>
              <p className="text-[11px] text-gray-500 mt-1">
                {paymentStats.overall.count} total payments
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      {Object.entries(paymentStats.bySource).map(([key, stat]) => {
        const sourceKey = key as PaymentSource;
        const config = SOURCE_CONFIG[sourceKey];
        return (
          <Card key={sourceKey} className="border border-gray-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                    {stat.label}
                  </p>
                  <p className="text-xl font-bold text-gray-900 mt-2">
                    ₹{stat.amount.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">{stat.count} transactions</p>
                  <p className="text-[10px] text-gray-400 mt-2">{config.description}</p>
                </div>
                <div
                  className={`h-10 w-10 rounded-full border flex items-center justify-center ${config.accent}`}
                >
                  {config.icon}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const renderServiceBreakdown = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {(
        Object.entries(CATEGORY_CONFIG) as Array<
          [keyof typeof CATEGORY_CONFIG, (typeof CATEGORY_CONFIG)[keyof typeof CATEGORY_CONFIG]]
        >
      ).map(([key, config]) => {
        const stat = paymentStats.candidateServiceByType[key];
        return (
          <Card key={key} className="border border-gray-200 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                    {config.label}
                  </p>
                  <p className="text-xl font-bold text-gray-900 mt-2">
                    ₹{stat.amount.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">{stat.count} purchases</p>
                  <p className="text-[10px] text-gray-400 mt-2">{config.description}</p>
                </div>
                <div
                  className={`h-10 w-10 rounded-full border flex items-center justify-center ${config.accent}`}
                >
                  {config.icon}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const renderRecentPayments = () => (
    <Card className="border border-gray-200 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-gray-900">
          Recent Payment History
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-gray-100">
          {recentPayments.map((payment) => (
            <div
              key={`recent-${payment.id}`}
              className="px-4 py-3 flex items-center justify-between hover:bg-purple-50/40 transition-colors"
            >
              <div>
                <p className="text-xs font-semibold text-gray-900">{payment.payerName}</p>
                <p className="text-[11px] text-gray-600">{payment.contentTitle}</p>
                <p className="text-[10px] text-gray-500">
                  {payment.sourceLabel} • {payment.categoryLabel}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-gray-900">
                  ₹{payment.amount.toLocaleString()}
                </p>
                <p className="text-[10px] text-gray-500">
                  {formatDate(payment.date)}
                  {payment.time ? ` · ${payment.time}` : ""}
                </p>
              </div>
            </div>
          ))}
          {recentPayments.length === 0 && (
            <div className="px-4 py-6 text-center text-xs text-gray-500">No recent payments</div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h1 className="text-lg font-bold text-gray-900">Payments</h1>
        <p className="text-[10px] text-gray-600 font-medium mt-1">
          Manage prices, revenue, and payment trails across the platform
        </p>
      </div>

      <Card className="border border-gray-200 shadow-md">
        <div className="border-b border-gray-200 relative">
          <div className="flex items-center gap-6 px-6 py-4 overflow-x-auto">
            <button
              onClick={() => setActiveTab("prices")}
              className={`relative text-xs font-medium whitespace-nowrap transition-colors pb-2 ${
                activeTab === "prices"
                  ? "text-gray-900 font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              PRICES
              {activeTab === "prices" && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-purple-600" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("details")}
              className={`relative text-xs font-medium whitespace-nowrap transition-colors pb-2 ${
                activeTab === "details"
                  ? "text-gray-900 font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              PAYMENT DETAILS
              {activeTab === "details" && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-purple-600" />
              )}
            </button>
          </div>
          <div className="h-[1px] bg-purple-200" />
        </div>

        <CardContent className="p-6">
          {activeTab === "prices" && (
            <div className="space-y-4">
              {renderRevenueOverview()}
              {renderServiceBreakdown()}
              {renderRecentPayments()}
            </div>
          )}

          {activeTab === "details" && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search payments by user, company, or reference..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <Select
                  value={sourceFilter}
                  onValueChange={(value) => setSourceFilter(value as typeof sourceFilter)}
                >
                  <SelectTrigger className="h-9 w-[180px] text-xs border border-gray-300 rounded-lg">
                    <SelectValue placeholder="All Sources" />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    {paymentSourceFilters.map((option) => (
                      <SelectItem key={option.key} value={option.key} className="text-xs">
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-2 flex-wrap">
                  {paymentCategoryFilters.map((category) => (
                    <button
                      key={category.key}
                      onClick={() => setCategoryFilter(category.key)}
                      className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
                        categoryFilter === category.key
                          ? "bg-purple-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {category.label}
                    </button>
                  ))}
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      aria-label="Advanced Filter"
                      className="flex items-center justify-center h-9 w-9 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-gray-600" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="p-0 bg-transparent border-0 shadow-none"
                    align="end"
                  >
                    <div className="w-60 bg-white border border-gray-300 rounded-lg p-3 space-y-3 shadow-lg">
                      <div>
                        <p className="text-[10px] font-semibold text-gray-600 mb-1.5">Status</p>
                        <Select
                          value={statusFilter}
                          onValueChange={(value) =>
                            setStatusFilter(value as PaymentStatusKey | "all")
                          }
                        >
                          <SelectTrigger className="h-8 w-full text-xs px-2 py-1 border border-gray-300 rounded-md">
                            <SelectValue placeholder="All Status" />
                          </SelectTrigger>
                          <SelectContent className="text-xs p-1">
                            <SelectItem value="all" className="text-xs py-1.5 px-2">
                              All Status
                            </SelectItem>
                            {statusOptions.map((option) => (
                              <SelectItem
                                key={option.key}
                                value={option.key}
                                className="text-xs py-1.5 px-2"
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-[10px] font-semibold text-gray-600 mb-1.5">Date From</p>
                          <Input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="h-8 text-xs px-2 py-1 border border-gray-300 rounded-md"
                          />
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold text-gray-600 mb-1.5">Date To</p>
                          <Input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="h-8 text-xs px-2 py-1 border border-gray-300 rounded-md"
                          />
                        </div>
                      </div>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Transaction
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Payer
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Source
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Category
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Item
                      </th>
                      <th className="px-4 py-3 text-right text-[10px] font-bold text-gray-700">
                        Amount
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Payment Method
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Date & Time
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredPayments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300"
                      >
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">
                          <div>{payment.transactionId}</div>
                          <p className="text-[10px] text-gray-500">
                            {payment.contentSubtitle ?? payment.sourceLabel}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-gray-900">{payment.payerName}</p>
                            {payment.payerEmail && (
                              <p className="text-[10px] text-gray-600">{payment.payerEmail}</p>
                            )}
                            {payment.payerIdentifier && (
                              <p className="text-[10px] text-gray-400">ID: {payment.payerIdentifier}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <Badge
                            className={`text-[10px] px-2 py-0.5 border ${getSourceBadgeClass(
                              payment.source
                            )}`}
                          >
                            {payment.sourceLabel}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-2 py-0.5 border ${getCategoryBadgeClass(
                              payment.categoryKey
                            )}`}
                          >
                            {payment.categoryLabel}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{payment.contentTitle}</td>
                        <td className="px-4 py-4 text-right text-xs font-semibold text-gray-900">
                          ₹{payment.amount.toLocaleString()}
                        </td>
                        <td className="px-4 py-4">
                          <Badge
                            className={`text-[10px] px-2 py-0.5 border ${getStatusBadgeClass(
                              payment.status
                            )}`}
                          >
                            {payment.statusLabel}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{payment.paymentMethod}</td>
                        <td className="px-4 py-4 text-xs text-gray-600">
                          {formatDate(payment.date)}
                          {payment.time && (
                            <>
                              <br />
                              <span className="text-[10px]">{payment.time}</span>
                            </>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 border-gray-300 hover:bg-purple-50"
                            onClick={() => handleDownloadPayment(payment)}
                            aria-label={`Download payment history for ${payment.payerName}`}
                          >
                            <Download className="h-4 w-4 text-gray-700" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredPayments.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-sm text-gray-500">
                    No payments found for the selected filters.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

