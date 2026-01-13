import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, Users, Play, ChevronDown, ChevronUp, Edit, Download } from "lucide-react";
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
// Mock service data - in real app, fetch from API
const mockServices: Record<string, any> = {
  "course-1": {
    type: "course",
    id: 1,
    title: "Full Stack Development Bootcamp",
    instructor: "John Doe",
    price: 4999,
    rating: 4.8,
    enrollments: 1234,
    duration: 240,
    category: "Programming",
    level: "Beginner",
    language: "English",
    description: "Learn full stack development with modern technologies including React, Node.js, MongoDB, and more. This comprehensive bootcamp will take you from beginner to advanced level.",
    whatYouWillLearn: [
      "Master React and Node.js",
      "Build RESTful APIs",
      "Database design and management",
      "Deploy applications to production",
      "Git and version control",
      "Testing and debugging"
    ],
    requirements: [
      "Basic programming knowledge",
      "Computer with internet connection",
      "Willingness to learn"
    ],
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300",
    introVideo: "https://example.com/video.mp4",
    sections: [
      {
        id: 1,
        title: "Introduction to Full Stack Development",
        notes: "This section covers the basics of full stack development.",
        lectures: [
          { id: 1, title: "What is Full Stack Development?", duration: "10:30", videoUrl: "#" },
          { id: 2, title: "Setting up your development environment", duration: "15:45", videoUrl: "#" },
          { id: 3, title: "Overview of technologies", duration: "12:20", videoUrl: "#" }
        ]
      },
      {
        id: 2,
        title: "Frontend Development with React",
        notes: "Learn React from scratch and build modern user interfaces.",
        lectures: [
          { id: 4, title: "React basics and components", duration: "25:10", videoUrl: "#" },
          { id: 5, title: "State management", duration: "20:30", videoUrl: "#" },
          { id: 6, title: "React hooks", duration: "18:45", videoUrl: "#" },
          { id: 7, title: "Building a complete project", duration: "35:20", videoUrl: "#" }
        ]
      },
      {
        id: 3,
        title: "Backend Development with Node.js",
        notes: "Master Node.js and Express to build robust backend systems.",
        lectures: [
          { id: 8, title: "Node.js fundamentals", duration: "22:15", videoUrl: "#" },
          { id: 9, title: "Express.js framework", duration: "28:30", videoUrl: "#" },
          { id: 10, title: "Building REST APIs", duration: "30:45", videoUrl: "#" }
        ]
      }
    ]
    ,
    candidates: [
      {
        id: 1,
        candidateId: "CND-001",
        name: "Alice Johnson",
        email: "alice.johnson@example.com",
        mobile: "+91 98765 43210",
        enrolledOn: "2024-01-12",
        internalNotes: "Requested syllabus overview on onboarding call.",
        verification: {
          status: "Not Submitted",
          pendingChecks: ["Identification", "Education", "Experience"],
        },
      },
      {
        id: 2,
        candidateId: "CND-002",
        name: "Bob Smith",
        email: "bob.smith@example.com",
        mobile: "+91 87654 32109",
        enrolledOn: "2024-01-05",
        internalNotes: "Prefers weekend cohorts; flagged for Q1 batch.",
        verification: {
          status: "In Review",
          pendingChecks: ["Emergency"],
        },
      },
      {
        id: 3,
        candidateId: "CND-003",
        name: "Carol White",
        email: "carol.white@example.com",
        mobile: "+91 76543 21098",
        enrolledOn: "2023-12-22",
        internalNotes: "Payment cleared; waiting on project submission.",
        verification: {
          status: "Verified",
          pendingChecks: [],
        },
      },
      {
        id: 4,
        candidateId: "CND-004",
        name: "David Lee",
        email: "david.lee@example.com",
        mobile: "+91 65432 10987",
        enrolledOn: "2024-01-02",
        internalNotes: "Needs additional material for module 3.",
        verification: {
          status: "In Review",
          pendingChecks: ["Emergency", "Criminal"],
        },
      },
    ],
  }
};

