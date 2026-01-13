import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Search, Edit, Eye, Users, Briefcase, Radio, Video } from "lucide-react";

const courses = [
  {
    id: 1,
    title: "Full Stack Development Bootcamp",
    category: "Programming",
    duration: 240,
    credits: 500,
    enrollments: 1234,
    rating: 4.8,
    instructor: "John Doe",
    status: "published"
  },
  {
    id: 2,
    title: "Data Science with Python",
    category: "Data Science",
    duration: 180,
    credits: 400,
    enrollments: 892,
    rating: 4.6,
    instructor: "Jane Smith",
    status: "published"
  },
];

const podcasts = [
  {
    id: 1,
    title: "Tech Trends 2024",
    host: "Alex Johnson",
    duration: 45,
    credits: 50,
    listeners: 3456,
    rating: 4.9,
    category: "Technology",
    status: "published"
  },
  {
    id: 2,
    title: "Career Growth Secrets",
    host: "Maria Garcia",
    duration: 60,
    credits: 75,
    listeners: 2341,
    rating: 4.7,
    category: "Career",
    status: "published"
  },
];

const jobs = [
  {
    id: 1,
    title: "Senior Software Engineer",
    company: "Tech Corp",
    type: "internal",
    location: "San Francisco, CA",
    employmentType: "full_time",
    applications: 45,
    status: "active"
  },
  {
    id: 2,
    title: "Product Manager",
    company: "External Partner Ltd",
    type: "external",
    location: "Remote",
    employmentType: "full_time",
    applications: 67,
    status: "active"
  },
];

const webinars = [
  {
    id: 1,
    title: "AI in Modern Development",
    host: "Dr. Sarah Chen",
    scheduledDate: "2024-02-15 14:00",
    duration: 90,
    credits: 100,
    registrations: 567,
    capacity: 1000,
    status: "upcoming"
  },
  {
    id: 2,
    title: "Leadership Masterclass",
    host: "Michael Brown",
    scheduledDate: "2024-02-20 16:00",
    duration: 120,
    credits: 150,
    registrations: 432,
    capacity: 500,
    status: "upcoming"
  },
];

const enrollments = [
  {
    id: 1,
    contentType: "course",
    contentTitle: "Full Stack Development Bootcamp",
    userName: "Alice Johnson",
    email: "alice@example.com",
    stage: "in_progress",
    progress: 45,
    enrolledAt: "2024-01-10",
    creditsUsed: 500
  },
  {
    id: 2,
    contentType: "podcast",
    contentTitle: "Tech Trends 2024",
    userName: "Bob Smith",
    email: "bob@example.com",
    stage: "completed",
    progress: 100,
    enrolledAt: "2024-01-12",
    creditsUsed: 50
  },
  {
    id: 3,
    contentType: "webinar",
    contentTitle: "AI in Modern Development",
    userName: "Carol White",
    email: "carol@example.com",
    stage: "registered",
    progress: 0,
    enrolledAt: "2024-01-15",
    creditsUsed: 100
  },
];

