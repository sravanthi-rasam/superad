import { useNavigate } from "react-router-dom";
import { GraduationCap, Radio, Video, Calendar, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SelectServiceType() {
  const navigate = useNavigate();

  return (
    <div className="space-y-3">
        <Button
          variant="ghost"
          onClick={() => navigate("/super-admin?view=services")}
          className="text-xs h-7 px-2"
        >
          <ArrowLeft className="h-3 w-3 mr-1" />
          Back
        </Button>
        
        <div className="bg-white rounded-lg shadow-md p-3 border border-gray-200">
          <h1 className="text-sm font-bold text-gray-900 mb-1">Select Service Type</h1>
          <p className="text-[10px] text-gray-600 mb-3">Choose the type of service you want to create</p>
          
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => navigate("/super-admin/services/add/course")}
              className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded hover:border-purple-500 hover:bg-purple-50 transition-colors"
            >
              <GraduationCap className="h-6 w-6 text-purple-600 mb-1.5" />
              <span className="text-xs font-medium text-gray-900">Course</span>
            </button>
            <button
              onClick={() => navigate("/super-admin/services/add/webinar")}
              className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded hover:border-purple-500 hover:bg-purple-50 transition-colors"
            >
              <Video className="h-6 w-6 text-purple-600 mb-1.5" />
              <span className="text-xs font-medium text-gray-900">Webinar</span>
            </button>
            <button
              onClick={() => navigate("/super-admin/services/add/podcast")}
              className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded hover:border-purple-500 hover:bg-purple-50 transition-colors"
            >
              <Radio className="h-6 w-6 text-purple-600 mb-1.5" />
              <span className="text-xs font-medium text-gray-900">Podcast</span>
            </button>
            <button
              onClick={() => navigate("/super-admin/services/add/event")}
              className="flex flex-col items-center justify-center p-4 border border-gray-200 rounded hover:border-purple-500 hover:bg-purple-50 transition-colors"
            >
              <Calendar className="h-6 w-6 text-purple-600 mb-1.5" />
              <span className="text-xs font-medium text-gray-900">Event</span>
            </button>
          </div>
        </div>
    </div>
  );
}

