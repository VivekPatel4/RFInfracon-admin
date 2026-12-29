"use client";

import React, { useState, useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Table, { Column } from "@/components/ui/table";
import CommonDialog from "@/components/ui/Dialogbox";
import Tooltip from "@/components/ui/Tooltip";
import { MdModeEdit, MdDelete, MdChevronLeft, MdChevronRight } from "react-icons/md";
import Button from "@/components/ui/Button";
import { getAllBanners, Banner, updateBanner, deleteBanner } from "@/services/BannerService";
import { toast } from "react-hot-toast";
import Image from "next/image";
import { EyeIcon } from "@/components/Layouts/sidebar/icons";
import { getImages } from "@/lib/utils";
import ToggleSwitch from "@/components/ui/Toggle";
import EmptyState from "@/components/EmptyState";

interface ActionState {
  success: boolean;
  error: string | null;
  data: Banner[] | null;
}

const initialState: ActionState = {
  success: false,
  error: null,
  data: null,
};

const fetchBannersAction = async (prevState: ActionState): Promise<ActionState> => {
  try {
    const response = await getAllBanners();
    if (response.data?.data) {
      return { success: true, error: null, data: response.data.data };
    }
    return { success: false, error: "Failed to fetch banners", data: null };
  } catch (err: any) {
    return {
      success: false,
      error: err.response?.data?.message || "Failed to fetch banners",
      data: null,
    };
  }
};

const isVideo = (url: string | undefined | null) => {
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov)$/i.test(url);
};

