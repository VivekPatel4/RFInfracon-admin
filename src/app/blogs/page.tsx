"use client";

import React, { useState, useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Table, { Column } from "@/components/ui/table";
import CommonDialog from "@/components/ui/Dialogbox";
import Tooltip from "@/components/ui/Tooltip";
import { MdModeEdit, MdDelete, MdChevronLeft, MdChevronRight } from "react-icons/md";
import Button from "@/components/ui/Button";
import { getAllBlogs, Blog, updateBlog, deleteBlog } from "@/services/BlogService";
import { toast } from "react-hot-toast";
import Image from "next/image";
import { EyeIcon } from "@/components/Layouts/sidebar/icons";
import { getImages } from "@/lib/utils";
import ToggleSwitch from "@/components/ui/Toggle";
import EmptyState from "@/components/EmptyState";
import Pagination from "@/components/ui/Pagination";

interface ActionState {
  success: boolean;
  error: string | null;
  data: Blog[] | null;
}

const initialState: ActionState = {
  success: false,
  error: null,
  data: null,
};

const fetchBlogsAction = async (prevState: ActionState): Promise<ActionState> => {
  try {
    const response = await getAllBlogs();
    if (response.data?.data) {
      return { success: true, error: null, data: response.data.data };
    }
    return { success: false, error: "Failed to fetch blogs", data: null };
  } catch (err: any) {
    return {
      success: false,
      error: err.response?.data?.message || "Failed to fetch blogs",
      data: null,
    };
  }
};

const BlogList: React.FC = () => {
  const router = useRouter();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(blogs.length / itemsPerPage) || 1;
  const paginatedBlogs = blogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [blogs.length, totalPages, currentPage]);

  const [viewBlog, setViewBlog] = useState<Blog | null>(null);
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
  const [state, formAction, isPending] = useActionState(fetchBlogsAction, initialState);

  // Fetch blogs on mount
  useEffect(() => {
    const form = document.getElementById("fetch-blogs-form") as HTMLFormElement;
    if (form) {
      form.requestSubmit();
    }
  }, []);

  // Store blogs in local state when fetched
  useEffect(() => {
    if (state.success && state.data) {
      setBlogs(state.data);
    }
  }, [state]);

  const handleViewBlog = (blog: Blog) => {
    setViewBlog(blog);
  };

  const handleCloseViewModal = () => {
    setViewBlog(null);
  };

  const handleStatusToggle = async (blog: Blog) => {
    try {
      const formData = new FormData();
      formData.append("isActive", String(!blog.isActive));
      const response = await updateBlog(blog._id, formData);
      if (response.status === 200) {
        toast.success("Blog status updated successfully");
        setBlogs((prevBlogs) =>
          prevBlogs.map((b) =>
            b._id === blog._id ? { ...b, isActive: !b.isActive } : b
          )
        );
      } else {
        toast.error("Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Error updating status");
    }
  };

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; blogId: string | null }>({
    isOpen: false,
    blogId: null,
  });

  const openDeleteModal = (id: string) => {
    setDeleteModal({ isOpen: true, blogId: id });
  };

  const closeDeleteModal = () => {
    setDeleteModal({ isOpen: false, blogId: null });
  };

  const confirmDelete = async () => {
    if (!deleteModal.blogId) return;

    try {
      const response = await deleteBlog(deleteModal.blogId);
      if (response.status === 200) {
        toast.success("Blog deleted successfully");
        setBlogs((prevBlogs) => prevBlogs.filter((b) => b._id !== deleteModal.blogId));
        closeDeleteModal();
      } else {
        toast.error("Failed to delete blog");
      }
    } catch (error) {
      console.error("Error deleting blog:", error);
      toast.error("Error deleting blog");
    }
  };

  const columns: Column<Blog>[] = [
    {
      title: "SR.NO",
      key: "index",
      render: (item, index) => (currentPage - 1) * itemsPerPage + index + 1,
    },
    {
      title: "Image",
      key: "blogImages",
      render: (item) => {
        const images =
          ["alternative", "card", "center"].includes(item.formate)
            ? item.items?.map((i) => i.image).filter(Boolean) || []
            : item.blogImages?.map((img) => img.url).filter(Boolean) || [];

        return (
          <div
            className="w-16 h-16 relative rounded overflow-hidden cursor-pointer"
            onClick={() => handleImageClick(images, 0)}
          >
            {images.length > 0 ? (
              <Image
                src={getImages(images[0])}
                alt={item.title}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-500">
                No Image
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Image Alt",
      key: "imageAlt",
      render: (item) => {
        const alts =
          ["alternative", "card", "center"].includes(item.formate)
            ? item.items?.map((i) => i.imageAlt).filter(Boolean) || []
            : item.blogImages?.map((img) => img.imageAlt).filter(Boolean) || [];

        return (
          <div className="line-clamp-2 max-w-40 text-xs text-gray-500" title={alts.join(", ")}>
            {alts.length > 0 ? alts[0] : "-"}
            {alts.length > 1 && <span className="ml-1 text-blue-500">+{alts.length - 1}</span>}
          </div>
        );
      },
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
        <div className="flex flex-wrap gap-1">
          {item.category ? (
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 capitalize">
              {item.category}
            </span>
          ) : (
            <span className="text-gray-500">-</span>
          )}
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
        const date = new Date(item.date || item.createdAt);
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
            onClick={() => handleViewBlog(item)}
            className="cursor-pointer text-gray-600 hover:text-gray-700"
            aria-label="View blog"
          >
            <Tooltip content="View blog">
              <EyeIcon className="h-5 w-5" />
            </Tooltip>
          </button>
          <button
            onClick={() => router.push(`/create-blog?id=${item._id}`)}
            className="cursor-pointer text-gray-600 hover:text-gray-700"
            aria-label="Edit blog"
          >
            <Tooltip content="Edit blog">
              <MdModeEdit className="h-5 w-5" />
            </Tooltip>
          </button>
          <button
            onClick={() => openDeleteModal(item._id)}
            className="cursor-pointer text-red-500 hover:text-red-700"
            aria-label="Delete blog"
          >
            <Tooltip content="Delete blog">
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
    <form id="fetch-blogs-form" action={formAction} className="hidden">
      <button type="submit">Fetch</button>
    </form>
  );

  if (isPending) {
    return (
      <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
        <HiddenForm />
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
            Manage Blogs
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
            Manage Blogs
          </h1>
        </div>
        <div className="text-center py-10">
          <p className="text-red-500 mb-4">{state.error}</p>
          <button
            onClick={() => {
              const form = document.getElementById("fetch-blogs-form") as HTMLFormElement;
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
          Manage Blogs ({blogs.length})
        </h1>
        <Button
          variant="primary"
          onClick={() => router.push("/create-blog")}
        >
          + Add New Blog
        </Button>
      </div>
      <div className="overflow-x-auto">
        {blogs.length === 0 ? (
          <EmptyState message="No blogs found." />
        ) : (
          <Table
            columns={columns}
            data={paginatedBlogs}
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

      {/* View Blog Modal */}
      <CommonDialog
        isOpen={!!viewBlog}
        onClose={handleCloseViewModal}
        title="Blog Details"
        size="lg"
      >
        {viewBlog && (
          <div className="space-y-4">
            {/* Blog Images */}

            {(() => {
              const viewImages =
                viewBlog.formate === "alternative" || viewBlog.formate === "card" || viewBlog.formate === "center"
                  ? viewBlog.items?.filter((i) => i.image).map((i) => ({ url: i.image, alt: i.imageAlt })) || []
                  : viewBlog.blogImages?.filter((img) => img.url).map((img) => ({ url: img.url, alt: img.imageAlt })) || [];

              const imageUrls = viewImages.map(img => img.url);

              return (
                viewImages.length > 0 && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                        Blog Images & Alts
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {viewImages.map((image, index) => (
                          <div key={index} className="space-y-1">
                            <div
                              className="relative h-36 rounded overflow-hidden cursor-pointer hover:opacity-90 transition-opacity border border-gray-100 dark:border-gray-800"
                              onClick={() => handleImageClick(imageUrls, index)}
                            >
                              <Image
                                src={getImages(image.url)}
                                alt={image.alt || viewBlog.title}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            </div>
                            <div className="px-1">
                              <span className="text-[10px] font-medium text-gray-400 uppercase">Image Alt</span>
                              <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-1 italic">
                                {image.alt || "No alt text"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Title</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                  {viewBlog.title || "-"}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Category</h3>
                <div className="mt-1 flex flex-wrap gap-1">
                  {viewBlog.category ? (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 capitalize">
                      {viewBlog.category}
                    </span>
                  ) : (
                    "-"
                  )}
                </div>
                {viewBlog.tags && viewBlog.tags.length > 0 && (
                  <div className="mt-2">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Tags</h3>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {viewBlog.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</h3>
                <span
                  className={`mt-1 inline-block px-2 py-1 rounded-full text-xs font-medium ${viewBlog.isActive
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                >
                  {viewBlog.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Date</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                  {viewBlog.date ? new Date(viewBlog.date).toLocaleDateString() : viewBlog.createdAt ? new Date(viewBlog.createdAt).toLocaleDateString() : "-"}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Description & Content</h3>
              <div className="mt-1 text-sm text-gray-900 p-3 max-h-56 overflow-y-auto dark:text-gray-100">
                {viewBlog?.description && (
                  <div
                    className="prose prose-sm dark:prose-invert mb-4"
                    dangerouslySetInnerHTML={{ __html: viewBlog.description }}
                  />
                )}
                {viewBlog?.items?.[0]?.content && (
                  <div
                    className="prose prose-sm dark:prose-invert mb-4"
                    dangerouslySetInnerHTML={{ __html: viewBlog.items[0].content }}
                  />
                )}
                {!viewBlog?.description && (!viewBlog?.items || viewBlog.items.length === 0) && (
                  <div>-</div>
                )}
              </div>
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
        title="Delete Blog"
        size="md"
      >
        <div className="flex flex-col items-center justify-center p-4">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600 dark:bg-red-900/30 dark:text-red-400">
            <MdDelete size={24} />
          </div>
          <p className="text-center text-gray-600 dark:text-gray-300">
            Are you sure you want to delete this blog?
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

export default BlogList;
