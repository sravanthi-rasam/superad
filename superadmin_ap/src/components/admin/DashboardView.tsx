import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Users, CreditCard, AlertCircle, TrendingUp, Briefcase, Clock, Loader2 } from "lucide-react";
import { fetchDashboardStats } from "../../features/dashboard/store/api/dashboardAPI.js";

export function DashboardView() {
  const { toast } = useToast();
  
  const { data: statsData, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Prevent duplicate calls on mount
    refetchOnReconnect: false,
    staleTime: Infinity, // Data never becomes stale - use cache forever
    gcTime: 1000 * 60 * 60, // Keep in cache for 1 hour
    retry: (failureCount, error: any) => {
      // Don't retry on 429 or 401 errors
      if (error?.response?.status === 429 || error?.response?.status === 401) {
        return false;
      }
      return false; // No retries to prevent duplicate calls
    },
  });

  useEffect(() => {
    if (error) {
      toast({
        title: "Failed to load dashboard",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const stats = statsData ? [
    { label: "Total Users", value: formatNumber(statsData.totalUsers), change: "", icon: Users, color: "text-blue-600" },
    { label: "Active Admins (B2B)", value: formatNumber(statsData.activeAdmins), change: "", icon: Users, color: "text-purple-600" },
    { label: "Credits Sold", value: formatCurrency(statsData.creditsSold), change: "", icon: CreditCard, color: "text-green-600" },
    { label: "Verifications Pending", value: formatNumber(statsData.verificationsPending), change: "", icon: AlertCircle, color: "text-orange-600" },
    { label: "Active Jobs", value: formatNumber(statsData.activeJobs), change: "", icon: Briefcase, color: "text-indigo-600" },
    { label: "Total Courses", value: formatNumber(statsData.totalCourses), change: "", icon: TrendingUp, color: "text-pink-600" },
    { label: "Total Events", value: formatNumber(statsData.totalEvents), change: "", icon: TrendingUp, color: "text-cyan-600" },
    { label: "Total Webinars", value: formatNumber(statsData.totalWebinars), change: "", icon: TrendingUp, color: "text-amber-600" },
  ] : [];

  // Recent activity removed - can be added later with actual activity logs
  const recentActivity: any[] = [];
  if (isLoading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          <p className="ml-2 text-sm text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header with improved styling */}
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
          <p className="text-[10px] text-gray-600 font-medium mt-1">Overview of platform activities and performance metrics</p>
        </div>
      </div>
      
      {/* Stats Cards - Enhanced with better styling */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border border-gray-200 shadow-md rounded-lg overflow-hidden hover:shadow-lg transition-all">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center`}>
                    <stat.icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-600 font-medium">{stat.label}</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">{stat.value}</p>
                  </div>
                </div>
              </div>
              {stat.change && (
                <p className="text-[10px] text-gray-600 font-medium">
                  <span className={stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'}>
                    {stat.change}
                  </span> from last month
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Activity Card */}
      <Card className="border border-gray-200 shadow-md rounded-lg">
        <CardContent className="p-5">
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-200">
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div>
                  <h2 className="text-sm font-bold text-gray-900">Recent Activity</h2>
                  <p className="text-[10px] text-gray-600 font-medium">Latest actions across the platform</p>
            </div>
          </div>
          <div className="space-y-2.5">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all border-l-4 border-transparent hover:border-blue-300">
                  <div className="w-2.5 h-2.5 rounded-full bg-purple-600 mt-1.5 flex-shrink-0"></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-900 font-medium">{activity.admin}</p>
                    <p className="text-[10px] text-gray-600 font-medium mt-1">{activity.action}</p>
                  </div>
                  <span className="text-[10px] text-gray-600 font-medium">{activity.time}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">No recent activity</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
