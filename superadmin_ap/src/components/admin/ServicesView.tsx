import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, GraduationCap, Radio, Video, Calendar, Edit, Trash2 } from "lucide-react";

// Mock data for services
const initialServices = {
  courses: [
    { id: 1, title: "Full Stack Development Bootcamp", price: 4999, instructor: "John Doe", rating: 4.8, enrollments: 1234, category: "Programming", duration: 240, image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300" },
    { id: 2, title: "Data Science with Python", price: 3999, instructor: "Jane Smith", rating: 4.6, enrollments: 892, category: "Data Science", duration: 180, image: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=300" },
  ],
  webinars: [
    { id: 1, title: "AI in Modern Development", price: 999, host: "Dr. Sarah Chen", scheduledDate: "2024-02-15", registrations: 567, duration: 90, image: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?w=300" },
    { id: 2, title: "Leadership Masterclass", price: 1499, host: "Michael Brown", scheduledDate: "2024-02-20", registrations: 432, duration: 120, image: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=300" },
  ],
  podcasts: [
    { id: 1, title: "Tech Trends 2024", price: 49, host: "Alex Johnson", duration: 45, listeners: 3456, category: "Technology", image: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=300" },
    { id: 2, title: "Career Growth Secrets", price: 75, host: "Maria Garcia", duration: 60, listeners: 2341, category: "Career", image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300" },
  ],
  events: [
    { id: 1, title: "Tech Summit 2024", price: 2499, location: "San Francisco, CA", date: "2024-03-15", attendees: 1200, image: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=300" },
    { id: 2, title: "Developer Conference", price: 1999, location: "New York, NY", date: "2024-04-10", attendees: 800, image: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=300" },
  ],
};

export function ServicesView() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | "Courses" | "Webinar" | "Podcast" | "Events">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [services, setServices] = useState(initialServices);

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case "courses":
        return <GraduationCap className="h-5 w-5" />;
      case "webinars":
      case "webinar":
        return <Video className="h-5 w-5" />;
      case "podcasts":
      case "podcast":
        return <Radio className="h-5 w-5" />;
      case "events":
        return <Calendar className="h-5 w-5" />;
      default:
        return null;
    }
  };

  const handleAddClick = () => {
    navigate("/super-admin/services/add/select");
  };

  const handleCardClick = (type: string, id: number) => {
    navigate(`/super-admin/services/${type}/${id}`);
  };

  const handleEditClick = (e: React.MouseEvent, type: string, id: number) => {
    e.stopPropagation();
    navigate(`/super-admin/services/${type}/${id}/edit`);
  };

  const handleDelete = (type: string, id: number) => {
    const typeKey = type === "course" ? "courses" : type === "webinar" ? "webinars" : type === "podcast" ? "podcasts" : "events";
    setServices((prev) => ({
      ...prev,
      [typeKey]: prev[typeKey as keyof typeof prev].filter((s: any) => s.id !== id),
    }));
  };

  // Filter services based on category and search
  const getFilteredServices = () => {
    let allItems: any[] = [];
    
    if (selectedCategory === "ALL" || selectedCategory === "Courses") {
      allItems = [...allItems, ...services.courses.map(item => ({ ...item, type: "course" }))];
    }
    if (selectedCategory === "ALL" || selectedCategory === "Webinar") {
      allItems = [...allItems, ...services.webinars.map(item => ({ ...item, type: "webinar" }))];
    }
    if (selectedCategory === "ALL" || selectedCategory === "Podcast") {
      allItems = [...allItems, ...services.podcasts.map(item => ({ ...item, type: "podcast" }))];
    }
    if (selectedCategory === "ALL" || selectedCategory === "Events") {
      allItems = [...allItems, ...services.events.map(item => ({ ...item, type: "event" }))];
    }

    if (searchQuery) {
      allItems = allItems.filter(item =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return allItems;
  };

  const filteredServices = getFilteredServices();

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-bold text-gray-900">Services</h1>
          <p className="text-[10px] text-gray-600 font-medium">Manage courses, webinars, podcasts, and events</p>
        </div>
        <Button 
          onClick={handleAddClick}
          className="text-xs h-7 px-3 bg-purple-600 hover:bg-purple-700 text-white gap-1.5"
        >
          <Plus className="h-3 w-3" />
          Add Service
        </Button>
      </div>

      {/* Search and Category Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[150px]">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
          <Input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 h-7 text-xs placeholder:text-[10px] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        
        {/* Category Toggle Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(["ALL", "Courses", "Webinar", "Podcast", "Events"] as const).map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-2.5 py-1 text-[10px] font-medium rounded transition-colors ${
                selectedCategory === category
                  ? "bg-purple-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Services Cards Grid - 4 per row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
        {filteredServices.map((item) => {
          const typeKey = item.type === "course" ? "courses" : item.type === "webinar" ? "webinars" : item.type === "podcast" ? "podcasts" : "events";
          
          return (
            <Card 
              key={`${item.type}-${item.id}`} 
              className="border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden cursor-pointer"
              onClick={() => handleCardClick(item.type, item.id)}
            >
              <div className="relative h-24 bg-gradient-to-br from-purple-100 to-gray-100">
                <img
                  src={item.image || "https://via.placeholder.com/300x200"}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-1 right-1">
                  <div className="bg-white/90 rounded p-0.5">
                    {getCategoryIcon(typeKey.slice(0, -1))}
                  </div>
                </div>
              </div>
              <CardContent className="p-2">
                <h3 className="text-[10px] font-bold text-gray-900 mb-1 line-clamp-2 min-h-[1.5rem]">
                  {item.title}
                </h3>
                <div className="mb-1">
                  {item.instructor && (
                    <p className="text-[9px] text-gray-600 truncate">{item.instructor}</p>
                  )}
                  {item.host && (
                    <p className="text-[9px] text-gray-600 truncate">{item.host}</p>
                  )}
                  {item.rating && (
                    <div className="flex items-center gap-0.5">
                      <span className="text-[9px] text-gray-600">⭐ {item.rating}</span>
                    </div>
                  )}
                </div>
                
                {/* Price Section */}
                <div className="border-t border-gray-200 pt-1.5 flex items-center justify-between">
                  <p className="text-xs font-bold text-gray-900">₹{item.price.toLocaleString()}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => handleEditClick(e, item.type, item.id)}
                    className="h-5 w-5 p-0 border-gray-300"
                  >
                    <Edit className="h-2.5 w-2.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredServices.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-gray-500">No services found</p>
        </div>
      )}
    </div>
  );
}

