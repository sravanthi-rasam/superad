import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { fetchJobs, createJob, updateJob, deleteJob } from "../../store/api/jobsAPI.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Eye, Plus, Pencil, Link as LinkIcon, Users, Globe, Linkedin, Building2, BriefcaseBusiness } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ApplyMethod = "internal" | "external";

export type CandidateVisibility = {
  title: boolean;
  category: boolean;
  experience: boolean;
  openings: boolean;
  ctc: boolean;
  location: boolean;
  workMode: boolean;
  jobType: boolean;
  description: boolean;
  skills: boolean;
  deadline: boolean;
  priority: boolean;
  company: boolean;
  education: boolean;
  benefits: boolean;
  tags: boolean;
  workShift: boolean;
  noticePeriod: boolean;
  publishPlatforms: boolean;
};

export const candidateVisibilityOptions: Array<{
  key: keyof CandidateVisibility;
  label: string;
}> = [
  { key: "title", label: "Job Title" },
  { key: "category", label: "Role / Category" },
  { key: "experience", label: "Experience Range" },
  { key: "openings", label: "Number of Openings" },
  { key: "ctc", label: "Offered CTC" },
  { key: "location", label: "Work Location" },
  { key: "workMode", label: "Work Mode" },
  { key: "jobType", label: "Job Type" },
  { key: "description", label: "Job Description" },
  { key: "skills", label: "Skills Required" },
  { key: "deadline", label: "Application Deadline" },
  { key: "priority", label: "Priority Level" },
  { key: "company", label: "Company / Client" },
  { key: "education", label: "Education / Qualification" },
  { key: "benefits", label: "Benefits / Perks" },
  { key: "tags", label: "Tags" },
  { key: "workShift", label: "Work Shift" },
  { key: "noticePeriod", label: "Notice Period" },
  { key: "publishPlatforms", label: "Publish Platforms" },
];

const publishPlatformOptions: Array<{
  value: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}> = [
  { value: "Website", label: "Website", icon: Globe },
  { value: "LinkedIn", label: "LinkedIn", icon: Linkedin },
  { value: "Naukri", label: "Naukri", icon: Building2 },
  { value: "Indeed", label: "Indeed", icon: BriefcaseBusiness },
];

export interface JobCandidateResume {
  score?: number;
  evaluatedOn?: string;
  summary?: string;
  totalExperience?: string;
  currentRole?: string;
  expectedRole?: string;
  matchedSkills?: string[];
  missingSkills?: string[];
  resumeLink?: string;
  resumeFileName?: string;
  certifications?: string[];
}

export interface JobCandidateJobFit {
  matchPercentage?: number;
  highlightedExperiences?: string[];
  improvements?: string[];
}

export interface JobCandidateVerification {
  category: string;
  status: string;
  notes: string;
}

export interface JobCandidate {
  id: number;
  candidateId: string;
  name: string;
  email: string;
  phone: string;
  appliedOn: string;
  stage: string;
  status: string;
  resume?: JobCandidateResume;
  jobFit?: JobCandidateJobFit;
  verificationSummary?: JobCandidateVerification[];
  nextStatus?: string;
  statusNotes?: Record<string, string>;
}

export interface JobDetails {
  id: number;
  title: string;
  category: string;
  experienceMin: string;
  experienceMax: string;
  openings: string;
  ctcMin: string;
  ctcMax: string;
  location: string;
  workMode: string;
  jobType: string;
  description: string;
  skills: string;
  deadline: string;
  priority: string;
  company: string;
  education: string;
  benefits: string;
  tags: string;
  applyMethod: ApplyMethod;
  applicationLink: string;
  jobStatus: string;
  requirementCategory: string;
  customerReferenceId: string;
  managerName: string;
  spocEmail: string;
  spocPhone: string;
  remarks: string;
  workShift: string;
  noticePeriod: string;
  publishPlatforms: string;
  showToCandidates: boolean;
  visibleFields: CandidateVisibility;
  candidates: JobCandidate[];
  postedAt: string;
  views: number;
  applications: number;
}

const statusBadgeStyles: Record<string, string> = {
  Active: "bg-green-100 text-green-700 border-green-300",
  Hold: "bg-yellow-100 text-yellow-700 border-yellow-300",
  Inactive: "bg-gray-100 text-gray-600 border-gray-300",
  Draft: "bg-blue-100 text-blue-700 border-blue-300",
};

