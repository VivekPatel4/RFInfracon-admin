"use client";

import React, { useState, useActionState, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ImageUploader from "@/components/ui/ImageUpload";
import Button from "@/components/ui/Button";
import { toast } from "react-hot-toast";
import { getImages } from "@/lib/utils";
import { createBanner, getBannerById, updateBanner } from "@/services/BannerService";
import ToggleSwitch from "@/components/ui/Toggle";

interface ImageItem {
  id: string;
  url: string;
  file?: File;
}

interface ActionState {
  success: boolean;
  error: string | null;
}

const initialState: ActionState = {
  success: false,
  error: null,
};

const CreateBanner = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bannerId = searchParams.get("id");

  const [isActive, setIsActive] = useState(true);
  const [desktopImages, setDesktopImages] = useState<ImageItem[]>([]);
  const [mobileImages, setMobileImages] = useState<ImageItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    const fetchBanner = async () => {
      if (bannerId) {
        setIsFetching(true);
        try {
          const response = await getBannerById(bannerId);
          const banner = response.data.data;

          setIsActive(banner.isActive);

          if (banner.desktopImage) {
            setDesktopImages([{
              id: "desktop-existing",
              url: getImages(banner.desktopImage),
            }]);
          }
          if (banner.mobileImage) {
            setMobileImages([{
              id: "mobile-existing",
              url: getImages(banner.mobileImage),
            }]);
          }

        } catch (error) {
          console.error("Error fetching banner:", error);
          toast.error("Error fetching banner details");
        } finally {
          setIsFetching(false);
        }
      } else {
        setIsActive(true);
        setDesktopImages([]);
        setMobileImages([]);
      }
    };

    fetchBanner();
  }, [bannerId]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (desktopImages.length === 0) {
      newErrors.desktopImage = "Desktop image is required";
    }
    if (mobileImages.length === 0) {
      newErrors.mobileImage = "Mobile image is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submitBannerAction = async (
    prevState: ActionState,
    formDataSubmit: FormData
  ): Promise<ActionState> => {
    if (!validateForm()) {
      return { success: false, error: "Please upload both desktop and mobile images" };
    }

    try {
      const submitData = new FormData();
      submitData.append("isActive", String(isActive));

      // Handle Desktop Image
      if (desktopImages.length > 0) {
        const img = desktopImages[0];
        if (img.file) {
          submitData.append("desktopImage", img.file);
        } else if (bannerId) {
          try {
            const urlObj = new URL(img.url);
            submitData.append("desktopImage", urlObj.pathname);
          } catch (e) {
            submitData.append("desktopImage", img.url);
          }
        }
      }

      // Handle Mobile Image
      if (mobileImages.length > 0) {
        const img = mobileImages[0];
        if (img.file) {
          submitData.append("mobileImage", img.file);
        } else if (bannerId) {
          try {
            const urlObj = new URL(img.url);
            submitData.append("mobileImage", urlObj.pathname);
          } catch (e) {
            submitData.append("mobileImage", img.url);
          }
        }
      }

      let response;
      if (bannerId) {
        response = await updateBanner(bannerId, submitData);
      } else {
        response = await createBanner(submitData);
      }

      if (response.status === 201 || response.status === 200) {
        return { success: true, error: null };
      }
      return { success: false, error: "Something went wrong. Please try again." };
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || `Failed to ${bannerId ? 'update' : 'create'} banner`;
      return {
        success: false,
        error: msg,
      };
    }
  };

  const [state, formAction, isPending] = useActionState(submitBannerAction, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success(`Banner ${bannerId ? 'updated' : 'created'} successfully!`);
      setIsActive(true);
      setDesktopImages([]);
      setMobileImages([]);
      router.push("/banners");
    }
    if (state.error) {
      toast.error(state.error);
    }
  }, [state, router, bannerId]);

  const handleDesktopImageChange = (newImages: ImageItem[]) => {
    setDesktopImages(newImages);
    if (errors.desktopImage && newImages.length > 0) {
      setErrors((prev) => ({ ...prev, desktopImage: "" }));
    }
  };

  const handleMobileImageChange = (newImages: ImageItem[]) => {
    setMobileImages(newImages);
    if (errors.mobileImage && newImages.length > 0) {
      setErrors((prev) => ({ ...prev, mobileImage: "" }));
    }
  };

  if (isFetching) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 shadow-md dark:bg-gray-900">
      <h1 className="mb-6 text-2xl font-semibold text-primary dark:text-gray-300">
        {bannerId ? "Edit Banner" : "Create New Banner"}
      </h1>

      <form action={formAction} ref={formRef} className="space-y-8">
        {/* <div className="flex items-center gap-3">
          <span className="text-gray-700 dark:text-gray-300 font-medium">Active Status:</span>
          <ToggleSwitch
            checked={isActive}
            onChange={() => setIsActive(!isActive)}
          />
        </div> */}
        <div className="grid gap-8 md:grid-cols-2">
          {/* Desktop Image */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Desktop Image / Video <span className="text-red-500">*</span>
            </label>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 h-fit">
              <ImageUploader
                images={desktopImages}
                onChange={handleDesktopImageChange}
                maxFiles={1}
                maxSizeMB={20}
                multiple={false}
                ImageTitle="Desktop Image / Video"
                ImageRatio="Recommended: 1920x600 px (Image) or 1920x1080 px (Video)"
                height="h-48"
                replaceImages={true}
                video={true}
              />
            </div>
            {errors.desktopImage && (
              <p className="text-sm text-red-600">{errors.desktopImage}</p>
            )}
          </div>

          {/* Mobile Image */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Mobile Image / Video <span className="text-red-500">*</span>
            </label>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 h-fit">
              <ImageUploader
                images={mobileImages}
                onChange={handleMobileImageChange}
                maxFiles={1}
                maxSizeMB={20}
                multiple={false}
                ImageTitle="Mobile Image / Video"
                ImageRatio="Recommended: 420x600 px"
                height="h-48"
                replaceImages={true}
                video={true}
              />
            </div>
            {errors.mobileImage && (
              <p className="text-sm text-red-600">{errors.mobileImage}</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              router.push("/banners");
            }}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isPending}
          >
            {isPending ? (bannerId ? "Updating..." : "Creating...") : (bannerId ? "Update Banner" : "Create Banner")}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateBanner;