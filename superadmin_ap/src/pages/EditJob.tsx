import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Loader2, Globe, Linkedin, Building2, BriefcaseBusiness } from "lucide-react";
import { fetchJobById, updateJob, candidateVisibilityOptions } from "../features/jobs/store/api/jobsAPI.js";

type ApplyMethod = "internal" | "external";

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

export function EditJob() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formValues, setFormValues] = useState<Partial<JobDetails>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch job data
  const { data: jobData, isLoading, error } = useQuery({
    queryKey: ['job', id],
    queryFn: () => fetchJobById(id!),
    enabled: !!id,
    refetchOnWindowFocus: false,
  });

  // Update form values when job data is loaded
  useEffect(() => {
    if (jobData) {
      setFormValues({
        ...jobData,
        deadline: jobData.deadline ? jobData.deadline.split('T')[0] : '',
      });
    }
  }, [jobData]);

  // Update job mutation
  const updateJobMutation = useMutation({
    mutationFn: (data: Partial<JobDetails>) => updateJob(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['job', id] });
      toast({
        title: "Success",
        description: "Job updated successfully",
      });
      navigate("/super-admin?view=jobs");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update job",
        variant: "destructive",
      });
      setIsSubmitting(false);
    },
  });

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
        ...(prev.visibleFields || {}),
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    updateJobMutation.mutate(formValues);
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          <p className="ml-2 text-sm text-gray-500">Loading job data...</p>
        </div>
      </div>
    );
  }

  if (error || !jobData) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-center py-12">
          <p className="text-sm text-red-500">Failed to load job data. Please try again.</p>
        </div>
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => navigate("/super-admin?view=jobs")} className="text-xs">
            <ArrowLeft className="h-3 w-3 mr-1" />
            Back to Jobs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/super-admin?view=jobs")}
          className="text-xs"
        >
          <ArrowLeft className="h-3 w-3 mr-1" />
          Back
        </Button>
        <div>
          <h1 className="text-lg font-bold text-gray-900">Edit Job Requirement</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">
            Update job details and configure visibility for candidates.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card className="border border-gray-200 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-gray-900">Basic Details</CardTitle>
            <p className="text-[10px] text-gray-500 mt-1">
              Everything listed here will be visible to candidates unless you mark the job as hidden.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Job Title *</Label>
                <Input
                  required
                  placeholder="e.g., Software Developer"
                  value={formValues.title || ""}
                  onChange={(event) => handleFormChange("title", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Job Category / Role *</Label>
                <Input
                  required
                  placeholder="e.g., Engineering"
                  value={formValues.category || ""}
                  onChange={(event) => handleFormChange("category", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Experience Range (Years) *</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required
                    placeholder="Min"
                    value={formValues.experienceMin || ""}
                    onChange={(event) => handleFormChange("experienceMin", event.target.value)}
                  />
                  <Input
                    required
                    placeholder="Max"
                    value={formValues.experienceMax || ""}
                    onChange={(event) => handleFormChange("experienceMax", event.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Number of Openings *</Label>
                <Input
                  required
                  placeholder="e.g., 3"
                  value={formValues.openings || ""}
                  onChange={(event) => handleFormChange("openings", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Offered CTC (LPA)</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Min"
                    value={formValues.ctcMin || ""}
                    onChange={(event) => handleFormChange("ctcMin", event.target.value)}
                  />
                  <Input
                    placeholder="Max"
                    value={formValues.ctcMax || ""}
                    onChange={(event) => handleFormChange("ctcMax", event.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Work Location *</Label>
                <Input
                  required
                  placeholder="City / Location"
                  value={formValues.location || ""}
                  onChange={(event) => handleFormChange("location", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Work Mode *</Label>
                <Select
                  value={formValues.workMode || ""}
                  onValueChange={(value) => handleFormChange("workMode", value)}
                >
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
                <Select
                  value={formValues.jobType || ""}
                  onValueChange={(value) => handleFormChange("jobType", value)}
                >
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
                  value={formValues.deadline || ""}
                  onChange={(event) => handleFormChange("deadline", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Priority Level *</Label>
                <Select
                  value={formValues.priority || "P3"}
                  onValueChange={(value) => handleFormChange("priority", value)}
                >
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
                  value={formValues.company || ""}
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
                value={formValues.description || ""}
                onChange={(event) => handleFormChange("description", event.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Skills *</Label>
                <Input
                  required
                  placeholder="Comma separated skills"
                  value={formValues.skills || ""}
                  onChange={(event) => handleFormChange("skills", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Education / Qualification</Label>
                <Input
                  placeholder="e.g., B.E, MBA"
                  value={formValues.education || ""}
                  onChange={(event) => handleFormChange("education", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Benefits / Perks</Label>
                <Input
                  placeholder="Comma separated benefits"
                  value={formValues.benefits || ""}
                  onChange={(event) => handleFormChange("benefits", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Tags</Label>
                <Input
                  placeholder="e.g., ReactJS, Startup, Remote Friendly"
                  value={formValues.tags || ""}
                  onChange={(event) => handleFormChange("tags", event.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-gray-900">Application Method</CardTitle>
            <p className="text-[10px] text-gray-500 mt-1">
              Choose how candidates apply. External links will redirect them outside your portal.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Apply Method *</Label>
                <Select
                  value={formValues.applyMethod || "internal"}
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
                  value={formValues.applicationLink || ""}
                  onChange={(event) => handleFormChange("applicationLink", event.target.value)}
                  disabled={formValues.applyMethod === "internal"}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-gray-900">Internal Tracking</CardTitle>
            <p className="text-[10px] text-gray-500 mt-1">
              These details stay in the admin panel and are never shown to candidates.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Job Status *</Label>
                <Select
                  value={formValues.jobStatus || "Active"}
                  onValueChange={(value) => handleFormChange("jobStatus", value)}
                >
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
                  value={formValues.requirementCategory || "New"}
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
                  value={formValues.customerReferenceId || ""}
                  onChange={(event) => handleFormChange("customerReferenceId", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Manager / SPOC Name</Label>
                <Input
                  placeholder="Internal contact person"
                  value={formValues.managerName || ""}
                  onChange={(event) => handleFormChange("managerName", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">SPOC Email ID</Label>
                <Input
                  type="email"
                  placeholder="name@company.com"
                  value={formValues.spocEmail || ""}
                  onChange={(event) => handleFormChange("spocEmail", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">SPOC Phone Number</Label>
                <Input
                  placeholder="+91XXXXXXXXXX"
                  value={formValues.spocPhone || ""}
                  onChange={(event) => handleFormChange("spocPhone", event.target.value)}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label className="text-[11px] font-semibold text-gray-700">Internal Remarks</Label>
                <Textarea
                  rows={3}
                  placeholder="Internal notes, approvals, or follow-up items"
                  value={formValues.remarks || ""}
                  onChange={(event) => handleFormChange("remarks", event.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-gray-200 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-gray-900">Optional Enhancements</CardTitle>
            <p className="text-[10px] text-gray-500 mt-1">
              Use these fields to give candidates more context or to manage publishing preferences.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Work Shift / Timing</Label>
                <Input
                  placeholder="e.g., Day shift, Night shift"
                  value={formValues.workShift || ""}
                  onChange={(event) => handleFormChange("workShift", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-semibold text-gray-700">Notice Period Requirement</Label>
                <Input
                  placeholder="e.g., Immediate joiner / 30 days"
                  value={formValues.noticePeriod || ""}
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
                        }`}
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
          </CardContent>
        </Card>

        <Card className="border border-dashed border-purple-200 bg-purple-50/40">
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-gray-900">Candidate Visibility</CardTitle>
                <p className="text-[10px] text-gray-500 mt-1">
                  Hide the entire job or choose specific details to keep internal. Updates apply instantly in the listing.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-[11px] font-semibold text-gray-700">Show to candidates</Label>
                <Switch
                  checked={formValues.showToCandidates !== false}
                  onCheckedChange={(checked) => handleFormChange("showToCandidates", checked)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {candidateVisibilityOptions.map((option) => (
                <div key={option.key} className="flex items-center space-x-2">
                  <Checkbox
                    id={option.key}
                    checked={formValues.visibleFields?.[option.key] !== false}
                    onCheckedChange={(checked) =>
                      handleCandidateFieldVisibilityChange(option.key, checked === true)
                    }
                  />
                  <Label
                    htmlFor={option.key}
                    className="text-[11px] font-medium text-gray-700 cursor-pointer"
                  >
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/super-admin?view=jobs")}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="text-xs bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Job"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