const priorityBadgeStyles: Record<string, string> = {
  P1: "bg-red-100 text-red-700 border-red-300",
  P2: "bg-orange-100 text-orange-700 border-orange-300",
  P3: "bg-sky-100 text-sky-700 border-sky-300",
};

const createEmptyJobFormValues = (): JobDetails => ({
  id: 0,
  title: "",
  category: "",
  experienceMin: "",
  experienceMax: "",
  openings: "",
  ctcMin: "",
  ctcMax: "",
  location: "",
  workMode: "Onsite",
  jobType: "Full-time",
  description: "",
  skills: "",
  deadline: "",
  priority: "P3",
  company: "",
  education: "",
  benefits: "",
  tags: "",
  applyMethod: "internal",
  applicationLink: "",
  jobStatus: "Active",
  requirementCategory: "New",
  customerReferenceId: "",
  managerName: "",
  spocEmail: "",
  spocPhone: "",
  remarks: "",
  workShift: "",
  noticePeriod: "",
  publishPlatforms: "",
  showToCandidates: true,
  visibleFields: {
    title: true,
    category: true,
    experience: true,
    openings: true,
    ctc: true,
    location: true,
    workMode: true,
    jobType: true,
    description: true,
    skills: true,
    deadline: true,
    priority: true,
    company: true,
    education: true,
    benefits: true,
    tags: true,
    workShift: true,
    noticePeriod: true,
    publishPlatforms: true,
  },
  candidates: [],
  postedAt: new Date().toISOString().split("T")[0],
  views: 0,
  applications: 0,
});

// Dummy data removed - using API instead
export const initialJobs: JobDetails[] = [];

