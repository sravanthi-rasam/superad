import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AddCourseForm } from "@/features/services/forms/AddCourseForm";
import { AddWebinarForm } from "@/features/services/forms/AddWebinarForm";
import { AddPodcastForm } from "@/features/services/forms/AddPodcastForm";
import { AddEventForm } from "@/features/services/forms/AddEventForm";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

// Mock service data for editing - should match ServiceDetail mock data
const mockServiceData: Record<string, any> = {
  "course-1": {
    title: "Full Stack Development Bootcamp",
    instructor: "John Doe",
    category: "Programming",
    price: "4999",
    duration: "240",
    level: "Beginner",
    language: "English",
    description: "Learn full stack development with modern technologies including React, Node.js, MongoDB, and more. This comprehensive bootcamp will take you from beginner to advanced level.",
    whatYouWillLearn: "Master React and Node.js\nBuild RESTful APIs\nDatabase design and management\nDeploy applications to production\nGit and version control\nTesting and debugging",
    requirements: "Basic programming knowledge\nComputer with internet connection\nWillingness to learn",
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
  }
};

export default function AddServiceForm() {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  // Get initial data for edit mode - in real app, fetch from API
  const initialData = isEditMode && id ? mockServiceData[`${type}-${id}`] : null;

  const handleSubmit = (data: any) => {
    console.log("Form submitted:", data);
    // Handle save logic here
    navigate("/super-admin?view=services");
  };

  const handleCancel = () => {
    navigate("/super-admin?view=services");
  };

  const getTitle = () => {
    if (isEditMode) {
      return `Edit ${type?.charAt(0).toUpperCase() + type?.slice(1)}`;
    }
    return `Add New ${type?.charAt(0).toUpperCase() + type?.slice(1)}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={handleCancel}
          className="text-xs h-7 px-2"
        >
          <ArrowLeft className="h-3 w-3 mr-1" />
          Back
        </Button>
      </div>
      
      <div className="bg-white rounded-lg shadow-md p-3 border border-gray-200">
        <h1 className="text-sm font-bold text-gray-900 mb-3">{getTitle()}</h1>
        
        {type === "course" && (
          <AddCourseForm 
            onSubmit={handleSubmit} 
            onCancel={handleCancel}
            initialData={initialData}
          />
        )}
        {type === "webinar" && (
          <AddWebinarForm 
            onSubmit={handleSubmit} 
            onCancel={handleCancel}
            initialData={initialData}
          />
        )}
        {type === "podcast" && (
          <AddPodcastForm 
            onSubmit={handleSubmit} 
            onCancel={handleCancel}
            initialData={initialData}
          />
        )}
        {type === "event" && (
          <AddEventForm 
            onSubmit={handleSubmit} 
            onCancel={handleCancel}
            initialData={initialData}
          />
        )}
      </div>
    </div>
  );
}
