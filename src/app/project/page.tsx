"use client";

import React, { useState, useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Badge from "@/components/ui/Badge";
import Table, { Column } from "@/components/ui/table";
import CommonDialog from "@/components/ui/Dialogbox";
import Tooltip from "@/components/ui/Tooltip";
import { MdModeEdit, MdDelete, MdChevronLeft, MdChevronRight } from "react-icons/md";
import Button from "@/components/ui/Button";
import { getAllProjects, Project, updateProject, deleteProject } from "@/services/ProjectService";
import { toast } from "react-hot-toast";
import Image from "next/image";
import { EyeIcon } from "@/components/Layouts/sidebar/icons";
import { useAppDispatch } from "@/Store/hooks";
import { RootState } from "@/Store/Store";
import { setProjects, setCurrentProject } from "@/Store/Slice/projectSlice";
import { getImages } from "@/lib/utils";
import ToggleSwitch from "@/components/ui/Toggle";
import { useSelector } from "react-redux";
import EmptyState from "@/components/EmptyState";
import Pagination from "@/components/ui/Pagination";
interface ActionState {
  success: boolean;
  error: string | null;
  data: Project[] | null;
}

const initialState: ActionState = {
  success: false,
  error: null,
  data: null,
};

const fetchProjectsAction = async (prevState: ActionState): Promise<ActionState> => {
  try {
    const response = await getAllProjects();
    if (response.data?.data) {
      return { success: true, error: null, data: response.data.data };
    }
    return { success: false, error: "Failed to fetch projects", data: null };
  } catch (err: any) {
    return {
      success: false,
      error: err.response?.data?.message || "Failed to fetch projects",
      data: null,
    };
  }
};

const ProjectList: React.FC = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const projects = useSelector((state: RootState) => state.project.projects);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(projects.length / itemsPerPage) || 1;
  const paginatedProjects = projects.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [projects.length, totalPages, currentPage]);

  const [viewProject, setViewProject] = useState<Project | null>(null);
  const [imagePreview, setImagePreview] = useState<{
    isOpen: boolean;
    images: string[];
    currentIndex: number;
  }>({
    isOpen: false,
    images: [],
    currentIndex: 0,
  });

  const handleImageClick = (images: string[], index: number) => {
    setImagePreview({
      isOpen: true,
      images,
      currentIndex: index,
    });
  };

  const handleCloseImagePreview = () => {
    setImagePreview((prev) => ({ ...prev, isOpen: false }));
  };

  const handleNextImage = () => {
    setImagePreview((prev) => ({
      ...prev,
      currentIndex: (prev.currentIndex + 1) % prev.images.length,
    }));
  };

  const handlePrevImage = () => {
    setImagePreview((prev) => ({
      ...prev,
      currentIndex: (prev.currentIndex - 1 + prev.images.length) % prev.images.length,
    }));
  };
  const [state, formAction, isPending] = useActionState(fetchProjectsAction, initialState);

  // Fetch projects on mount
  useEffect(() => {
    const form = document.getElementById("fetch-projects-form") as HTMLFormElement;
    if (form) {
      form.requestSubmit();
    }
  }, []);

  // Store projects in Redux when fetched
  useEffect(() => {
    if (state.success && state.data) {
      dispatch(setProjects(state.data));
    }
  }, [state, dispatch]);

  const handleViewProject = (project: Project) => {
    setViewProject(project);
    dispatch(setCurrentProject(project));
  };

  const handleCloseViewModal = () => {
    setViewProject(null);
    dispatch(setCurrentProject(null));
  };

  const handleStatusToggle = async (project: Project) => {
    try {
      const formData = new FormData();
      formData.append("isActive", String(!project.isActive));
      const response = await updateProject(project._id, formData);
      if (response.status === 200) {
        toast.success("Project status updated successfully");
        try {
          const verifyResponse = await getAllProjects();
          if (verifyResponse.data?.data) {
            dispatch(setProjects(verifyResponse.data.data));
          }
        } catch (fetchError) {
          console.error("Failed to refresh projects", fetchError);
        }
      } else {
        toast.error("Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Error updating status");
    }
  };

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; projectId: string | null }>({
    isOpen: false,
    projectId: null,
  });

  const openDeleteModal = (id: string) => {
    setDeleteModal({ isOpen: true, projectId: id });
  };

  const closeDeleteModal = () => {
    setDeleteModal({ isOpen: false, projectId: null });
  };

  const confirmDelete = async () => {
    if (!deleteModal.projectId) return;

    try {
      const response = await deleteProject(deleteModal.projectId);
      if (response.status === 200) {
        toast.success("Project deleted successfully");
        dispatch(setProjects(projects.filter((p: Project) => p._id !== deleteModal.projectId)));
        closeDeleteModal();
      } else {
        toast.error("Failed to delete project");
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      toast.error("Error deleting project");
    }
  };

  const columns: Column<Project>[] = [
    {
      title: "SR.NO",
      key: "index",
      render: (item, index) => (currentPage - 1) * itemsPerPage + index + 1,
    },
    {
      title: "Image",
      key: "projectImages",
      render: (item) => (
        <div
          className="w-16 h-16 relative rounded overflow-hidden cursor-pointer"
          onClick={() => handleImageClick(item.projectImages, 0)}
        >
          <Image
            src={getImages(item.projectImages[0])}
            alt={item.title}
            fill
            className="object-cover"
            unoptimized
          />
        </div>
      ),
    },
    {
      title: "Title",
      key: "title",
      render: (item) => (
        <div className="line-clamp-1 max-w-40" title={item.title}>
          {item.title}
        </div>
      ),
    },
    {
      title: "Category",
      key: "category",
      render: (item) => (
        <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 capitalize">
          {item.category}
        </span>
      ),
    },
    {
      title: "Featured",
      key: "featured",
      align: "center",
      render: (item) => (
        item.featured ? (
          <Badge label="Featured" color="purple" size="sm" />
        ) : (
          <span className="text-gray-400 text-xs">-</span>
        )
      ),
    },
    {
      title: "Location",
      key: "location",
      render: (item) => (
        <div className="line-clamp-1 max-w-32" title={item.location}>
          {item.location}
        </div>
      ),
    },
    {
      title: "Status",
      key: "isActive",
      render: (item) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${item.isActive
            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
            : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
            }`}
        >
          {item.isActive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      title: "Date",
      key: "date",
      render: (item) => {
        const date = new Date(item.createdAt);
        return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
      },
    },
    {
      title: "Actions",
      key: "actions",
      align: "center",
      render: (item) => (
        <div className="flex justify-center items-center gap-2">
          <button
            onClick={() => handleViewProject(item)}
            className="cursor-pointer text-gray-600 hover:text-gray-700"
            aria-label="View project"
          >
            <Tooltip content="View project">
              <EyeIcon className="h-5 w-5" />
            </Tooltip>
          </button>
          <button
            onClick={() => router.push(`/create-project?id=${item._id}`)}
            className="cursor-pointer text-gray-600 hover:text-gray-700"
            aria-label="Edit project"
          >
            <Tooltip content="Edit project">
              <MdModeEdit className="h-5 w-5" />
            </Tooltip>
          </button>
          <button
            onClick={() => openDeleteModal(item._id)}
            className="cursor-pointer text-red-500 hover:text-red-700"
            aria-label="Delete project"
          >
            <Tooltip content="Delete project">
              <MdDelete className="h-5 w-5" />
            </Tooltip>
          </button>
          <ToggleSwitch
            checked={item.isActive}
            onChange={() => handleStatusToggle(item)}
          />
        </div>
      ),
    },
  ];

  // Hidden form for useActionState
  const HiddenForm = () => (
    <form id="fetch-projects-form" action={formAction} className="hidden">
      <button type="submit">Fetch</button>
    </form>
  );

  if (isPending) {
    return (
      <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
        <HiddenForm />
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
            Manage Projects
          </h1>
        </div>
        <div className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (state.error && !state.success) {
    return (
      <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
        <HiddenForm />
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
            Manage Projects
          </h1>
        </div>
        <div className="text-center py-10">
          <p className="text-red-500 mb-4">{state.error}</p>
          <button
            onClick={() => {
              const form = document.getElementById("fetch-projects-form") as HTMLFormElement;
              if (form) form.requestSubmit();
            }}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
      <HiddenForm />
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
          Manage Projects ({projects.length})
        </h1>
        <Button
          variant="primary"
          onClick={() => router.push("/create-project")}
        >
          + Add New Project
        </Button>
      </div>
      <div className="overflow-x-auto">
        {projects.length === 0 ? (
          <EmptyState message="No projects found." />
        ) : (
          <Table
            columns={columns}
            data={paginatedProjects}
            className="min-w-full dark:divide-gray-700"
          />
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex justify-center">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      )}

      {/* View Project Modal */}
      <CommonDialog
        isOpen={!!viewProject}
        onClose={handleCloseViewModal}
        title="Project Details"
        size="lg"
      >
        {viewProject && (
          <div className="space-y-4">
            {/* {viewProject.projectImages && viewProject.projectImages.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  Project Images
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {viewProject.projectImages.map((image, index) => (
                    <div
                      key={index}
                      className="relative h-36 rounded overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => handleImageClick(viewProject.projectImages, index)}
                    >
                      <Image
                        src={getImages(image)}
                        alt={`${viewProject.title} - ${index + 1}`}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  ))}
                </div>
              </div>
            )} */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Title</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                  {viewProject.title || "-"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Category</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-gray-100 capitalize">
                  {viewProject.category || "-"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Location</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                  {viewProject.location || "-"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</h3>
                <span
                  className={`mt-1 inline-block px-2 py-1 rounded-full text-xs font-medium ${viewProject.isActive
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                >
                  {viewProject.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Created Date</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                  {viewProject.createdAt ? new Date(viewProject.createdAt).toLocaleDateString() : "-"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Featured</h3>
                <div className="mt-1">
                  {viewProject.featured ? (
                    <Badge label="Featured" color="purple" size="sm" />
                  ) : (
                    <span className="text-sm text-gray-900 dark:text-gray-100">-</span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Description</h3>
              <div
                className="mt-1 text-sm text-gray-900 p-3 max-h-56 overflow-y-auto prose prose-sm dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: viewProject.description || "-" }}
              />
            </div>
          </div>
        )}
      </CommonDialog>

      {/* Image Preview Dialog */}
      <CommonDialog
        isOpen={imagePreview.isOpen}
        onClose={handleCloseImagePreview}
        title="Image Preview"
        size="lg"
      >
        <div className="relative w-full h-[60vh] flex items-center justify-center bg-black/5 rounded-lg overflow-hidden group">
          {imagePreview.images.length > 0 && (
            <Image
              src={getImages(imagePreview.images[imagePreview.currentIndex])}
              alt={`Preview ${imagePreview.currentIndex + 1}`}
              fill
              className="object-contain"
              unoptimized
            />
          )}

          {/* Navigation Buttons */}
          {imagePreview.images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevImage();
                }}
                className="absolute left-2 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                aria-label="Previous image"
              >
                <MdChevronLeft size={30} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextImage();
                }}
                className="absolute right-2 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                aria-label="Next image"
              >
                <MdChevronRight size={30} />
              </button>

              {/* Indicator */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm backdrop-blur-sm">
                {imagePreview.currentIndex + 1} / {imagePreview.images.length}
              </div>
            </>
          )}
        </div>
      </CommonDialog>
      {/* Delete Confirmation Dialog */}
      <CommonDialog
        isOpen={deleteModal.isOpen}
        onClose={closeDeleteModal}
        title="Delete Project"
        size="md"
      >
        <div className="flex flex-col items-center justify-center p-4">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600 dark:bg-red-900/30 dark:text-red-400">
            <MdDelete size={24} />
          </div>
          <p className="text-center text-gray-600 dark:text-gray-300">
            Are you sure you want to delete this project?
          </p>
          <div className="flex justify-end gap-3 w-full mt-6">
            <Button
              variant="secondary"
              onClick={closeDeleteModal}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmDelete}
            >
              Delete
            </Button>
          </div>
        </div>
      </CommonDialog>
    </div>
  );
};

export default ProjectList;