export default function ServiceDetail() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([1]));
  const [showCandidates, setShowCandidates] = useState(false);
  
  const serviceKey = `${type}-${id}`;
  const service = mockServices[serviceKey] || mockServices["course-1"];
  const candidates = service.candidates || [];


  const toggleSection = (sectionId: number) => {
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

  const totalLectures = service.sections?.reduce((acc: number, section: any) => acc + section.lectures.length, 0) || 0;
  const totalDuration = service.sections?.reduce((acc: number, section: any) => {
    const sectionDuration = section.lectures.reduce((sum: number, lecture: any) => {
      const [min, sec] = lecture.duration.split(':').map(Number);
      return sum + (min * 60 + sec);
    }, 0);
    return acc + sectionDuration;
  }, 0) || 0;

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const handleDownloadCandidates = () => {
    if (!candidates.length) return;

    const safeValue = (value: unknown) =>
      `"${String(value ?? "")
        .replace(/"/g, '""')
        .trim()}"`;

    const headers = [
      "Candidate ID",
      "Name",
      "Email",
      "Mobile",
      "Enrolled On",
      "Progress",
      "Status",
    ];

    const rows = candidates.map((candidate: any) => [
      candidate.candidateId,
      candidate.name,
      candidate.email,
      candidate.mobile,
      candidate.enrolledOn,
      `${candidate.progress}%`,
      candidate.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(safeValue).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const fileNameSlug =
      (service.title || "service")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "service";

    link.href = url;
    link.download = `${fileNameSlug}-candidates.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/super-admin?view=services")}
          className="text-xs h-7 px-2"
        >
          <ArrowLeft className="h-3 w-3 mr-1" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowCandidates(prev => !prev)}
            className={`text-xs h-7 px-3 border-purple-200 ${
              showCandidates
                ? "bg-purple-600 text-white border-purple-600 hover:bg-purple-600/90"
                : "text-purple-700 bg-purple-50 hover:bg-purple-100"
            }`}
          >
            <Users className="h-3 w-3 mr-1" />
            Candidates ({candidates.length})
          </Button>
          <Button
            variant="outline"
            onClick={handleDownloadCandidates}
            disabled={!candidates.length}
            className={`text-xs h-7 px-3 border-purple-200 flex items-center ${
              candidates.length
                ? "text-purple-700 bg-purple-50 hover:bg-purple-100"
                : "text-gray-400 bg-gray-100 cursor-not-allowed"
            }`}
          >
            <Download className="h-3 w-3 mr-1" />
            Download
          </Button>
          <Button
            onClick={() => navigate(`/super-admin/services/${type}/${id}/edit`)}
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-3"
          >
            <Edit className="h-3 w-3 mr-1" />
            Edit
          </Button>
        </div>
      </div>

      {/* Single Box with Border - All Content Inside */}
      <div>
        {showCandidates ? (
          <div className="bg-white rounded-lg border border-gray-300 p-3">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xs font-bold text-gray-900">Enrolled Candidates</h2>
                <p className="text-[10px] text-gray-600 mt-1">
                  Track candidate enrollment and completion progress for this {service.type}.
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">
                Total: {candidates.length}
              </Badge>
            </div>
            <div className="overflow-x-auto -mx-3">
              <Table className="w-full">
                <TableHeader>
                  <TableRow className="bg-purple-50">
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Candidate ID</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Candidate</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Email</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Mobile</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Enrolled On</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Verification Status</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Pending Checks</TableHead>
                    <TableHead className="text-[10px] font-bold text-gray-700 whitespace-nowrap px-4 py-2">Internal Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((candidate: any) => (
                    <TableRow key={candidate.id} className="hover:bg-gray-50">
                      <TableCell className="text-[10px] font-medium text-gray-900 whitespace-nowrap px-4 py-2">{candidate.candidateId}</TableCell>
                      <TableCell className="text-xs font-medium text-gray-900 whitespace-nowrap px-4 py-2">{candidate.name}</TableCell>
                      <TableCell className="text-[10px] text-gray-600 whitespace-nowrap px-4 py-2">{candidate.email}</TableCell>
                      <TableCell className="text-[10px] text-gray-600 whitespace-nowrap px-4 py-2">{candidate.mobile}</TableCell>
                      <TableCell className="text-[10px] text-gray-600 whitespace-nowrap px-4 py-2">{candidate.enrolledOn}</TableCell>
                      <TableCell className="text-[10px] text-gray-600 px-4 py-2 capitalize">
                        {candidate.verification?.status || "Not Submitted"}
                      </TableCell>
                      <TableCell className="text-[10px] text-gray-600 px-4 py-2">
                        {candidate.verification?.pendingChecks?.length
                          ? candidate.verification.pendingChecks.join(", ")
                          : "—"}
                      </TableCell>
                      <TableCell className="text-[10px] text-gray-600 px-4 py-2">
                        {candidate.internalNotes || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-300 p-3">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Left Content */}
          <div className="lg:col-span-2 space-y-3">
            {/* Course Header */}
            <div>
              <h1 className="text-sm font-bold text-gray-900 mb-1">{service.title}</h1>
              <p className="text-[10px] text-gray-600 mb-2">{service.description}</p>
              
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">{service.category}</Badge>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">{service.level}</Badge>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">{service.language}</Badge>
                <div className="flex items-center gap-1 text-[10px] text-gray-600">
                  <span>⭐ {service.rating}</span>
                  <span className="text-gray-400">({service.enrollments})</span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-[10px] text-gray-600">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{formatDuration(totalDuration)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Play className="h-3 w-3" />
                  <span>{totalLectures} lectures</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  <span>{service.enrollments} students</span>
                </div>
              </div>
            </div>

            {/* What You Will Learn */}
            {service.whatYouWillLearn && (
              <div className="border-t border-gray-200 pt-3">
                <h2 className="text-xs font-bold text-gray-900 mb-2">What you'll learn</h2>
                <ul className="grid grid-cols-2 gap-1.5">
                  {service.whatYouWillLearn.map((item: string, index: number) => (
                    <li key={index} className="flex items-start gap-1.5 text-[10px] text-gray-700">
                      <span className="text-purple-600 mt-0.5">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Course Content */}
            <div className="border-t border-gray-200 pt-3">
              <h2 className="text-xs font-bold text-gray-900 mb-2">Course Content</h2>
              <div className="text-[10px] text-gray-600 mb-2">
                {service.sections?.length} sections • {totalLectures} lectures • {formatDuration(totalDuration)} total length
              </div>
              
              <div className="space-y-1.5">
                {service.sections?.map((section: any) => (
                  <div key={section.id} className="border border-gray-200 rounded">
                    <button
                      onClick={() => toggleSection(section.id)}
                      className="w-full flex items-center justify-between p-2 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {expandedSections.has(section.id) ? (
                          <ChevronDown className="h-3 w-3 text-gray-600" />
                        ) : (
                          <ChevronUp className="h-3 w-3 text-gray-600" />
                        )}
                        <span className="font-medium text-xs text-gray-900">{section.title}</span>
                        <span className="text-[10px] text-gray-500">({section.lectures.length})</span>
                      </div>
                      <span className="text-[10px] text-gray-500">
                        {Math.round(section.lectures.reduce((sum: number, l: any) => {
                          const [min, sec] = l.duration.split(':').map(Number);
                          return sum + (min * 60 + sec);
                        }, 0) / 60)} min
                      </span>
                    </button>
                    
                    {expandedSections.has(section.id) && (
                      <div className="border-t border-gray-200 bg-gray-50">
                        {section.notes && (
                          <div className="p-2 text-[10px] text-gray-600 italic border-b border-gray-200">
                            {section.notes}
                          </div>
                        )}
                        {section.lectures.map((lecture: any) => (
                          <div
                            key={lecture.id}
                            className="flex items-center justify-between p-2 pl-8 hover:bg-white transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <Play className="h-3 w-3 text-gray-400" />
                              <span className="text-[10px] text-gray-700">{lecture.title}</span>
                            </div>
                            <span className="text-[10px] text-gray-500">{lecture.duration}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Requirements */}
            {service.requirements && (
              <div className="border-t border-gray-200 pt-3">
                <h2 className="text-xs font-bold text-gray-900 mb-2">Requirements</h2>
                <ul className="space-y-1">
                  {service.requirements.map((req: string, index: number) => (
                    <li key={index} className="flex items-start gap-1.5 text-[10px] text-gray-700">
                      <span className="text-purple-600 mt-0.5">•</span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Side Card */}
          <div className="lg:col-span-1">
            <div className="bg-gray-50 border border-gray-200 rounded p-3">
              <div className="aspect-video w-full rounded overflow-hidden mb-2">
                <img
                  src={service.image || "https://via.placeholder.com/400x225"}
                  alt={service.title}
                  className="w-full h-full object-cover"
                />
              </div>
              
              <div className="mb-2">
                <div className="text-base font-bold text-gray-900 mb-2">₹{service.price.toLocaleString()}</div>
              </div>

              <div className="space-y-2 text-[10px] border-t border-gray-200 pt-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Instructor:</span>
                  <span className="font-medium text-gray-900">{service.instructor}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Level:</span>
                  <span className="font-medium text-gray-900">{service.level}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Language:</span>
                  <span className="font-medium text-gray-900">{service.language}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Rating:</span>
                  <span className="font-medium text-gray-900">⭐ {service.rating}</span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