export function CourseManagementView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContent, setSelectedContent] = useState<any>(null);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Content Management (B2C)</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">Manage courses, podcasts, jobs, and webinars</p>
        </div>
      </div>

      <Tabs defaultValue="courses" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="courses">Courses</TabsTrigger>
          <TabsTrigger value="podcasts">Podcasts</TabsTrigger>
          <TabsTrigger value="jobs">Jobs</TabsTrigger>
          <TabsTrigger value="webinars">Webinars</TabsTrigger>
          <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
        </TabsList>

        <TabsContent value="courses" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-gray-900">Courses</CardTitle>
                <Button className="text-sm h-10 px-4 bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-md hover:shadow-lg transition-all">
                  <Plus className="h-4 w-4" />
                  Add Course
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Title</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Category</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Duration</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Credits</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Enrollments</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Rating</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {courses.map((course) => (
                      <tr key={course.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">{course.title}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{course.category}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{course.duration}h</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{course.credits}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{course.enrollments}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">⭐ {course.rating}</td>
                        <td className="px-4 py-4">
                          <Badge className={`text-[10px] px-2 py-0.5 ${
                            course.status === "published" 
                              ? "bg-green-100 text-green-700 border-green-300" 
                              : "bg-gray-100 text-gray-600 border-gray-300"
                          }`}>
                            {course.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                              <Edit className="h-3 w-3" />
                            </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="secondary" onClick={() => setSelectedContent(course)}>
                                <Users className="h-3 w-3 mr-1" />
                                Students
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl">
                              <DialogHeader>
                                <DialogTitle>Students - {selectedContent?.title}</DialogTitle>
                              </DialogHeader>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Student</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Progress</TableHead>
                                    <TableHead>Enrolled</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {enrollments
                                    .filter(e => e.contentType === "course")
                                    .map((enrollment) => (
                                      <TableRow key={enrollment.id}>
                                        <TableCell>{enrollment.userName}</TableCell>
                                        <TableCell>{enrollment.email}</TableCell>
                                        <TableCell>{enrollment.progress}%</TableCell>
                                        <TableCell>{enrollment.enrolledAt}</TableCell>
                                      </TableRow>
                                    ))}
                                </TableBody>
                              </Table>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="podcasts" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Radio className="h-5 w-5" />
                  Podcasts
                </CardTitle>
                <Button className="text-sm h-10 px-4 bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-md hover:shadow-lg transition-all">
                  <Plus className="h-4 w-4" />
                  Add Podcast
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Title</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Host</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Duration</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Credits</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Listeners</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Rating</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {podcasts.map((podcast) => (
                      <tr key={podcast.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">{podcast.title}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{podcast.host}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{podcast.duration}m</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{podcast.credits}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{podcast.listeners}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">⭐ {podcast.rating}</td>
                        <td className="px-4 py-4">
                          <Badge className="bg-green-100 text-green-700 border-green-300 text-[10px] px-2 py-0.5">{podcast.status}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                                  <Users className="h-3 w-3 mr-1" />
                                  Listeners
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl">
                                <DialogHeader>
                                  <DialogTitle className="text-sm font-bold text-gray-900">Listeners - {podcast.title}</DialogTitle>
                                </DialogHeader>
                                <div className="overflow-x-auto">
                                  <table className="w-full">
                                    <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                                      <tr>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Listener</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Email</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Date</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                      {enrollments
                                        .filter(e => e.contentType === "podcast")
                                        .map((enrollment) => (
                                          <tr key={enrollment.id} className="hover:bg-purple-50/50 transition-all">
                                            <td className="px-4 py-4 text-xs font-semibold text-gray-900">{enrollment.userName}</td>
                                            <td className="px-4 py-4 text-xs text-gray-700">{enrollment.email}</td>
                                            <td className="px-4 py-4">
                                              <Badge className="text-[10px] px-2 py-0.5 bg-purple-100 text-purple-700 border-purple-300">{enrollment.stage}</Badge>
                                            </td>
                                            <td className="px-4 py-4 text-xs text-gray-600">{enrollment.enrolledAt}</td>
                                          </tr>
                                        ))}
                                    </tbody>
                                  </table>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Jobs (Internal & External)
                </CardTitle>
                <Button className="text-sm h-10 px-4 bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-md hover:shadow-lg transition-all">
                  <Plus className="h-4 w-4" />
                  Post Job
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Title</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Company</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Type</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Location</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Employment</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Applications</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">{job.title}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{job.company}</td>
                        <td className="px-4 py-4">
                          <Badge variant="outline" className={`text-[10px] px-2 py-0.5 ${
                            job.type === "internal" 
                              ? "bg-purple-100 text-purple-700 border-purple-300" 
                              : "border-gray-300 text-gray-700"
                          }`}>
                            {job.type}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{job.location}</td>
                        <td className="px-4 py-4">
                          <Badge variant="outline" className="text-xs px-2.5 py-1 border-gray-300 text-gray-700">{job.employmentType.replace('_', ' ')}</Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{job.applications}</td>
                        <td className="px-4 py-4">
                          <Badge className="bg-green-100 text-green-700 border-green-300 text-[10px] px-2 py-0.5">{job.status}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                              <Users className="h-3 w-3 mr-1" />
                              Applicants
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webinars" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Video className="h-5 w-5" />
                  Webinars
                </CardTitle>
                <Button className="text-sm h-10 px-4 bg-purple-600 hover:bg-purple-700 text-white gap-2 shadow-md hover:shadow-lg transition-all">
                  <Plus className="h-4 w-4" />
                  Schedule Webinar
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Title</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Host</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Scheduled Date</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Duration</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Credits</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Registrations</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Capacity</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {webinars.map((webinar) => (
                      <tr key={webinar.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">{webinar.title}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{webinar.host}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{webinar.scheduledDate}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{webinar.duration}m</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{webinar.credits}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{webinar.registrations}/{webinar.capacity}</td>
                        <td className="px-4 py-4">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-purple-600 h-2 rounded-full" 
                              style={{ width: `${(webinar.registrations / webinar.capacity) * 100}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <Badge className="bg-purple-100 text-purple-700 border-purple-300 text-xs px-2.5 py-1">{webinar.status}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline" className="text-xs h-7 border-gray-300 hover:bg-gray-50">
                                  <Users className="h-3 w-3 mr-1" />
                                  Attendees
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl">
                                <DialogHeader>
                                  <DialogTitle className="text-sm font-bold text-gray-900">Registered Attendees - {webinar.title}</DialogTitle>
                                </DialogHeader>
                                <div className="overflow-x-auto">
                                  <table className="w-full">
                                    <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                                      <tr>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Attendee</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Email</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Status</th>
                                        <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Registered</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                      {enrollments
                                        .filter(e => e.contentType === "webinar")
                                        .map((enrollment) => (
                                          <tr key={enrollment.id} className="hover:bg-purple-50/50 transition-all">
                                            <td className="px-4 py-4 text-xs font-semibold text-gray-900">{enrollment.userName}</td>
                                            <td className="px-4 py-4 text-xs text-gray-700">{enrollment.email}</td>
                                            <td className="px-4 py-4">
                                              <Badge className="text-[10px] px-2 py-0.5 bg-purple-100 text-purple-700 border-purple-300">{enrollment.stage}</Badge>
                                            </td>
                                            <td className="px-4 py-4 text-xs text-gray-600">{enrollment.enrolledAt}</td>
                                          </tr>
                                        ))}
                                    </tbody>
                                  </table>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="enrollments" className="space-y-4">
          <Card className="border border-gray-200 shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-gray-900">All Enrollments & Purchases</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-gray-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">User</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Email</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Content Type</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Content Title</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Stage</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Progress</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Credits Used</th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold text-gray-700">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {enrollments.map((enrollment) => (
                      <tr key={enrollment.id} className="hover:bg-purple-50/50 transition-all border-l-4 border-transparent hover:border-purple-300">
                        <td className="px-4 py-4 text-xs font-semibold text-gray-900">{enrollment.userName}</td>
                        <td className="px-4 py-4 text-xs text-gray-700">{enrollment.email}</td>
                        <td className="px-4 py-4">
                          <Badge variant="outline" className="capitalize text-[10px] px-2 py-0.5 border-gray-300 text-gray-700">{enrollment.contentType}</Badge>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{enrollment.contentTitle}</td>
                        <td className="px-4 py-4">
                          <Badge 
                            className={`text-[10px] px-2 py-0.5 ${
                              enrollment.stage === "completed" 
                                ? "bg-green-100 text-green-700 border-green-300" 
                                : enrollment.stage === "in_progress"
                                ? "bg-purple-100 text-purple-700 border-purple-300"
                                : "bg-gray-100 text-gray-600 border-gray-300"
                            }`}
                          >
                            {enrollment.stage.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-purple-600 h-2 rounded-full" 
                                style={{ width: `${enrollment.progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-gray-600">{enrollment.progress}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-gray-700">{enrollment.creditsUsed}</td>
                        <td className="px-4 py-4 text-xs text-gray-600">{enrollment.enrolledAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
