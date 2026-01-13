import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowLeft,
  Users,
  Download,
  Clock,
  Briefcase,
  MapPin,
  Link as LinkIcon,
  FileText,
  Star,
  Target,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import {
  candidateVisibilityOptions,
  JobDetails,
  JobCandidate,
} from "@/features/jobs/components/JobsApplicationsView";
import { fetchJobById } from "../features/jobs/store/api/jobsAPI.js";
import { useQuery } from "@tanstack/react-query";

interface LocationState {
  job?: JobDetails;
  showCandidates?: boolean;
}

const formatExperienceRange = (min: string, max: string) => {
  if (!min && !max) return "Not specified";
  if (!min) return `Up to ${max} years`;
  if (!max) return `${min}+ years`;
  return `${min} - ${max} years`;
};

const formatSalaryRange = (min: string, max: string) => {
  if (!min && !max) return "Discuss during interview";
  if (!min) return `Up to ₹${max} LPA`;
  if (!max) return `₹${min} LPA onwards`;
  return `₹${min} - ₹${max} LPA`;
};

const toList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const getScoreBadgeClass = (score: number) => {
  if (score >= 85) {
    return "bg-green-100 text-green-700 border-green-300";
  }
  if (score >= 70) {
    return "bg-blue-100 text-blue-700 border-blue-300";
  }
  if (score >= 55) {
    return "bg-amber-100 text-amber-700 border-amber-300";
  }
  return "bg-red-100 text-red-700 border-red-300";
};

const getCandidateStatusBadgeClass = (status: string) => {
  const normalized = status.toLowerCase();
  if (normalized.includes("select") || normalized.includes("offer")) {
    return "bg-emerald-100 text-emerald-700 border-emerald-200";
  }
  if (normalized.includes("shortlist") || normalized.includes("review")) {
    return "bg-blue-100 text-blue-700 border-blue-200";
  }
  if (normalized.includes("hold")) {
    return "bg-amber-100 text-amber-700 border-amber-200";
  }
  if (normalized.includes("reject")) {
    return "bg-rose-100 text-rose-700 border-rose-200";
  }
  return "bg-gray-100 text-gray-600 border-gray-300";
};