export function JobsApplicationsView() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isJobFormOpen, setIsJobFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<number | string | null>(null);
  const [formValues, setFormValues] = useState<JobDetails>(createEmptyJobFormValues);

  // Fetch jobs from API
  const { data: jobsData = [], isLoading, error } = useQuery({
    queryKey: ['jobs'],
    queryFn: fetchJobs,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: false,
  });

  // Create job mutation
  const createJobMutation = useMutation({
    mutationFn: createJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      toast({
        title: "Success",
        description: "Job created successfully",
      });
      closeDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to create job",
        variant: "destructive",
      });
    },
  });

  // Update job mutation
  const updateJobMutation = useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: Partial<JobDetails> }) => updateJob(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      toast({
        title: "Success",
        description: "Job updated successfully",
      });
      closeDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update job",
        variant: "destructive",
      });
    },
  });

  // Delete job mutation
  const deleteJobMutation = useMutation({
    mutationFn: deleteJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      toast({
        title: "Success",
        description: "Job deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete job",
        variant: "destructive",
      });
    },
  });

  const filteredJobs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return jobsData;

    return jobsData.filter((job) =>
      [
        job.title,
        job.company,
        job.category,
        job.location,
        job.skills,
        job.tags,
        job.managerName,
        job.remarks,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [jobsData, searchTerm]);

  const closeDialog = () => {
    setIsJobFormOpen(false);
    setIsEditing(false);
    setSelectedJobId(null);
    setFormValues(createEmptyJobFormValues());
  };

  const handleOpenAddJob = () => {
    navigate('/super-admin/jobs/add');
  };

  const handleOpenEditJob = (job: JobDetails) => {
    navigate(`/super-admin/jobs/${job.id}/edit`);
  };

  const handleOpenViewJob = (job: JobDetails, showCandidates = false) => {
    navigate(`/super-admin/jobs/${job.id}`, { state: { job, showCandidates } });
  };

  const handleFormChange = <K extends keyof JobDetails>(key: K, value: JobDetails[K]) => {
    setFormValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleCandidateFieldVisibilityChange = (field: keyof CandidateVisibility, isVisible: boolean) => {
    setFormValues((prev) => ({
      ...prev,
      visibleFields: {
        ...prev.visibleFields,
        [field]: isVisible,
      },
    }));
  };

  const handleTogglePublishPlatform = (platform: string) => {
    const selected = formValues.publishPlatforms
      ? formValues.publishPlatforms.split(",").map((item) => item.trim()).filter(Boolean)
      : [];
    const exists = selected.includes(platform);
    const updated = exists
      ? selected.filter((item) => item !== platform)
      : [...selected, platform];

    handleFormChange("publishPlatforms", updated.join(","));
  };

  const selectedPlatforms = formValues.publishPlatforms
    ? formValues.publishPlatforms.split(",").map((item) => item.trim()).filter(Boolean)
    : [];

  const handleSubmitJob = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isEditing && selectedJobId !== null) {
      updateJobMutation.mutate({ id: selectedJobId, data: formValues });
    } else {
      createJobMutation.mutate(formValues);
    }
  };

  const handleToggleVisibility = async (id: number | string, nextValue: boolean) => {
    const job = jobsData.find(j => j.id === id);
    if (job) {
      updateJobMutation.mutate({ 
        id, 
        data: { ...job, showToCandidates: nextValue } 
      });
    }
  };

  const renderStatusBadgeClass = (status: string) => statusBadgeStyles[status] ?? statusBadgeStyles.Inactive;
  const renderPriorityBadgeClass = (priority: string) => priorityBadgeStyles[priority] ?? priorityBadgeStyles.P3;

  if (isLoading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Jobs & Applications</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">
            Create and manage job requirements, control visibility, and track applications in one place.
          </p>
        </div>
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-500">Loading jobs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Jobs & Applications</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">
            Create and manage job requirements, control visibility, and track applications in one place.
          </p>
        </div>
        <div className="flex items-center justify-center py-12">
          <p className="text-red-500">Failed to load jobs. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div>
        <h1 className="text-lg font-bold text-gray-900">Jobs & Applications</h1>
        <p className="text-[10px] text-gray-600 font-medium mt-1">
          Create and manage job requirements, control visibility, and track applications in one place.
        </p>
      </div>

          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search jobs..."
                    value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                    className="pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  />
                </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="text-xs h-8" onClick={handleOpenAddJob}>
                <Plus className="h-3.5 w-3.5 mr-2" />
                Add Job
              </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Title</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Experience</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Location</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Work Mode</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Priority</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Applications</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Views</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Visibility</th>
                  <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Hidden Fields</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Posted</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                {filteredJobs.map((job) => {
                  const hiddenFieldsCount = Object.values(job.visibleFields).filter((value) => !value).length;

                  return (
                    <tr
                      key={job.id}
                      className={`hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300 ${
                        job.showToCandidates ? "" : "opacity-75"
                      }`}
                    >
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">
                        <div className="flex flex-col gap-1">
                          <span>{job.title}</span>
                          <span className="text-[10px] font-medium text-gray-500">{job.company}</span>
                          {job.applyMethod === "external" && job.applicationLink ? (
                            <a
                              href={job.applicationLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center text-[10px] text-purple-600 hover:underline font-medium"
                            >
                              <LinkIcon className="mr-1 h-3 w-3" />
                              External application link
                            </a>
                          ) : null}
                        </div>
                        </td>
                      <td className="px-4 py-4 text-xs text-gray-700">
                        {job.experienceMin} - {job.experienceMax} yrs
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{job.location}</td>
                      <td className="px-4 py-4 text-xs text-gray-700">{job.workMode}</td>
                        <td className="px-4 py-4">
                        <Badge className={`text-[10px] px-2 py-0.5 ${renderStatusBadgeClass(job.jobStatus)}`}>
                          {job.jobStatus}
                        </Badge>
                      </td>
                        <td className="px-4 py-4">
                        <Badge className={`text-[10px] px-2 py-0.5 ${renderPriorityBadgeClass(job.priority)}`}>
                          {job.priority}
                        </Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{job.applications}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{job.views}</td>
                        <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={job.showToCandidates}
                            onCheckedChange={(checked) => handleToggleVisibility(job.id, checked)}
                            aria-label={`Toggle candidate visibility for ${job.title}`}
                          />
                          <span className="text-[10px] font-medium text-gray-600">
                            {job.showToCandidates ? "Shown" : "Hidden"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-700">
                        {hiddenFieldsCount > 0 ? `${hiddenFieldsCount} hidden` : "All visible"}
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-600">{job.postedAt}</td>
                        <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7 border-gray-300 hover:bg-gray-50"
                            onClick={() => handleOpenViewJob(job)}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs h-7 text-purple-700 hover:text-purple-600 hover:bg-purple-50"
                            onClick={() => handleOpenViewJob(job, true)}
                          >
                            <Users className="h-3 w-3 mr-1" />
                            Candidates
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="text-xs h-7 border border-gray-300"
                            onClick={() => handleOpenEditJob(job)}
                          >
                            <Pencil className="h-3 w-3 mr-1" />
                            Edit
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredJobs.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-6 text-center text-xs text-gray-500">
                      No job matches the current filter. Try adjusting your search.
                    </td>
                  </tr>
                )}
                </tbody>
              </table>
              </div>
            </CardContent>
          </Card>

      <Dialog
        open={isJobFormOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeDialog();
          } else {
            setIsJobFormOpen(true);
          }
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-gray-900">
              {isEditing ? "Edit Job Requirement" : "Add Job Requirement"}
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Fill in the mandatory job details and configure visibility for candidates.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-6" onSubmit={handleSubmitJob}>
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Basic Details</h3>
                <p className="text-[10px] text-gray-500 mt-1">
                  Everything listed here will be visible to candidates unless you mark the job as hidden.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Job Title *</Label>
                  <Input
                    required
                    placeholder="e.g., Software Developer"
                    value={formValues.title}
                    onChange={(event) => handleFormChange("title", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Job Category / Role *</Label>
                  <Input
                    required
                    placeholder="e.g., Engineering"
                    value={formValues.category}
                    onChange={(event) => handleFormChange("category", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Experience Range (Years) *</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      required
                      placeholder="Min"
                      value={formValues.experienceMin}
                      onChange={(event) => handleFormChange("experienceMin", event.target.value)}
                    />
                    <Input
                      required
                      placeholder="Max"
                      value={formValues.experienceMax}
                      onChange={(event) => handleFormChange("experienceMax", event.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Number of Openings *</Label>
                  <Input
                    required
                    placeholder="e.g., 3"
                    value={formValues.openings}
                    onChange={(event) => handleFormChange("openings", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Offered CTC (LPA)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Min"
                      value={formValues.ctcMin}
                      onChange={(event) => handleFormChange("ctcMin", event.target.value)}
                    />
                    <Input
                      placeholder="Max"
                      value={formValues.ctcMax}
                      onChange={(event) => handleFormChange("ctcMax", event.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Work Location *</Label>
                  <Input
                    required
                    placeholder="City / Location"
                    value={formValues.location}
                    onChange={(event) => handleFormChange("location", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Work Mode *</Label>
                  <Select value={formValues.workMode} onValueChange={(value) => handleFormChange("workMode", value)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Select work mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Onsite">Onsite</SelectItem>
                      <SelectItem value="Hybrid">Hybrid</SelectItem>
                      <SelectItem value="Remote">Remote</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Job Type *</Label>
                  <Select value={formValues.jobType} onValueChange={(value) => handleFormChange("jobType", value)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Select job type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-time">Full-time</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                      <SelectItem value="Internship">Internship</SelectItem>
                      <SelectItem value="Part-time">Part-time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Application Deadline *</Label>
                  <Input
                    required
                    type="date"
                    value={formValues.deadline}
                    onChange={(event) => handleFormChange("deadline", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Priority Level *</Label>
                  <Select value={formValues.priority} onValueChange={(value) => handleFormChange("priority", value)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="P1">P1 - Urgent</SelectItem>
                      <SelectItem value="P2">P2 - Medium</SelectItem>
                      <SelectItem value="P3">P3 - Normal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Company / Client *</Label>
                  <Input
                    required
                    placeholder="Client name"
                    value={formValues.company}
                    onChange={(event) => handleFormChange("company", event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Job Description *</Label>
                <Textarea
                  required
                  rows={4}
                  placeholder="Add responsibilities, requirements, and highlights"
                  value={formValues.description}
                  onChange={(event) => handleFormChange("description", event.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Skills *</Label>
                  <Input
                    required
                    placeholder="Comma separated skills"
                    value={formValues.skills}
                    onChange={(event) => handleFormChange("skills", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Education / Qualification</Label>
                  <Input
                    placeholder="e.g., B.E, MBA"
                    value={formValues.education}
                    onChange={(event) => handleFormChange("education", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Benefits / Perks</Label>
                  <Input
                    placeholder="Comma separated benefits"
                    value={formValues.benefits}
                    onChange={(event) => handleFormChange("benefits", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Tags</Label>
                  <Input
                    placeholder="e.g., ReactJS, Startup, Remote Friendly"
                    value={formValues.tags}
                    onChange={(event) => handleFormChange("tags", event.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Application Method</h3>
                <p className="text-[10px] text-gray-500 mt-1">
                  Choose how candidates apply. External links will redirect them outside your portal.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Apply Method *</Label>
                  <Select
                    value={formValues.applyMethod}
                    onValueChange={(value: ApplyMethod) => handleFormChange("applyMethod", value)}
                  >
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Select apply method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="internal">Internal Apply</SelectItem>
                      <SelectItem value="external">External URL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">
                    Application Link {formValues.applyMethod === "external" ? "*" : "(auto hidden)"}
                  </Label>
                  <Input
                    required={formValues.applyMethod === "external"}
                    placeholder="https://company.com/jobs/123"
                    value={formValues.applicationLink}
                    onChange={(event) => handleFormChange("applicationLink", event.target.value)}
                    disabled={formValues.applyMethod === "internal"}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Internal Tracking</h3>
                <p className="text-[10px] text-gray-500 mt-1">
                  These details stay in the admin panel and are never shown to candidates.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Job Status *</Label>
                  <Select value={formValues.jobStatus} onValueChange={(value) => handleFormChange("jobStatus", value)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Hold">Hold</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                      <SelectItem value="Draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Requirement Category</Label>
                  <Select
                    value={formValues.requirementCategory}
                    onValueChange={(value) => handleFormChange("requirementCategory", value)}
                  >
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="Replacement">Replacement</SelectItem>
                      <SelectItem value="Termination">Termination</SelectItem>
                      <SelectItem value="Long Leave">Long Leave</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Customer Reference ID</Label>
                  <Input
                    placeholder="Internal tracking number"
                    value={formValues.customerReferenceId}
                    onChange={(event) => handleFormChange("customerReferenceId", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Manager / SPOC Name</Label>
                  <Input
                    placeholder="Internal contact person"
                    value={formValues.managerName}
                    onChange={(event) => handleFormChange("managerName", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">SPOC Email ID</Label>
                  <Input
                    type="email"
                    placeholder="name@company.com"
                    value={formValues.spocEmail}
                    onChange={(event) => handleFormChange("spocEmail", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">SPOC Phone Number</Label>
                  <Input
                    placeholder="+91XXXXXXXXXX"
                    value={formValues.spocPhone}
                    onChange={(event) => handleFormChange("spocPhone", event.target.value)}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Internal Remarks</Label>
                  <Textarea
                    rows={3}
                    placeholder="Internal notes, approvals, or follow-up items"
                    value={formValues.remarks}
                    onChange={(event) => handleFormChange("remarks", event.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Optional Enhancements</h3>
                <p className="text-[10px] text-gray-500 mt-1">
                  Use these fields to give candidates more context or to manage publishing preferences.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Work Shift / Timing</Label>
                  <Input
                    placeholder="e.g., Day shift, Night shift"
                    value={formValues.workShift}
                    onChange={(event) => handleFormChange("workShift", event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Notice Period Requirement</Label>
                  <Input
                    placeholder="e.g., Immediate joiner / 30 days"
                    value={formValues.noticePeriod}
                    onChange={(event) => handleFormChange("noticePeriod", event.target.value)}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-[11px] font-semibold text-gray-700">Publish On Platforms</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {publishPlatformOptions.map((option) => {
                      const Icon = option.icon;
                      const isSelected = selectedPlatforms.includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleTogglePublishPlatform(option.value)}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-[11px] transition-colors ${
                            isSelected
                              ? "border-purple-500 bg-purple-50 text-purple-700"
                              : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                          } ${formValues.applyMethod === "external" && option.value === "Website" ? "opacity-70" : ""}`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-gray-500">
                    Select the platforms where this job should be published. Leave blank if the job stays internal.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-dashed border-purple-200 bg-purple-50/40 px-4 py-4">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-gray-700">Candidate Visibility</p>
                  <p className="text-[10px] text-gray-600">
                    Hide the entire job or choose specific details to keep internal. Updates apply instantly in the listing.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={formValues.showToCandidates}
                    onCheckedChange={(checked) => handleFormChange("showToCandidates", checked)}
                  />
                  <span className="text-[11px] font-medium text-gray-700">
                    {formValues.showToCandidates ? "Show to candidates" : "Hide from candidates"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {candidateVisibilityOptions.map((option) => {
                  const isChecked = formValues.visibleFields[option.key];
                  return (
                    <label
                      key={option.key}
                      className="flex items-center gap-3 rounded-md border border-purple-100 bg-white px-3 py-2 text-[11px] font-medium text-gray-700 shadow-sm"
                    >
                      <Checkbox
                        checked={isChecked}
                        disabled={!formValues.showToCandidates}
                        onCheckedChange={(checked) =>
                          handleCandidateFieldVisibilityChange(option.key, checked === true)
                        }
                      />
                      <span>{option.label}</span>
                    </label>
                  );
                })}
              </div>

              {!formValues.showToCandidates && (
                <p className="text-[10px] text-gray-500 italic">
                  Job is hidden from candidates. Field selections will be remembered when you publish again.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" className="text-xs" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" className="text-xs">
                {isEditing ? "Save Changes" : "Create Job"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

