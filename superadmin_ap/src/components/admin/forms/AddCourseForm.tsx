import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, X, Play, Plus, Trash2, FileText, GripVertical, ChevronDown, ChevronRight } from "lucide-react";

interface AddCourseFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  initialData?: any;
}

interface Section {
  id: string;
  title: string;
  notes: string;
  lectures: Lecture[];
}

interface Lecture {
  id: string;
  title: string;
  duration: string; // MM:SS format
  videoFile: File | null;
  videoPreview: string | null;
  notes: string;
}

export function AddCourseForm({ onSubmit, onCancel, initialData }: AddCourseFormProps) {
  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    instructor: initialData?.instructor || "",
    category: initialData?.category || "",
    price: initialData?.price || "",
    duration: initialData?.duration || "",
    description: initialData?.description || "",
    whatYouWillLearn: initialData?.whatYouWillLearn || "",
    requirements: initialData?.requirements || "",
    level: initialData?.level || "",
    language: initialData?.language || "",
    image: null as File | null,
    introVideo: null as File | null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.image || null);
  const [videoPreview, setVideoPreview] = useState<string | null>(initialData?.introVideo || null);
  const [sections, setSections] = useState<Section[]>([]);
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [activeSectionToggle, setActiveSectionToggle] = useState<string>("all"); // "all" or section id
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [expandedLectures, setExpandedLectures] = useState<Set<string>>(new Set());

  // Initialize sections from initialData if editing
  useEffect(() => {
    if (initialData?.sections) {
      const loadedSections = initialData.sections.map((sec: any, idx: number) => ({
        id: `section-${Date.now()}-${idx}`,
        title: sec.title || "",
        notes: sec.notes || "",
        lectures: (sec.lectures || []).map((lec: any, lecIdx: number) => ({
          id: `lecture-${Date.now()}-${idx}-${lecIdx}`,
          title: lec.title || "",
          duration: lec.duration || "00:00",
          videoFile: null,
          videoPreview: lec.videoUrl || null,
          notes: lec.notes || "",
        })),
      }));
      setSections(loadedSections);
      if (loadedSections.length > 0) {
        setActiveSectionToggle("all");
        // Don't expand sections by default - keep them collapsed
        setExpandedSections(new Set());
      }
    }
  }, [initialData]);

  // Calculate total duration from sections
  const calculateTotalDuration = () => {
    const totalSeconds = sections.reduce((acc, section) => {
      return acc + section.lectures.reduce((secAcc, lecture) => {
        const [min, sec] = lecture.duration.split(':').map(Number);
        return secAcc + (min * 60 + sec);
      }, 0);
    }, 0);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return { hours, minutes, totalSeconds };
  };

  // Update form duration when sections change
  useEffect(() => {
    const { hours, minutes } = calculateTotalDuration();
    if (hours > 0 || minutes > 0) {
      const totalHours = hours + (minutes / 60);
      setFormData(prev => ({ ...prev, duration: totalHours.toFixed(1) }));
    }
  }, [sections]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({ ...prev, introVideo: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setVideoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData((prev) => ({ ...prev, image: null }));
    setImagePreview(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const removeVideo = () => {
    setFormData((prev) => ({ ...prev, introVideo: null }));
    setVideoPreview(null);
    if (videoInputRef.current) {
      videoInputRef.current.value = "";
    }
  };

  const addSection = () => {
    const newSection: Section = {
      id: `section-${Date.now()}`,
      title: "",
      notes: "",
      lectures: [],
    };
    setSections([...sections, newSection]);
    setActiveSectionToggle(newSection.id);
    // Don't auto-expand - keep it collapsed, user will click to expand
    setExpandedSections(new Set());
  };

  const removeSection = (sectionId: string) => {
    setSections(sections.filter(s => s.id !== sectionId));
    if (activeSectionToggle === sectionId) {
      setActiveSectionToggle("all");
    }
  };

  const updateSection = (sectionId: string, field: 'title' | 'notes', value: string) => {
    setSections(sections.map(s => s.id === sectionId ? { ...s, [field]: value } : s));
  };

  const addLecture = (sectionId: string) => {
    setSections(sections.map(s => {
      if (s.id === sectionId) {
        return {
          ...s,
          lectures: [...s.lectures, {
            id: `lecture-${Date.now()}`,
            title: "",
            duration: "00:00",
            videoFile: null,
            videoPreview: null,
            notes: "",
          }],
        };
      }
      return s;
    }));
  };

  const addNoteToSection = (sectionId: string) => {
    setSections(sections.map(s => {
      if (s.id === sectionId) {
        return {
          ...s,
          lectures: [...s.lectures, {
            id: `note-${Date.now()}`,
            title: "Note",
            duration: "00:00",
            videoFile: null,
            videoPreview: null,
            notes: "",
          }],
        };
      }
      return s;
    }));
  };

  const removeLecture = (sectionId: string, lectureId: string) => {
    setSections(sections.map(s => {
      if (s.id === sectionId) {
        return {
          ...s,
          lectures: s.lectures.filter(l => l.id !== lectureId),
        };
      }
      return s;
    }));
  };

  const updateLecture = (sectionId: string, lectureId: string, field: 'title' | 'duration' | 'notes', value: string) => {
    setSections(sections.map(s => {
      if (s.id === sectionId) {
        return {
          ...s,
          lectures: s.lectures.map(l => l.id === lectureId ? { ...l, [field]: value } : l),
        };
      }
      return s;
    }));
  };

  const handleLectureVideoChange = (sectionId: string, lectureId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSections(sections.map(s => {
          if (s.id === sectionId) {
            return {
              ...s,
              lectures: s.lectures.map(l => 
                l.id === lectureId 
                  ? { ...l, videoFile: file, videoPreview: reader.result as string }
                  : l
              ),
            };
          }
          return s;
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLectureVideo = (sectionId: string, lectureId: string) => {
    setSections(sections.map(s => {
      if (s.id === sectionId) {
        return {
          ...s,
          lectures: s.lectures.map(l => 
            l.id === lectureId 
              ? { ...l, videoFile: null, videoPreview: null }
              : l
          ),
        };
      }
      return s;
    }));
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, sectionId: string) => {
    setDraggedSectionId(sectionId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault();
    if (!draggedSectionId || draggedSectionId === targetSectionId) return;

    const draggedIndex = sections.findIndex(s => s.id === draggedSectionId);
    const targetIndex = sections.findIndex(s => s.id === targetSectionId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newSections = [...sections];
    const [removed] = newSections.splice(draggedIndex, 1);
    newSections.splice(targetIndex, 0, removed);

    setSections(newSections);
    setDraggedSectionId(null);
  };

  const handleDragEnd = () => {
    setDraggedSectionId(null);
  };

  // Toggle section expansion
  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  // Toggle lecture expansion
  const toggleLecture = (lectureId: string) => {
    setExpandedLectures(prev => {
      const newSet = new Set(prev);
      if (newSet.has(lectureId)) {
        newSet.delete(lectureId);
      } else {
        newSet.add(lectureId);
      }
      return newSet;
    });
  };


  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.instructor.trim()) newErrors.instructor = "Instructor is required";
    if (!formData.category) newErrors.category = "Category is required";
    if (!formData.price || parseFloat(formData.price) <= 0) newErrors.price = "Valid price is required";
    if (!formData.description.trim()) newErrors.description = "Description is required";
    if (!formData.whatYouWillLearn.trim()) newErrors.whatYouWillLearn = "What you will learn is required";
    if (!formData.level) newErrors.level = "Level is required";
    if (!formData.language) newErrors.language = "Language is required";
    if (!imagePreview) newErrors.image = "Course image is required";
    if (sections.length === 0) newErrors.sections = "At least one section is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      const { hours, minutes } = calculateTotalDuration();
      onSubmit({
        ...formData,
        price: parseFloat(formData.price),
        duration: parseFloat(formData.duration) || (hours + minutes / 60),
        rating: initialData?.rating || 0,
        enrollments: initialData?.enrollments || 0,
        image: imagePreview,
        introVideo: videoPreview,
        sections: sections.map(s => ({
          title: s.title,
          notes: s.notes,
          lectures: s.lectures.map(l => ({
            title: l.title,
            duration: l.duration,
            videoFile: l.videoFile,
            videoUrl: l.videoPreview,
            notes: l.notes,
          })),
        })),
      });
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const { totalSeconds } = calculateTotalDuration();

  // Filter sections based on active toggle
  const displayedSections = activeSectionToggle === "all" 
    ? sections 
    : sections.filter(s => s.id === activeSectionToggle);

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      {/* Title */}
      <div className="space-y-0.5">
        <Label className="text-[10px] font-medium text-gray-700">
          Course Title <span className="text-red-500">*</span>
        </Label>
        <Input
          type="text"
          placeholder="e.g., Full Stack Development Bootcamp"
          value={formData.title}
          onChange={(e) => handleInputChange("title", e.target.value)}
          className="h-8 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
        />
        {errors.title && <p className="text-[10px] text-red-600">{errors.title}</p>}
      </div>

      {/* Instructor, Category, Price */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Instructor <span className="text-red-500">*</span>
          </Label>
          <Input
            type="text"
            placeholder="e.g., John Doe"
            value={formData.instructor}
            onChange={(e) => handleInputChange("instructor", e.target.value)}
            className="h-8 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
          />
          {errors.instructor && <p className="text-[10px] text-red-600">{errors.instructor}</p>}
        </div>
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Category <span className="text-red-500">*</span>
          </Label>
          <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)}>
            <SelectTrigger className="h-8 text-xs border-gray-300 focus:border-purple-500">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="Programming" className="text-xs py-1.5">Programming</SelectItem>
              <SelectItem value="Data Science" className="text-xs py-1.5">Data Science</SelectItem>
              <SelectItem value="Web Development" className="text-xs py-1.5">Web Development</SelectItem>
              <SelectItem value="Mobile Development" className="text-xs py-1.5">Mobile Development</SelectItem>
              <SelectItem value="Design" className="text-xs py-1.5">Design</SelectItem>
              <SelectItem value="Business" className="text-xs py-1.5">Business</SelectItem>
              <SelectItem value="Marketing" className="text-xs py-1.5">Marketing</SelectItem>
              <SelectItem value="Other" className="text-xs py-1.5">Other</SelectItem>
            </SelectContent>
          </Select>
          {errors.category && <p className="text-[10px] text-red-600">{errors.category}</p>}
        </div>
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Price (₹) <span className="text-red-500">*</span>
          </Label>
          <Input
            type="number"
            placeholder="e.g., 4999"
            value={formData.price}
            onChange={(e) => handleInputChange("price", e.target.value)}
            className="h-8 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
          />
          {errors.price && <p className="text-[10px] text-red-600">{errors.price}</p>}
        </div>
      </div>

      {/* Duration (auto-calculated), Level, Language */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Duration (hrs) <span className="text-gray-500">Auto: {formatDuration(totalSeconds)}</span>
          </Label>
          <Input
            type="number"
            step="0.1"
            placeholder="Auto-calculated"
            value={formData.duration}
            onChange={(e) => handleInputChange("duration", e.target.value)}
            className="h-8 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
          />
        </div>
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Level <span className="text-red-500">*</span>
          </Label>
          <Select value={formData.level} onValueChange={(value) => handleInputChange("level", value)}>
            <SelectTrigger className="h-8 text-xs border-gray-300 focus:border-purple-500">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="Beginner" className="text-xs py-1.5">Beginner</SelectItem>
              <SelectItem value="Intermediate" className="text-xs py-1.5">Intermediate</SelectItem>
              <SelectItem value="Advanced" className="text-xs py-1.5">Advanced</SelectItem>
              <SelectItem value="All Levels" className="text-xs py-1.5">All Levels</SelectItem>
            </SelectContent>
          </Select>
          {errors.level && <p className="text-[10px] text-red-600">{errors.level}</p>}
        </div>
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Language <span className="text-red-500">*</span>
          </Label>
          <Select value={formData.language} onValueChange={(value) => handleInputChange("language", value)}>
            <SelectTrigger className="h-8 text-xs border-gray-300 focus:border-purple-500">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="English" className="text-xs py-1.5">English</SelectItem>
              <SelectItem value="Hindi" className="text-xs py-1.5">Hindi</SelectItem>
              <SelectItem value="Spanish" className="text-xs py-1.5">Spanish</SelectItem>
              <SelectItem value="French" className="text-xs py-1.5">French</SelectItem>
              <SelectItem value="Other" className="text-xs py-1.5">Other</SelectItem>
            </SelectContent>
          </Select>
          {errors.language && <p className="text-[10px] text-red-600">{errors.language}</p>}
        </div>
      </div>

      {/* Image and Video in Grid */}
      <div className="grid grid-cols-2 gap-1.5">
        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Course Image <span className="text-red-500">*</span>
          </Label>
          {imagePreview ? (
            <div className="relative w-full h-32 border border-gray-300 rounded overflow-hidden">
              <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={removeImage}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div
              onClick={() => imageInputRef.current?.click()}
              className="w-full h-32 border border-dashed border-gray-300 rounded flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 transition-colors"
            >
              <Upload className="h-5 w-5 text-gray-400 mb-1" />
              <p className="text-[10px] text-gray-600">Upload image</p>
              <p className="text-[9px] text-gray-500">1280x720px</p>
            </div>
          )}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="hidden"
          />
          {errors.image && <p className="text-[10px] text-red-600">{errors.image}</p>}
        </div>

        <div className="space-y-0.5">
          <Label className="text-[10px] font-medium text-gray-700">
            Intro Video (Optional)
          </Label>
          {videoPreview ? (
            <div className="relative w-full h-32 border border-gray-300 rounded overflow-hidden bg-black">
              <video src={videoPreview} controls className="w-full h-full" />
              <button
                type="button"
                onClick={removeVideo}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <div
              onClick={() => videoInputRef.current?.click()}
              className="w-full h-32 border border-dashed border-gray-300 rounded flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 transition-colors"
            >
              <Play className="h-5 w-5 text-gray-400 mb-1" />
              <p className="text-[10px] text-gray-600">Upload video</p>
              <p className="text-[9px] text-gray-500">MP4, MOV, AVI</p>
            </div>
          )}
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoChange}
            className="hidden"
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-0.5">
        <Label className="text-[10px] font-medium text-gray-700">
          Description <span className="text-red-500">*</span>
        </Label>
        <Textarea
          placeholder="Describe your course..."
          value={formData.description}
          onChange={(e) => handleInputChange("description", e.target.value)}
          className="min-h-20 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
        />
        {errors.description && <p className="text-[10px] text-red-600">{errors.description}</p>}
      </div>

      {/* What You Will Learn */}
      <div className="space-y-0.5">
        <Label className="text-[10px] font-medium text-gray-700">
          What You Will Learn <span className="text-red-500">*</span>
        </Label>
        <Textarea
          placeholder="One per line..."
          value={formData.whatYouWillLearn}
          onChange={(e) => handleInputChange("whatYouWillLearn", e.target.value)}
          className="min-h-16 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
        />
        {errors.whatYouWillLearn && <p className="text-[10px] text-red-600">{errors.whatYouWillLearn}</p>}
      </div>

      {/* Requirements */}
      <div className="space-y-0.5">
        <Label className="text-[10px] font-medium text-gray-700">
          Requirements / Prerequisites
        </Label>
        <Textarea
          placeholder="One per line..."
          value={formData.requirements}
          onChange={(e) => handleInputChange("requirements", e.target.value)}
          className="min-h-16 text-xs placeholder:text-[10px] border-gray-300 focus:border-purple-500 focus:ring-purple-500"
        />
      </div>

      {/* Sections */}
      <div className="space-y-2 border-t border-gray-200 pt-2">
        <div className="flex items-center justify-between">
          <Label className="text-[10px] font-medium text-gray-700">
            Course Sections <span className="text-red-500">*</span>
            <span className="text-gray-500 ml-2">Total: {formatDuration(totalSeconds)}</span>
          </Label>
          <Button
            type="button"
            onClick={addSection}
            className="h-7 px-3 text-xs bg-purple-600 hover:bg-purple-700 text-white"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Section
          </Button>
        </div>
        {errors.sections && <p className="text-[10px] text-red-600">{errors.sections}</p>}

        {/* Section Toggle Buttons */}
        {sections.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap border-b border-gray-200 pb-2">
            <button
              type="button"
              onClick={() => {
                setActiveSectionToggle("all");
                // Don't auto-expand sections when clicking ALL - keep them collapsed
                setExpandedSections(new Set());
              }}
              className={`px-2.5 py-1 text-[10px] font-medium rounded transition-colors ${
                activeSectionToggle === "all"
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              ALL
            </button>
            {sections.map((section, idx) => (
              <button
                key={section.id}
                type="button"
                onClick={() => {
                  setActiveSectionToggle(section.id);
                  // Don't auto-expand - keep it collapsed, user will click section header to expand
                  setExpandedSections(new Set());
                }}
                className={`px-2.5 py-1 text-[10px] font-medium rounded transition-colors relative group ${
                  activeSectionToggle === section.id
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                title={section.title || `Section ${idx + 1}`}
              >
                Section{idx + 1}
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-gray-900 text-white text-[9px] rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10">
                  {section.title || `Section ${idx + 1}`}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Sections List */}
        <div className="space-y-1.5">
          {displayedSections.map((section, sectionIdx) => {
            const globalIdx = sections.findIndex(s => s.id === section.id);
            const isExpanded = expandedSections.has(section.id);
            
            return (
              <div
                key={section.id}
                className={`border border-gray-300 rounded p-2 space-y-2 ${
                  draggedSectionId === section.id ? 'opacity-50' : ''
                }`}
                draggable
                onDragStart={(e) => handleDragStart(e, section.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, section.id)}
                onDragEnd={handleDragEnd}
              >
                {/* Section Header - Collapsible */}
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-gray-400 cursor-move" />
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className="flex items-center gap-1.5 flex-1 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 text-gray-600" />
                    ) : (
                      <ChevronRight className="h-3 w-3 text-gray-600" />
                    )}
                    <Input
                      type="text"
                      placeholder={`Section ${globalIdx + 1} Title`}
                      value={section.title}
                      onChange={(e) => updateSection(section.id, 'title', e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-7 text-xs flex-1"
                    />
                    <span className="text-[10px] text-gray-500">({section.lectures.length} items)</span>
                  </button>
                  <Button
                    type="button"
                    onClick={() => removeSection(section.id)}
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>

                {/* Section Content - Collapsible */}
                {isExpanded && (
                  <div className="space-y-2 pl-6 border-l-2 border-gray-200">
                    {/* Section Notes */}
                    <Textarea
                      placeholder="Section notes/description..."
                      value={section.notes}
                      onChange={(e) => updateSection(section.id, 'notes', e.target.value)}
                      className="min-h-16 text-xs"
                    />

                    {/* Add Video/Notes Buttons */}
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        onClick={() => addLecture(section.id)}
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-[10px]"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Video
                      </Button>
                      <Button
                        type="button"
                        onClick={() => addNoteToSection(section.id)}
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-[10px]"
                      >
                        <FileText className="h-3 w-3 mr-1" />
                        Add Notes
                      </Button>
                    </div>

                    {/* Videos/Notes List */}
                    <div className="space-y-1">
                      {section.lectures.map((lecture, lecIdx) => {
                        const isLectureExpanded = expandedLectures.has(lecture.id);
                        const hasVideo = !!lecture.videoPreview;
                        const hasNotes = !!lecture.notes;

                        return (
                          <div key={lecture.id} className="border border-gray-200 rounded">
                            {/* Lecture Header - Collapsible */}
                            <button
                              type="button"
                              onClick={() => toggleLecture(lecture.id)}
                              className="w-full flex items-center justify-between p-1.5 hover:bg-gray-50 transition-colors"
                            >
                              <div className="flex items-center gap-2 flex-1">
                                {isLectureExpanded ? (
                                  <ChevronDown className="h-3 w-3 text-gray-600" />
                                ) : (
                                  <ChevronRight className="h-3 w-3 text-gray-600" />
                                )}
                                {hasVideo ? (
                                  <Play className="h-3 w-3 text-purple-600" />
                                ) : (
                                  <FileText className="h-3 w-3 text-gray-400" />
                                )}
                                <span className="text-[10px] font-medium text-gray-900 flex-1 text-left">
                                  {lecture.title || (hasVideo ? `Video ${lecIdx + 1}` : `Note ${lecIdx + 1}`)}
                                </span>
                                {hasNotes && (
                                  <FileText className="h-3 w-3 text-purple-600" />
                                )}
                                <span className="text-[9px] text-gray-500">{lecture.duration}</span>
                              </div>
                            </button>

                            {/* Lecture Details - Collapsible */}
                            {isLectureExpanded && (
                              <div className="border-t border-gray-200 p-1.5 space-y-1.5 bg-gray-50">
                                <div className="grid grid-cols-3 gap-1.5">
                                  <div className="col-span-2">
                                    <Input
                                      type="text"
                                      placeholder={hasVideo ? `Video ${lecIdx + 1} Title` : `Note ${lecIdx + 1} Title`}
                                      value={lecture.title}
                                      onChange={(e) => updateLecture(section.id, lecture.id, 'title', e.target.value)}
                                      className="h-7 text-xs"
                                    />
                                  </div>
                                  <Input
                                    type="text"
                                    placeholder="MM:SS"
                                    value={lecture.duration}
                                    onChange={(e) => updateLecture(section.id, lecture.id, 'duration', e.target.value)}
                                    className="h-7 text-xs"
                                  />
                                </div>

                                {/* Video Preview - Simple display */}
                                {lecture.videoPreview ? (
                                  <div className="relative w-full border border-gray-300 rounded overflow-hidden bg-gray-900">
                                    <video 
                                      src={lecture.videoPreview} 
                                      controls 
                                      className="w-full h-auto max-h-64 object-contain"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeLectureVideo(section.id, lecture.id)}
                                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <label className="w-full h-24 border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 hover:bg-purple-50 transition-colors">
                                    <input
                                      type="file"
                                      accept="video/*"
                                      onChange={(e) => handleLectureVideoChange(section.id, lecture.id, e)}
                                      className="hidden"
                                    />
                                    <Play className="h-5 w-5 text-gray-400 mb-1" />
                                    <p className="text-[10px] text-gray-600 font-medium">Click to upload video</p>
                                    <p className="text-[9px] text-gray-500">MP4, MOV, AVI</p>
                                  </label>
                                )}

                                {/* Notes */}
                                {hasNotes && (
                                  <div className="bg-white border border-gray-200 rounded p-2">
                                    <p className="text-[9px] font-medium text-gray-700 mb-1">Notes:</p>
                                    <p className="text-[10px] text-gray-600 whitespace-pre-wrap">{lecture.notes}</p>
                                  </div>
                                )}
                                <Textarea
                                  placeholder="Add notes for this video/note..."
                                  value={lecture.notes || ""}
                                  onChange={(e) => updateLecture(section.id, lecture.id, 'notes', e.target.value)}
                                  className="min-h-12 text-xs"
                                />

                                <Button
                                  type="button"
                                  onClick={() => removeLecture(section.id, lecture.id)}
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-full text-[10px] text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Remove
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="px-4 h-7 text-xs border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="px-4 h-7 text-xs bg-purple-600 hover:bg-purple-700 text-white"
        >
          {initialData ? "Update" : "Create"}
        </Button>
      </div>
    </form>
  );
}