const handleDownloadJobCandidates = (job: JobDetails) => {
  if (!job.candidates.length) return;

  const safeValue = (value: unknown) =>
    `"${String(value ?? "")
      .replace(/"/g, '""')
      .trim()}"`;

  const headers = [
    "Candidate ID",
    "Name",
    "Email",
    "Phone",
    "Applied On",
    "Stage",
    "Status",
    "Next Status",
    "Resume Score",
    "Job Fit",
    "Status Notes",
  ];

  const rows = job.candidates.map((candidate) => [
    candidate.candidateId,
    candidate.name,
    candidate.email,
    candidate.phone,
    candidate.appliedOn,
    candidate.stage,
    candidate.status,
    candidate.nextStatus ?? "",
    candidate.resume?.score != null ? `${candidate.resume.score}%` : "NA",
    candidate.jobFit?.matchPercentage != null ? `${candidate.jobFit.matchPercentage}%` : "NA",
    Object.entries(candidate.statusNotes ?? {})
      .map(([statusKey, note]) => `${statusKey}: ${note}`)
      .join(" | "),
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(safeValue).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const fileNameSlug =
    (job.title || "job")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "job";

  link.href = url;
  link.download = `${fileNameSlug}-candidates.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const candidateStatusOptions = [
  "Next Round",
  "Shortlisted",
  "Offer",
  "Hired",
  "Rejected",
  "On Hold",
];

const NO_CHANGE_STATUS = "no-change";

const cloneJob = (job: JobDetails): JobDetails => ({
  ...job,
  visibleFields: { ...job.visibleFields },
  candidates: job.candidates.map((candidate) => ({
    ...candidate,
    statusNotes: { ...(candidate.statusNotes ?? {}) },
  })),
});

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const locationState = (useLocation().state as LocationState) || {};

  // Fetch job from API
  const { data: jobData, isLoading: isLoadingJob } = useQuery({
    queryKey: ['job', id],
    queryFn: () => fetchJobById(id!),
    enabled: !!id,
    refetchOnWindowFocus: false,
  });

  const [jobState, setJobState] = useState<JobDetails | null>(
    locationState.job ? cloneJob(locationState.job) : null
  );
  const [showCandidates, setShowCandidates] = useState<boolean>(locationState.showCandidates ?? false);
  const [selectedCandidate, setSelectedCandidate] = useState<JobCandidate | null>(null);
  const [isCandidateDialogOpen, setIsCandidateDialogOpen] = useState(false);

  // Update job state when API data is loaded
  // getJobById already includes candidates, so we use them directly
  useEffect(() => {
    if (jobData) {
      // jobData already includes candidates from the backend
      setJobState(jobData);
    } else if (locationState.job) {
      setJobState(cloneJob(locationState.job));
    }
  }, [jobData, locationState.job]);

  useEffect(() => {
    if (locationState.showCandidates) {
      setShowCandidates(true);
    }
  }, [locationState.showCandidates]);

  const candidateResumeInsight = useMemo(() => {
    if (!selectedCandidate?.resume?.score) {
      return { label: "Awaiting evaluation", tone: "text-gray-500" };
    }
    const score = selectedCandidate.resume.score;
    if (score >= 90) {
      return { label: "Excellent fit", tone: "text-emerald-600" };
    }
    if (score >= 75) {
      return { label: "Strong alignment", tone: "text-blue-600" };
    }
    if (score >= 60) {
      return { label: "Moderate match", tone: "text-amber-600" };
    }
    return { label: "Needs attention", tone: "text-red-600" };
  }, [selectedCandidate]);

  const job = jobState;

  if (!job) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-bold text-gray-900">Job Not Found</h1>
          <Button
            variant="outline"
            className="text-xs"
            onClick={() => navigate("/super-admin?view=jobs")}
          >
            Back to Jobs
          </Button>
        </div>
        <p className="text-xs text-gray-600">
          We couldn't locate the requested job. It may have been removed or you might not have access to it.
        </p>
      </div>
    );
  }

  const handleCandidateStatusChange = (candidateId: number, nextStatus: string) => {
    setJobState((prev) => {
      if (!prev) return prev;
      const normalizedValue = nextStatus === NO_CHANGE_STATUS ? "" : nextStatus;
      const updatedCandidates = prev.candidates.map((candidate) => {
        if (candidate.id !== candidateId) return candidate;
        const updatedStatusNotes = { ...(candidate.statusNotes ?? {}) };
        if (!normalizedValue) {
          return {
            ...candidate,
            nextStatus: undefined,
            statusNotes: updatedStatusNotes,
          };
        }
        if (updatedStatusNotes[normalizedValue] === undefined) {
          updatedStatusNotes[normalizedValue] = "";
        }
        return {
          ...candidate,
          nextStatus: normalizedValue,
          statusNotes: updatedStatusNotes,
        };
      });
      const updatedJob = { ...prev, candidates: updatedCandidates };
      const latest = updatedCandidates.find((candidate) => candidate.id === candidateId) ?? null;
      setSelectedCandidate((current) => (current?.id === candidateId ? latest : current));
      return updatedJob;
    });
  };

  const handleCandidateCommentChange = (candidateId: number, statusKey: string, comment: string) => {
    setJobState((prev) => {
      if (!prev) return prev;
      const updatedCandidates = prev.candidates.map((candidate) => {
        if (candidate.id !== candidateId) return candidate;
        const statusNotes = { ...(candidate.statusNotes ?? {}) };
        statusNotes[statusKey] = comment;
        return {
          ...candidate,
          statusNotes,
        };
      });
      const updatedJob = { ...prev, candidates: updatedCandidates };
      const latest = updatedCandidates.find((candidate) => candidate.id === candidateId) ?? null;
      setSelectedCandidate((current) => (current?.id === candidateId ? latest : current));
      return updatedJob;
    });
  };

  const handleOpenCandidateDetail = (candidate: JobCandidate) => {
    setSelectedCandidate(candidate);
    setIsCandidateDialogOpen(true);
  };

  return (
    <div className="space-y-3 animate-fade-in">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/super-admin?view=jobs")}
          className="text-xs h-7 px-2"
        >
          <ArrowLeft className="h-3 w-3 mr-1" />
          Back to Jobs
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowCandidates((prev) => !prev)}
            className={`text-xs h-7 px-3 border-purple-200 ${
              showCandidates
                ? "bg-purple-600 text-white border-purple-600 hover:bg-purple-600/90"
                : "text-purple-700 bg-purple-50 hover:bg-purple-100"
            }`}
          >
            <Users className="h-3 w-3 mr-1" />
            {showCandidates ? "Hide Candidates" : `Candidates (${job.candidates.length})`}
          </Button>
          <Button
            variant="outline"
            disabled={!job.candidates.length}
            onClick={() => handleDownloadJobCandidates(job)}
            className={`text-xs h-7 px-3 border-purple-200 ${
              job.candidates.length
                ? "text-purple-700 bg-purple-50 hover:bg-purple-100"
                : "text-gray-400 bg-gray-100 cursor-not-allowed"
            }`}
          >
            <Download className="h-3 w-3 mr-1" />
            Download CSV
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-300 p-3 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={`text-[10px] px-2 py-0.5 ${
                  job.showToCandidates
                    ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                    : "bg-amber-100 text-amber-700 border-amber-200"
                }`}
              >
                {job.showToCandidates ? "Visible to Candidates" : "Currently Hidden"}
              </Badge>
              <Badge className={`text-[10px] px-2 py-0.5 ${getCandidateStatusBadgeClass(job.jobStatus)}`}>
                {job.jobStatus}
              </Badge>
              <Badge
                className={`text-[10px] px-2 py-0.5 ${
                  job.priority === "P1"
                    ? "bg-red-100 text-red-700 border-red-300"
                    : job.priority === "P2"
                    ? "bg-orange-100 text-orange-700 border-orange-300"
                    : "bg-sky-100 text-sky-700 border-sky-300"
                }`}
              >
                Priority {job.priority}
              </Badge>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                {job.category || "General"}
              </Badge>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                {job.jobType}
              </Badge>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                {job.workMode}
              </Badge>
            </div>
            <h1 className="text-sm font-bold text-gray-900">{job.title}</h1>
            <p className="text-[10px] text-gray-600 max-w-3xl">{job.description}</p>
            <div className="flex flex-wrap items-center gap-3 text-[10px] text-gray-600">
              <div className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                <span>{job.location || "Location TBD"}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>{formatExperienceRange(job.experienceMin, job.experienceMax)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                <span>{job.openings || "1"} openings</span>
              </div>
              <div className="flex items-center gap-1">
                <LinkIcon className="h-3 w-3" />
                <span>{job.applyMethod === "external" ? "External Apply" : "Internal Apply"}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-gray-500">
              <span>Company:</span>
              <span className="font-medium text-gray-900">{job.company || "—"}</span>
              <span className="mx-1">•</span>
              <span>Posted {job.postedAt || "—"}</span>
            </div>
          </div>

          <div className="min-w-[220px] space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-[10px] text-gray-700">
            <div className="text-base font-bold text-gray-900">
              {formatSalaryRange(job.ctcMin, job.ctcMax)}
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">SPOC:</span>
              <span className="font-medium text-gray-900">{job.managerName || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Email:</span>
              <span className="font-medium text-gray-900">{job.spocEmail || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Phone:</span>
              <span className="font-medium text-gray-900">{job.spocPhone || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Applications:</span>
              <span className="font-medium text-gray-900">{job.applications}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Views:</span>
              <span className="font-medium text-gray-900">{job.views}</span>
            </div>
            {job.applicationLink && job.applyMethod === "external" ? (
              <div className="pt-1 text-right">
                <a
                  href={job.applicationLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-purple-600 hover:underline"
                >
                  Open external posting
                </a>
              </div>
            ) : null}
          </div>
        </div>

        {!showCandidates && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div>
                <h2 className="text-xs font-bold text-gray-900 mb-2">Key Skills & Must Haves</h2>
                <div className="flex flex-wrap gap-1.5">
                  {toList(job.skills).length ? (
                    toList(job.skills).map((skill) => (
                      <Badge key={skill} variant="outline" className="text-[10px] px-2 py-0.5">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-[10px] text-gray-500">No skills listed.</span>
                  )}
                </div>
              </div>

              {toList(job.benefits).length ? (
                <div>
                  <Separator className="my-2" />
                  <h2 className="text-xs font-bold text-gray-900 mb-2">Benefits & Perks</h2>
                  <ul className="space-y-1 text-[10px] text-gray-700">
                    {toList(job.benefits).map((benefit) => (
                      <li key={benefit} className="flex items-start gap-1.5">
                        <span className="text-purple-600 mt-0.5">•</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {toList(job.tags).length ? (
                <div>
                  <Separator className="my-2" />
                  <h2 className="text-xs font-bold text-gray-900 mb-2">Tags</h2>
                  <div className="flex flex-wrap gap-1">
                    {toList(job.tags).map((tag) => (
                      <Badge key={tag} className="bg-gray-100 text-gray-700 border-gray-200 text-[10px] px-2 py-0.5">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              <Separator className="my-2" />

              <div className="grid gap-2 md:grid-cols-2 text-[10px] text-gray-700">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Application Deadline</span>
                  <span className="font-medium text-gray-900">{job.deadline || "Not set"}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Requirement Category</span>
                  <span className="font-medium text-gray-900">{job.requirementCategory || "Not specified"}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Customer Reference</span>
                  <span className="font-medium text-gray-900">{job.customerReferenceId || "—"}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500">Publish Platforms</span>
                  <span className="font-medium text-gray-900">{job.publishPlatforms || "—"}</span>
                </div>
                {job.remarks ? (
                  <div className="md:col-span-2">
                    <span className="text-gray-500">Internal Remarks</span>
                    <p className="mt-1 text-[10px] text-gray-600 whitespace-pre-wrap">{job.remarks}</p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-1 space-y-3">
              <div className="rounded-lg border border-dashed border-purple-200 bg-purple-50/40 p-3 text-[10px] text-gray-700">
                <h3 className="text-xs font-semibold text-gray-900 mb-2">Candidate Visibility</h3>
                <p className="text-[10px] text-gray-600 mb-3">
                  Configure which job details appear on the candidate portal. Hidden fields stay internal only.
                </p>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span>Visible fields</span>
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                      {candidateVisibilityOptions.filter((option) => job.visibleFields[option.key]).length}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {candidateVisibilityOptions
                      .filter((option) => job.visibleFields[option.key])
                      .map((option) => (
                        <Badge
                          key={option.key}
                          className="bg-white text-gray-700 border-gray-200 text-[10px] px-2 py-0.5"
                        >
                          {option.label}
                        </Badge>
                      ))}
                    {!candidateVisibilityOptions.some((option) => job.visibleFields[option.key]) && (
                      <span className="text-[10px] text-gray-500">No fields selected.</span>
                    )}
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span>Hidden fields</span>
                    <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                      {candidateVisibilityOptions.filter((option) => !job.visibleFields[option.key]).length}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {candidateVisibilityOptions
                      .filter((option) => !job.visibleFields[option.key])
                      .map((option) => (
                        <Badge
                          key={option.key}
                          className="bg-purple-100 text-purple-700 border-purple-200 text-[10px] px-2 py-0.5"
                        >
                          {option.label}
                        </Badge>
                      ))}
                    {candidateVisibilityOptions.every((option) => job.visibleFields[option.key]) && (
                      <span className="text-[10px] text-gray-500">All fields visible to candidates.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {showCandidates && (
          <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-gray-900">Job Candidates</h3>
                <p className="text-[10px] text-gray-600 mt-1">
                  Manage candidate progress, share feedback, and coordinate next steps for this requirement.
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                Total: {job.candidates.length}
              </Badge>
            </div>
            <div className="overflow-x-auto -mx-3">
              <Table className="w-full">
                <TableHeader>
                  <TableRow className="bg-purple-50">
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap">
                      Candidate ID
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap">
                      Candidate
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap">
                      Email
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap">
                      Phone
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap">
                      Applied On
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap text-right">
                      Resume Score
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap text-right">
                      Job Fit
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap">
                      Next Step
                    </TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 px-4 py-2 whitespace-nowrap text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {job.candidates.map((candidate) => {
                    const currentNextStatus = candidate.nextStatus ?? "";
                    const isExternal = job.applyMethod === "external";
                    const requiresFeedback = Boolean(currentNextStatus);
                    const selectValue = currentNextStatus || NO_CHANGE_STATUS;
                    const commentValue = currentNextStatus
                      ? (candidate.statusNotes?.[currentNextStatus] ?? "")
                      : "";
                    const hasExistingNotes = Object.keys(candidate.statusNotes ?? {}).length > 0;
                    const previousNotesEntries = Object.entries(candidate.statusNotes ?? {}).filter(
                      ([statusKey]) => statusKey !== currentNextStatus
                    );
                    return (
                      <TableRow key={candidate.id} className="hover:bg-gray-50">
                        <TableCell className="px-4 py-2 text-[10px] font-medium text-gray-900 whitespace-nowrap">
                          {candidate.candidateId}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-xs font-semibold text-gray-900 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{candidate.name}</span>
                            <Badge className={`text-[9px] px-2 py-[2px] ${getCandidateStatusBadgeClass(candidate.status)}`}>
                              {candidate.status}
                            </Badge>
                            {candidate.nextStatus && (
                              <Badge
                                variant="outline"
                                className="text-[9px] px-2 py-[2px] border-purple-300 text-purple-600"
                              >
                                Next: {candidate.nextStatus}
                              </Badge>
                            )}
                          </div>
                          <div className="text-[10px] text-gray-500">Stage: {candidate.stage}</div>
                        </TableCell>
                        <TableCell className="px-4 py-2 text-[10px] text-gray-600 whitespace-nowrap">
                          {candidate.email}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-[10px] text-gray-600 whitespace-nowrap">
                          {candidate.phone}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-[10px] text-gray-600 whitespace-nowrap">
                          {candidate.appliedOn}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-right">
                          {candidate.resume?.score != null ? (
                            <Badge className={`text-[10px] px-2 py-0.5 ${getScoreBadgeClass(candidate.resume.score)}`}>
                              {candidate.resume.score}%
                            </Badge>
                          ) : (
                            <span className="text-[10px] text-gray-400">NA</span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-right">
                          {candidate.jobFit?.matchPercentage != null ? (
                            <span className="text-[10px] font-semibold text-gray-700">
                              {candidate.jobFit.matchPercentage}%
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-400">NA</span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-[10px] text-gray-700">
                          {isExternal ? (
                            <span className="text-[10px] text-gray-500">
                              Managed externally. Contact the company for updates.
                            </span>
                          ) : (
                            <div className="space-y-2">
                              <Select
                                value={selectValue}
                                onValueChange={(value) => handleCandidateStatusChange(candidate.id, value)}
                                disabled={isExternal}
                              >
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue placeholder="Select next status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={NO_CHANGE_STATUS} className="text-xs">
                                    No change
                                  </SelectItem>
                                  {candidateStatusOptions.map((option) => (
                                    <SelectItem key={option} value={option} className="text-xs">
                                      {option}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {requiresFeedback && (
                                <div className="space-y-2">
                                  <Textarea
                                    rows={2}
                                    className="text-xs"
                                    placeholder={`Add notes for ${currentNextStatus}`}
                                    value={commentValue}
                                    onChange={(event) =>
                                      handleCandidateCommentChange(
                                        candidate.id,
                                        currentNextStatus,
                                        event.target.value
                                      )
                                    }
                                  />
                                  {previousNotesEntries.length > 0 && (
                                    <div className="rounded border border-gray-200 bg-gray-50 p-2 text-[10px] text-gray-600 space-y-1">
                                      <div className="font-semibold text-gray-700">Previous notes</div>
                                      {previousNotesEntries.map(([statusKey, note]) => (
                                        <div key={statusKey}>
                                          <span className="font-semibold text-gray-700">{statusKey}:</span>{" "}
                                          <span>{note || "—"}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                              {!requiresFeedback && hasExistingNotes && (
                                <div className="rounded border border-gray-200 bg-gray-50 p-2 text-[10px] text-gray-600 space-y-1">
                                  <div className="font-semibold text-gray-700">Saved notes</div>
                                  {Object.entries(candidate.statusNotes ?? {}).map(([statusKey, note]) => (
                                    <div key={statusKey}>
                                      <span className="font-semibold text-gray-700">{statusKey}:</span>{" "}
                                      <span>{note || "—"}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <div className="flex justify-end gap-2 flex-wrap">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs h-7 border-gray-300 hover:bg-gray-50"
                              onClick={() => handleOpenCandidateDetail(candidate)}
                            >
                              <FileText className="h-3 w-3 mr-1" />
                              View Profile
                            </Button>
                            {candidate.resume?.resumeLink && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-xs h-7 text-purple-700 hover:text-purple-600 hover:bg-purple-50"
                                onClick={() => {
                                  if (candidate.resume?.resumeLink && typeof window !== "undefined") {
                                    window.open(candidate.resume.resumeLink, "_blank");
                                  }
                                }}
                              >
                                <Download className="h-3 w-3 mr-1" />
                                Resume
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {!job.candidates.length && (
                    <TableRow>
                      <TableCell colSpan={9} className="px-4 py-6 text-center text-xs text-gray-500">
                        No candidates submitted yet for this job.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>

      <Dialog
        open={isCandidateDialogOpen}
        onOpenChange={(open) => {
          setIsCandidateDialogOpen(open);
          if (!open) {
            setSelectedCandidate(null);
          }
        }}
      >
        <DialogContent className="max-w-4xl">
          {selectedCandidate && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center justify-between gap-3 text-base font-semibold text-gray-900">
                  <span>Candidate Snapshot — {selectedCandidate.name}</span>
                  <Badge className={`text-xs px-2 py-0.5 ${getCandidateStatusBadgeClass(selectedCandidate.status)}`}>
                    {selectedCandidate.status}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                  <span>
                    Candidate ID: <strong className="text-gray-700">{selectedCandidate.candidateId}</strong>
                  </span>
                  <span>•</span>
                  <span>{selectedCandidate.email}</span>
                  <span>•</span>
                  <span>{selectedCandidate.phone}</span>
                  <span>•</span>
                  <span>Applied on {selectedCandidate.appliedOn}</span>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-gray-700 flex items-center gap-2">
                        <Star className="h-3 w-3 text-amber-500" />
                        Resume Score
                      </span>
                      <Badge className="text-[10px] px-2 py-0.5 bg-purple-600 text-white">
                        {selectedCandidate.resume?.score ?? "NA"}%
                      </Badge>
                    </div>
                    <p className={`mt-2 text-xs font-semibold ${candidateResumeInsight.tone}`}>
                      {candidateResumeInsight.label}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-500">
                      Evaluated on {selectedCandidate.resume?.evaluatedOn || "—"}
                    </p>
                  </div>

                  <div className="rounded-lg border border-gray-200 p-3">
                    <span className="text-[11px] font-semibold text-gray-700 flex items-center gap-2">
                      <Target className="h-3 w-3 text-blue-500" />
                      Job Fit
                    </span>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                      {selectedCandidate.jobFit?.matchPercentage ?? "NA"}%
                    </p>
                    <p className="text-[11px] text-gray-500">
                      Target Role: {selectedCandidate.resume?.expectedRole || "—"}
                    </p>
                  </div>

                  <div className="rounded-lg border border-gray-200 p-3">
                    <span className="text-[11px] font-semibold text-gray-700">Experience Snapshot</span>
                    <p className="mt-2 text-xs text-gray-600">
                      {selectedCandidate.resume?.summary || "No summary provided"}
                    </p>
                    <div className="mt-2 space-y-1 text-[11px] text-gray-500">
                      <p>
                        <strong className="text-gray-700">Current Role:</strong> {selectedCandidate.resume?.currentRole || "—"}
                      </p>
                      <p>
                        <strong className="text-gray-700">Total Experience:</strong> {selectedCandidate.resume?.totalExperience || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 p-3">
                  <span className="text-[11px] font-semibold text-gray-700">Next Step & Feedback</span>
                  <div className="mt-2 text-xs text-gray-600 space-y-1">
                    <p>
                      Next status: <strong className="text-gray-900">{selectedCandidate.nextStatus || "Not chosen"}</strong>
                    </p>
                    {selectedCandidate.nextStatus && (
                      <p className="text-[11px] text-gray-500">
                        Notes: {selectedCandidate.statusNotes?.[selectedCandidate.nextStatus] || "—"}
                      </p>
                    )}
                    {Object.entries(selectedCandidate.statusNotes ?? {})
                      .filter(([statusKey]) => statusKey !== selectedCandidate.nextStatus)
                      .map(([statusKey, note]) => (
                        <p key={statusKey} className="text-[11px] text-gray-500">
                          <strong className="text-gray-700">{statusKey}:</strong> {note || "—"}
                        </p>
                      ))}
                  </div>
                </div>

                <Separator />

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-gray-200 p-3">
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-gray-900">
                      <CheckCircle className="h-3 w-3 text-emerald-500" />
                      Matched Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedCandidate.resume?.matchedSkills?.length ? (
                        selectedCandidate.resume.matchedSkills.map((skill) => (
                          <Badge
                            key={skill}
                            className="bg-emerald-50 text-emerald-600 border-emerald-200 text-[10px] px-2 py-0.5"
                          >
                            {skill}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-[11px] text-gray-500">No skills recorded.</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-gray-200 p-3">
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-gray-900">
                      <XCircle className="h-3 w-3 text-rose-500" />
                      Skill Gaps
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedCandidate.resume?.missingSkills?.length ? (
                        selectedCandidate.resume.missingSkills.map((skill) => (
                          <Badge
                            key={skill}
                            variant="outline"
                            className="border-rose-300 text-rose-600 text-[10px] px-2 py-0.5"
                          >
                            {skill}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-[11px] text-gray-500">No gaps identified.</p>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-gray-200 p-3">
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-gray-900">
                      <Sparkles className="h-3 w-3 text-purple-500" />
                      Highlights
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-[11px] text-gray-600">
                      {selectedCandidate.jobFit?.highlightedExperiences?.length ? (
                        selectedCandidate.jobFit.highlightedExperiences.map((item, index) => (
                          <li key={index} className="flex gap-2">
                            <span className="text-purple-500">•</span>
                            <span>{item}</span>
                          </li>
                        ))
                      ) : (
                        <li>No highlights captured.</li>
                      )}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-gray-200 p-3">
                    <h3 className="flex items-center gap-2 text-xs font-semibold text-gray-900">
                      <AlertTriangle className="h-3 w-3 text-amber-500" />
                      Suggested Improvements
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-[11px] text-gray-600">
                      {selectedCandidate.jobFit?.improvements?.length ? (
                        selectedCandidate.jobFit.improvements.map((item, index) => (
                          <li key={index} className="flex gap-2">
                            <span className="text-amber-500">•</span>
                            <span>{item}</span>
                          </li>
                        ))
                      ) : (
                        <li>No improvement notes.</li>
                      )}
                    </ul>
                  </div>
                </div>

                {selectedCandidate.resume?.certifications?.length ? (
                  <div className="rounded-lg border border-gray-200 p-3">
                    <h3 className="text-xs font-semibold text-gray-900 mb-2">Certifications</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedCandidate.resume.certifications.map((cert) => (
                        <Badge
                          key={cert}
                          variant="outline"
                          className="text-[10px] px-2 py-0.5 border-blue-300 text-blue-600"
                        >
                          {cert}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="rounded-lg border border-gray-200 p-3">
                  <h3 className="text-xs font-semibold text-gray-900 mb-2">Verification Snapshot</h3>
                  <div className="grid gap-2 md:grid-cols-2">
                    {selectedCandidate.verificationSummary?.map((item) => (
                      <div key={item.category} className="rounded border border-gray-200 bg-white p-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-gray-800">{item.category}</span>
                          <Badge
                            className={`text-[10px] px-2 py-0.5 ${
                              item.status.toLowerCase() === "verified"
                                ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                : item.status.toLowerCase() === "submitted"
                                ? "bg-blue-100 text-blue-700 border-blue-200"
                                : "bg-amber-100 text-amber-700 border-amber-200"
                            }`}
                          >
                            {item.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-gray-600">{item.notes}</p>
                      </div>
                    ))}
                    {!selectedCandidate.verificationSummary?.length && (
                      <p className="text-[11px] text-gray-500">No verification data captured.</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[11px] text-gray-500">
                    Resume file: {selectedCandidate.resume?.resumeFileName || "Not uploaded"}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="text-xs h-8"
                      onClick={() => {
                        if (selectedCandidate.resume?.resumeLink && typeof window !== "undefined") {
                          window.open(selectedCandidate.resume.resumeLink, "_blank");
                        }
                      }}
                      disabled={!selectedCandidate.resume?.resumeLink}
                    >
                      <Download className="h-3 w-3 mr-2" />
                      Download Resume
                    </Button>
                    <Button
                      onClick={() => setIsCandidateDialogOpen(false)}
                      className="text-xs h-8 bg-purple-600 text-white hover:bg-purple-700"
                    >
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
