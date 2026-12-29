"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MdWork, MdArticle, MdImage, MdArrowForward,MdMessage } from "react-icons/md"; // Example icons
import { getAllProjects } from "@/services/ProjectService";
import { getAllBlogs } from "@/services/BlogService";
import { getAllBanners } from "@/services/BannerService";
import { getAllContacts } from "@/services/ContactService";

interface DashboardStats {
  activeProjects: number;
  totalProjects: number;
  activeBlogs: number;
  totalBlogs: number;
  activeBanners: number;
  totalBanners: number;
  activeContacts: number;
  totalContacts: number;
}

const ProjectIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 19H7v-2h2v2zm0-4H7v-2h2v2zm0-4H7V9h2v2zm0-4H7V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z" />
  </svg>
);

const DashboardPage = () => {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats>({
    activeProjects: 0,
    totalProjects: 0,
    activeBlogs: 0,
    totalBlogs: 0,
    activeBanners: 0,
    totalBanners: 0,
    activeContacts: 0,
    totalContacts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projectsRes, blogsRes, bannersRes, contactsRes] = await Promise.all([
          getAllProjects(),
          getAllBlogs(),
          getAllBanners(),
          getAllContacts(),
        ]);

        const projects = projectsRes.data?.data || [];
        const blogs = blogsRes.data?.data || [];
        const banners = bannersRes.data?.data || [];
        const contacts = contactsRes.data?.data || [];

        setStats({
          activeProjects: projects.filter((p) => p.isActive).length,
          totalProjects: projects.length,
          activeBlogs: blogs.filter((b) => b.isActive).length,
          totalBlogs: blogs.length,
          activeBanners: banners.filter((b) => b.isActive).length,
          totalBanners: banners.length,
          activeContacts: contacts.length,
          totalContacts: contacts.length,
        });
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const cards = [
    {
      title: "Projects",
      count: stats.activeProjects,
      total: stats.totalProjects,
      icon: <ProjectIcon className="h-8 w-8 text-white" />,
      color: "bg-blue-500",
      link: "/project",
    },
    {
      title: "Blogs",
      count: stats.activeBlogs,
      total: stats.totalBlogs,
      icon: <MdArticle className="h-8 w-8 text-white" />,
      color: "bg-emerald-500",
      link: "/blogs",
    },
    {
      title: "Banners",
      count: stats.activeBanners,
      total: stats.totalBanners,
      icon: <MdImage className="h-8 w-8 text-white" />,
      color: "bg-violet-500",
      link: "/banners",
    },
    {
      title: "Queries",
      count: stats.activeContacts,
      total: stats.totalContacts,
      icon: <MdMessage className="h-8 w-8 text-white" />,
      color: "bg-orange-500",
      link: "/query",
    },
  ];

  if (loading) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-primary"></div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
      <h1 className="mb-8 text-2xl font-bold text-primary">
        Dashboard
      </h1>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card, index) => (
          <div
            key={index}
            onClick={() => router.push(card.link)}
            className="group relative cursor-pointer border overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:bg-gray-800"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {card.title}
                </p>
                <h3 className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                  {card.count}
                </h3>
                <p className="mt-1 text-xs text-gray-400">
                  Total: {card.total}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl shadow-lg transition-transform duration-300 group-hover:scale-110 ${card.color}`}
              >
                {card.icon}
              </div>
            </div>

            <div className="mt-4 flex items-center text-sm font-medium text-gray-500 transition-colors group-hover:text-primary dark:text-gray-400 dark:group-hover:text-primary-400">
              <span>View Details</span>
              <MdArrowForward className="ml-1 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardPage;