const BannerList: React.FC = () => {
  const router = useRouter();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [viewBanner, setViewBanner] = useState<Banner | null>(null);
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
  const [state, formAction, isPending] = useActionState(fetchBannersAction, initialState);

  // Fetch banners on mount
  useEffect(() => {
    const form = document.getElementById("fetch-banners-form") as HTMLFormElement;
    if (form) {
      form.requestSubmit();
    }
  }, []);

  // Store banners in local state when fetched
  useEffect(() => {
    if (state.success && state.data) {
      setBanners(state.data);
    }
  }, [state]);

  const handleViewBanner = (banner: Banner) => {
    setViewBanner(banner);
  };

  const handleCloseViewModal = () => {
    setViewBanner(null);
  };

  const handleStatusToggle = async (banner: Banner) => {
    try {
      const formData = new FormData();
      formData.append("isActive", String(!banner.isActive));
      const response = await updateBanner(banner._id, formData);
      if (response.status === 200) {
        toast.success("Banner status updated successfully");
        setBanners((prevBanners) =>
          prevBanners.map((b) =>
            b._id === banner._id ? { ...b, isActive: !b.isActive } : b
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

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; bannerId: string | null }>({
    isOpen: false,
    bannerId: null,
  });

  const openDeleteModal = (id: string) => {
    setDeleteModal({ isOpen: true, bannerId: id });
  };

  const closeDeleteModal = () => {
    setDeleteModal({ isOpen: false, bannerId: null });
  };

  const confirmDelete = async () => {
    if (!deleteModal.bannerId) return;

    try {
      const response = await deleteBanner(deleteModal.bannerId);
      if (response.status === 200) {
        toast.success("Banner deleted successfully");
        setBanners((prevBanners) => prevBanners.filter((b) => b._id !== deleteModal.bannerId));
        closeDeleteModal();
      } else {
        toast.error("Failed to delete banner");
      }
    } catch (error) {
      console.error("Error deleting banner:", error);
      toast.error("Error deleting banner");
    }
  };

  const columns: Column<Banner>[] = [
    { title: "SR.NO", key: "index", render: (item, index) => index + 1 },
    {
      title: "Desktop Image",
      key: "desktopImage",
      render: (item) => (
        <div
          className="w-16 h-16 relative rounded overflow-hidden cursor-pointer"
          onClick={() => handleImageClick([item.desktopImage, item.mobileImage].filter(Boolean) as string[], 0)}
        >
          {item.desktopImage ? (
            isVideo(item.desktopImage) ? (
              <video
                src={getImages(item.desktopImage)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Image
                src={getImages(item.desktopImage)}
                alt="Desktop Banner"
                fill
                className="object-cover"
                unoptimized
              />
            )
          ) : (
            <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-500">
              No Image
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Mobile Image",
      key: "mobileImage",
      render: (item) => (
        <div
          className="w-16 h-16 relative rounded overflow-hidden cursor-pointer"
          onClick={() => handleImageClick([item.desktopImage, item.mobileImage].filter(Boolean) as string[], item.desktopImage ? 1 : 0)}
        >
          {item.mobileImage ? (
            isVideo(item.mobileImage) ? (
              <video
                src={getImages(item.mobileImage)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Image
                src={getImages(item.mobileImage)}
                alt="Mobile Banner"
                fill
                className="object-cover"
                unoptimized
              />
            )
          ) : (
            <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-500">
              No Image
            </div>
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
          {/* <button
            onClick={() => handleViewBanner(item)}
            className="cursor-pointer text-gray-600 hover:text-gray-700"
            aria-label="View banner"
          >
            <Tooltip content="View banner">
              <EyeIcon className="h-5 w-5" />
            </Tooltip>
          </button> */}
          <button
            onClick={() => router.push(`/create-banner?id=${item._id}`)}
            className="cursor-pointer text-gray-600 hover:text-gray-700"
            aria-label="Edit banner"
          >
            <Tooltip content="Edit banner">
              <MdModeEdit className="h-5 w-5" />
            </Tooltip>
          </button>
          <button
            onClick={() => openDeleteModal(item._id)}
            className="cursor-pointer text-red-500 hover:text-red-700"
            aria-label="Delete banner"
          >
            <Tooltip content="Delete banner">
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
    <form id="fetch-banners-form" action={formAction} className="hidden">
      <button type="submit">Fetch</button>
    </form>
  );

  if (isPending) {
    return (
      <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
        <HiddenForm />
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
            Manage Banners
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
            Manage Banners
          </h1>
        </div>
        <div className="text-center py-10">
          <p className="text-red-500 mb-4">{state.error}</p>
          <button
            onClick={() => {
              const form = document.getElementById("fetch-banners-form") as HTMLFormElement;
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
          Manage Banners ({banners.length})
        </h1>
        <Button
          variant="primary"
          onClick={() => router.push("/create-banner")}
        >
          + Add New Banner
        </Button>
      </div>
      <div className="overflow-x-auto">
        {banners.length === 0 ? (
          <EmptyState message="No banners found." />
        ) : (
          <Table
            columns={columns}
            data={banners}
            className="min-w-full dark:divide-gray-700"
          />
        )}
      </div>

      {/* View Banner Modal */}
      {/* <CommonDialog
        isOpen={!!viewBanner}
        onClose={handleCloseViewModal}
        title="Banner Details"
        size="xl"
      >
        {viewBanner && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  Desktop Image
                </h3>
                <div
                  className="relative w-full h-80 rounded overflow-hidden bg-gray-100 dark:bg-gray-800 cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => viewBanner.desktopImage && handleImageClick([viewBanner.desktopImage, viewBanner.mobileImage].filter(Boolean) as string[], 0)}
                >
                  {viewBanner.desktopImage ? (
                    isVideo(viewBanner.desktopImage) ? (
                      <video
                        src={getImages(viewBanner.desktopImage)}
                        className="w-full h-full object-cover"
                        controls
                        autoPlay
                      />
                    ) : (
                      <Image
                        src={getImages(viewBanner.desktopImage)}
                        alt="Desktop Banner"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    )
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No Image</div>
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  Mobile Image
                </h3>
                <div
                  className="relative w-full h-80 rounded overflow-hidden bg-gray-100 dark:bg-gray-800 cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => viewBanner.mobileImage && handleImageClick([viewBanner.desktopImage, viewBanner.mobileImage].filter(Boolean) as string[], viewBanner.desktopImage ? 1 : 0)}
                >
                  {viewBanner.mobileImage ? (
                    isVideo(viewBanner.mobileImage) ? (
                      <video
                        src={getImages(viewBanner.mobileImage)}
                        className="w-full h-full object-cover"
                        controls
                        autoPlay
                      />
                    ) : (
                      <Image
                        src={getImages(viewBanner.mobileImage)}
                        alt="Mobile Banner"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    )
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">No Image</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </CommonDialog> */}

      {/* Image Preview Dialog */}
      <CommonDialog
        isOpen={imagePreview.isOpen}
        onClose={handleCloseImagePreview}
        title="Image Preview"
        size="lg"
      >
        <div className="relative w-full h-[60vh] flex items-center justify-center bg-black/5 rounded-lg overflow-hidden group">
          {imagePreview.images.length > 0 && (
            isVideo(imagePreview.images[imagePreview.currentIndex]) ? (
              <video
                src={getImages(imagePreview.images[imagePreview.currentIndex])}
                className="w-full h-full object-contain"
                controls
                autoPlay
              />
            ) : (
              <Image
                src={getImages(imagePreview.images[imagePreview.currentIndex])}
                alt={`Preview ${imagePreview.currentIndex + 1}`}
                fill
                className="object-contain"
                unoptimized
              />
            )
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
        title="Delete Banner"
        size="md"
      >
        <div className="flex flex-col items-center justify-center p-4">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600 dark:bg-red-900/30 dark:text-red-400">
            <MdDelete size={24} />
          </div>
          <p className="text-center text-gray-600 dark:text-gray-300">
            Are you sure you want to delete this banner?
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

export default BannerList;
