"use client";

import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import React, {
  useEffect,
  useState,
  ChangeEvent,
  FormEvent,
  useMemo,
  useRef,
} from "react";
import { FiFileText, FiImage, FiLayout, FiTag, FiTrash2 } from "react-icons/fi";
import { IoMdClose } from "react-icons/io";
import TextField from "@/components/ui/TextField";
import Select from "@/components/ui/Select";
import ImageUploader from "@/components/ui/ImageUpload";
import { Toast } from "@/components/ui/Toast";
import { createBlog, getBlogById, updateBlog } from "@/services/BlogService";
import { useRouter, useSearchParams } from "next/navigation";
import { FormLabel } from "@/components/ui/FormLabel";
import Button from "@/components/ui/Button";
import TextEditor from "@/components/ui/TextEditor";
import { useScrollToError } from "@/hooks/useScrollToError";

interface BlogItem {
  image: File | null;
  existingImageUrl: string | null;
  content: string;
  imageAlt?: string;
}

const CreateBlogPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const returnPage = searchParams.get("page");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isEdit, setIsEdit] = useState<boolean>(false);
  const [format, setFormat] = useState<
    "carousel" | "alternative" | "card" | "center"
  >("carousel");

  // Form data for all formats
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    content: "",
    tags: [] as string[],
    tagInput: "",
    isActive: true,
    metaTitle: "",
    metaKeywords: [] as string[],
    metaKeywordInput: "",
    metaTags: "",
    metaDescription: "",
    canonicalUrl: "",
    ogTitle: "",
    ogDescription: "",
    structuredData: "",
    focusKeywords: [] as string[],
    focusKeywordInput: "",
    date: null as Date | null,
    slug: "",
  });

  // Carousel format data
  const [carouselImages, setCarouselImages] = useState<File[]>([]);
  const [existingCarouselImages, setExistingCarouselImages] = useState<
    string[]
  >([]);
  const [carouselImageAlts, setCarouselImageAlts] = useState<
    Record<string, string>
  >({});

  interface FAQItem {
    question: string;
    answer: string;
  }

  // Card/Alternative/Center format data
  const [items, setItems] = useState<BlogItem[]>([
    { image: null, existingImageUrl: null, content: "", imageAlt: "" },
  ]);

  // FAQs data
  const [faqs, setFaqs] = useState<FAQItem[]>([]);

  const handleAddFaq = () => {
    setFaqs((prev) => [...prev, { question: "", answer: "" }]);
  };

  const handleRemoveFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFaqChange = (
    index: number,
    field: "question" | "answer",
    value: string,
  ) => {
    setFaqs((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Ref to store object URLs for cleanup
  const objectUrlsRef = useRef<Record<number, string>>({});
  const carouselObjectUrlsRef = useRef<Map<File, string>>(new Map());
  const datePickerRef = useRef<any>(null);

  const [errors, setErrors] = useState<any>({});
  useScrollToError(errors);
  const [apiError, setApiError] = useState<string>("");

  // Create a map of object URLs for File objects
  const itemImageUrls = useMemo(() => {
    const urls: Record<number, string> = {};
    items.forEach((item, index) => {
      if (item.image && item.image instanceof File) {
        if (objectUrlsRef.current[index]) {
          urls[index] = objectUrlsRef.current[index];
        } else {
          const url = URL.createObjectURL(item.image);
          objectUrlsRef.current[index] = url;
          urls[index] = url;
        }
      }
    });
    return urls;
  }, [items]);

  // Clean up object URLs when component unmounts
  useEffect(() => {
    const itemUrls = Object.values(objectUrlsRef.current);
    const carouselUrls = Array.from(carouselObjectUrlsRef.current.values());
    return () => {
      [...itemUrls, ...carouselUrls].forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

  // Load blog data for editing
  useEffect(() => {
    const loadBlog = async () => {
      if (!editId) return;
      setIsEdit(true);
      try {
        const res = await getBlogById(editId);
        // Ensure we handle response structure correctly
        const blog = res?.data?.data || res?.data || res;

        if (!blog) throw new Error("Blog not found");

        // Handle tags
        let tagsArray: string[] = blog.tags || [];
        // Fallback for old data where category might have been used for tags
        if (
          !tagsArray.length &&
          Array.isArray(blog.category) &&
          blog.category.length > 0 &&
          !["PEB", "Industrial Sheds", "WAREHOUSE", "Turnkey EPC"].includes(
            blog.category[0],
          )
        ) {
          tagsArray = blog.category;
        }

        let categoryValue = "";
        if (typeof blog.category === "string") {
          categoryValue = blog.category;
        }

        const currentFormat = (blog.formate as any) || "carousel";
        setFormat(currentFormat);

        setFormData({
          title: blog.title || "",
          category: categoryValue || "",
          content: blog.description || "",
          tags: tagsArray,
          tagInput: "",
          isActive: blog.isActive,
          metaTitle: blog.metaTitle || "",
          metaKeywords: blog.metaKeywords || [],
          metaKeywordInput: "",
          metaTags: blog.metaTags || "",
          metaDescription: blog.metaDescription || "",
          canonicalUrl: blog.canonicalUrl || "",
          ogTitle: blog.ogTitle || "",
          ogDescription: blog.ogDescription || "",
          structuredData: blog.structuredData || "",
          focusKeywords: blog.focusKeywords || [],
          focusKeywordInput: "",
          date: blog.date ? new Date(blog.date) : new Date(),
          slug: blog.slug || "",
        });

        if (currentFormat === "carousel") {
          if (blog.blogImages && blog.blogImages.length > 0) {
            const paths = blog.blogImages.map((img: any) =>
              typeof img === "string" ? img : img.url,
            );
            const alts: Record<string, string> = {};
            blog.blogImages.forEach((img: any) => {
              if (typeof img === "object") {
                const fullUrl = img.url.startsWith("http")
                  ? img.url
                  : `${process.env.NEXT_PUBLIC_API_URL}${img.url}`;
                alts[fullUrl] = img.imageAlt || "";
              }
            });
            setExistingCarouselImages(paths);
            setCarouselImageAlts(alts);
          }
        } else {
          // For Card/Alternative/Center, populate items
          if (
            blog.items &&
            Array.isArray(blog.items) &&
            blog.items.length > 0
          ) {
            setItems(
              blog.items.map((item: any) => ({
                content: item.content,
                image: null,
                existingImageUrl: item.image
                  ? item.image.startsWith("http")
                    ? item.image
                    : `${process.env.NEXT_PUBLIC_API_URL}${item.image}`
                  : null,
                imageAlt: item.imageAlt || "",
              })),
            );
          } else if (
            blog.description &&
            blog.description.trim().startsWith("[")
          ) {
            // Fallback: try parsing description if items not present (backward compatibility)
            try {
              const parsed = JSON.parse(blog.description);
              if (Array.isArray(parsed) && parsed[0]?.content) {
                const serverImages = blog.blogImages || [];
                setItems(
                  parsed.map((p: any, idx: number) => ({
                    content: p.content,
                    image: null,
                    existingImageUrl: serverImages[idx]
                      ? `${process.env.NEXT_PUBLIC_API_URL}${serverImages[idx]}`
                      : null,
                  })),
                );
              }
            } catch (e) {
              // ignore
            }
          }
        }

        if (blog.faqs && Array.isArray(blog.faqs) && blog.faqs.length > 0) {
          setFaqs(
            blog.faqs.map((f: any) => ({
              question: f.question || "",
              answer: f.answer || "",
            })),
          );
        }
      } catch (error: any) {
        console.log("Error loading blog:", error);
      }
    };
    loadBlog();
  }, [editId]);

  const validateForm = () => {
    const newErrors: any = {};

    if (!formData.title?.trim()) {
      newErrors.title = "Blog title is required";
    }

    if (!formData.category) {
      newErrors.category = "Category is required";
    }

    if (
      format === "carousel" &&
      carouselImages.length === 0 &&
      existingCarouselImages.length === 0 &&
      !isEdit
    ) {
      newErrors.images = "At least one image is required for carousel format";
    }

    if (format !== "carousel" && items.some((item) => !item.content.trim())) {
      newErrors.items = "All item content fields are required";
    }

    if (
      format !== "carousel" &&
      format !== "center" &&
      items.some((item) => !item.image && !item.existingImageUrl)
    ) {
      newErrors.items = "All item images are required";
    }

    if (!formData.date) {
      newErrors.date = "Blog date is required";
    }

    if (!formData.slug?.trim()) {
      newErrors.slug = "Slug is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleTagInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, tagInput: e.target.value }));
  };

  const handleAddTag = () => {
    if (
      formData.tagInput.trim() &&
      !formData.tags.includes(formData.tagInput.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, formData.tagInput.trim()],
        tagInput: "",
      }));
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleMetaKeywordInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, metaKeywordInput: e.target.value }));
  };

  const handleAddMetaKeyword = () => {
    if (
      formData.metaKeywordInput.trim() &&
      !formData.metaKeywords.includes(formData.metaKeywordInput.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        metaKeywords: [...prev.metaKeywords, formData.metaKeywordInput.trim()],
        metaKeywordInput: "",
      }));
    }
  };

  const handleRemoveMetaKeyword = (keywordToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      metaKeywords: prev.metaKeywords.filter((k) => k !== keywordToRemove),
    }));
  };

  const handleFocusKeywordInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, focusKeywordInput: e.target.value }));
  };

  const handleAddFocusKeyword = () => {
    if (
      formData.focusKeywordInput.trim() &&
      !formData.focusKeywords.includes(formData.focusKeywordInput.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        focusKeywords: [
          ...prev.focusKeywords,
          formData.focusKeywordInput.trim(),
        ],
        focusKeywordInput: "",
      }));
    }
  };

  const handleRemoveFocusKeyword = (keywordToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      focusKeywords: prev.focusKeywords.filter((k) => k !== keywordToRemove),
    }));
  };

  const handleFilesSelected = (files: File[]) => {
    if (!files || files.length === 0) return;
    setCarouselImages((prev) => [...prev, ...files]);
    if (errors.images) {
      setErrors((prev: any) => ({ ...prev, images: null }));
    }
  };

  const handleRemoveImage = (index: number) => {
    setCarouselImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (
    index: number,
    field: keyof BlogItem,
    value: any,
  ) => {
    if (errors.items) {
      setErrors((prev: any) => ({ ...prev, items: null }));
    }
    setItems((prev) => {
      const newItems = [...prev];
      newItems[index] = { ...newItems[index], [field]: value };

      if (field === "image" && value === null) {
        newItems[index].existingImageUrl = null;

        if (
          prev[index].image &&
          prev[index].image instanceof File &&
          objectUrlsRef.current[index]
        ) {
          URL.revokeObjectURL(objectUrlsRef.current[index]);
          delete objectUrlsRef.current[index];
        }
      }

      if (field === "image" && value instanceof File) {
        newItems[index].existingImageUrl = null;

        if (
          prev[index].image &&
          prev[index].image instanceof File &&
          objectUrlsRef.current[index]
        ) {
          URL.revokeObjectURL(objectUrlsRef.current[index]);
          delete objectUrlsRef.current[index];
        }
      }

      return newItems;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { image: null, existingImageUrl: null, content: "", imageAlt: "" },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => {
      if (
        prev[index].image &&
        prev[index].image instanceof File &&
        objectUrlsRef.current[index]
      ) {
        URL.revokeObjectURL(objectUrlsRef.current[index]);
        delete objectUrlsRef.current[index];
      }

      return prev.filter((_, i) => i !== index);
    });
  };

  const handleItemFilesSelected = (index: number, files: File[]) => {
    if (!files || files.length === 0) return;
    setItems((prev) => {
      const newItems = [...prev];
      if (
        newItems[index].image &&
        newItems[index].image instanceof File &&
        objectUrlsRef.current[index]
      ) {
        URL.revokeObjectURL(objectUrlsRef.current[index]);
        delete objectUrlsRef.current[index];
      }
      newItems[index] = {
        ...newItems[index],
        image: files[0],
        existingImageUrl: null,
      };
      return newItems;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!validateForm()) return;

    // Validate structured data if provided
    if (formData.structuredData) {
      try {
        JSON.parse(formData.structuredData);
      } catch {
        Toast({
          message: "Structured Data must be valid JSON",
          type: "error",
        });
        return;
      }
    }

    try {
      setIsSubmitting(true);

      const payload = new FormData();
      payload.append("title", formData.title);
      payload.append("formate", format);
      payload.append("isActive", String(true));

      payload.append("category", formData.category);
      payload.append("metaTitle", formData.metaTitle);
      formData.metaKeywords.forEach((keyword) => {
        payload.append("metaKeywords", keyword);
      });
      payload.append("metaTags", formData.metaTags);
      payload.append("metaDescription", formData.metaDescription);
      payload.append("canonicalUrl", formData.canonicalUrl);
      payload.append("ogTitle", formData.ogTitle);
      payload.append("ogDescription", formData.ogDescription);
      payload.append("structuredData", formData.structuredData);

      formData.focusKeywords.forEach((keyword) => {
        payload.append("focusKeywords", keyword);
      });

      payload.append("date", formData.date ? formData.date.toISOString() : "");
      payload.append("slug", formData.slug);

      // Handle Tags
      formData.tags.forEach((tag) => {
        payload.append("tags", tag);
      });

      // Handle FAQs
      const validFaqs = faqs.filter(
        (f) => f.question.trim() !== "" && f.answer.trim() !== "",
      );
      payload.append("faqs", JSON.stringify(validFaqs));

      // Handle Content based on format
      if (format === "carousel") {
        payload.append("description", formData.content);

        // Append New Images
        carouselImages.forEach((file) => {
          payload.append("blogImage", file);
          const url = carouselObjectUrlsRef.current.get(file);
          if (url) {
            payload.append("blogImageAlts", carouselImageAlts[url] || "");
          } else {
            payload.append("blogImageAlts", "");
          }
        });

        // Append Existing Images (as string paths)
        if (isEdit && existingCarouselImages.length > 0) {
          existingCarouselImages.forEach((img) => {
            let path = img;
            const fullUrl = path.startsWith("http")
              ? path
              : `${process.env.NEXT_PUBLIC_API_URL}${path}`;
            if (path.startsWith(process.env.NEXT_PUBLIC_API_URL || "")) {
              path = path.replace(process.env.NEXT_PUBLIC_API_URL || "", "");
            }
            payload.append("blogImage", path);
            payload.append("blogImageAlts", carouselImageAlts[fullUrl] || "");
          });
        }
      } else {
        // For items based formats (Card, Alternative, Center)
        // We send 'items' array. Each item has 'content' and 'image'
        items.forEach((item, index) => {
          payload.append(`items[${index}][content]`, item.content);

          if (item.image instanceof File) {
            payload.append(`items[${index}][blogImage]`, item.image);
          } else if (item.existingImageUrl) {
            let path = item.existingImageUrl;
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
            if (apiUrl && path.includes(apiUrl)) {
              path = path.replace(apiUrl, "");
            }
            payload.append(`items[${index}][blogImage]`, path);
          }

          if (item.imageAlt) {
            payload.append(`items[${index}][imageAlt]`, item.imageAlt);
          }
        });
      }

      // Recent Articles - required by schema
      payload.append("recentArticles", "[]");

      const res =
        isEdit && editId
          ? await updateBlog(editId, payload)
          : await createBlog(payload);

      if ((isEdit && res?.status === 200) || (!isEdit && res?.status === 201)) {
        Toast({
          message: isEdit ? "Blog updated" : "Blog created",
          type: "success",
        });

        if (returnPage) {
          router.push(`/blog?page=${returnPage}`);
        } else {
          router.push("/blogs");
        }
      } else {
        Toast({
          message: res?.data?.message || "Failed to create blog",
          type: "error",
        });
      }
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        error?.response?.data?.errorData ||
        "Something went wrong. Please try again";
      setApiError(errorMsg);
      Toast({
        message: errorMsg,
        type: "error",
      });
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatOptions = [
    { label: "Carousel", value: "carousel" },
    { label: "Alternative", value: "alternative" },
    { label: "Card", value: "card" },
    { label: "Center", value: "center" },
  ];

  return (
    <div className="min-h-screen">
      <div>
        {/* Header */}
        <div className="mb-8">
          <div className="mb-2 gap-3">
            <h1 className="text-3xl font-bold text-primary dark:text-gray-300">
              {isEdit ? "Edit Blog" : "Create New Blog"}
            </h1>
          </div>
          <p className="text-gray-400">
            {isEdit
              ? "Edit an existing blog"
              : "Create a new blog post with different formats"}
          </p>
        </div>

        {apiError && (
          <div className="mb-4 rounded border border-red-400 bg-red-50 p-4 text-red-700">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Format Selection */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-6 flex items-center gap-2">
              <FiLayout className="h-5 w-5 text-blue-600" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                Blog Format
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {formatOptions.map((option) => (
                <div
                  key={option.value}
                  onClick={() => setFormat(option.value as any)}
                  className={`cursor-pointer rounded-lg border p-4 transition-all duration-200 ${
                    format === option.value
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                        format === option.value
                          ? "border-blue-500 bg-blue-500"
                          : "border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      {format === option.value && (
                        <div className="h-2 w-2 rounded-full bg-white"></div>
                      )}
                    </div>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {option.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Basic Information */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-6 flex items-center gap-2">
              <FiFileText className="h-5 w-5 text-blue-600" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                Basic Information
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <FormLabel label="Blog Title" required />
                <TextField
                  name="title"
                  value={formData.title}
                  onChange={(e) => {
                    const newTitle = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      title: newTitle,
                    }));
                    if (errors.title) {
                      setErrors((prev: any) => ({ ...prev, title: null }));
                    }
                  }}
                  placeholder="Enter blog title"
                  error={errors.title}
                />
              </div>

              <div>
                <FormLabel label="Category" required />
                <Select
                  value={formData.category}
                  onChange={(value) => {
                    setFormData((prev) => ({ ...prev, category: value }));
                    if (errors.category) {
                      setErrors((prev: any) => ({ ...prev, category: null }));
                    }
                  }}
                  options={[
                    { label: "PEB", value: "PEB" },
                    { label: "Industrial Sheds", value: "Industrial Sheds" },
                    { label: "WAREHOUSE", value: "WAREHOUSE" },
                    { label: "Turnkey EPC", value: "Turnkey EPC" },
                    {
                      label: "Prefab & Precast Buildings",
                      value: "Prefab & Precast Buildings",
                    },
                    {
                      label: "Structural Steel Fabrication",
                      value: "Structural Steel Fabrication",
                    },
                  ]}
                  placeholder="Select a category"
                  error={errors.category}
                />
              </div>

              <div>
                <FormLabel label="Blog Date & Time" required />
                <DatePicker
                  ref={datePickerRef}
                  selected={formData.date}
                  onChange={(date: Date | null) => {
                    setFormData((prev) => ({ ...prev, date }));
                    if (errors.date) {
                      setErrors((prev: any) => ({ ...prev, date: null }));
                    }
                  }}
                  showTimeSelect
                  timeIntervals={1}
                  showYearDropdown
                  scrollableYearDropdown
                  yearDropdownItemNumber={15}
                  name="date"
                  id="date"
                  placeholderText="Select blog date & time"
                  isClearable
                  dateFormat="dd-MM-yyyy h:mm aa"
                  wrapperClassName="w-full"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  <div
                    className="cursor-pointer border-t border-gray-200 bg-gray-50 py-2.5 text-center font-bold text-primary transition-colors hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, date: new Date() }));
                      if (errors.date) {
                        setErrors((prev: any) => ({ ...prev, date: null }));
                      }
                      if (datePickerRef.current) {
                        datePickerRef.current.setOpen(true);
                      }
                    }}
                  >
                    Today
                  </div>
                </DatePicker>
                {errors.date && (
                  <p className="mt-1 text-xs text-red-500">{errors.date}</p>
                )}
              </div>

              <div>
                <FormLabel label="Slug" required />
                <TextField
                  name="slug"
                  value={formData.slug}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, slug: e.target.value }));
                    if (errors.slug) {
                      setErrors((prev: any) => ({ ...prev, slug: null }));
                    }
                  }}
                  placeholder="enter-blog-slug"
                  error={errors.slug}
                />
                <p className="mt-1 text-xs text-gray-500">
                  The slug is used in the URL. Only lowercase letters, numbers,
                  and hyphens.
                </p>
              </div>
            </div>
          </div>

          {/* Format-specific Content */}
          {format === "carousel" ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
              <div className="mb-6 flex items-center gap-2">
                <FiImage className="h-5 w-5 text-blue-600" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                  Carousel Content
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div>
                  <FormLabel label="Carousel Images" required />
                  <div className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                    Select multiple images for your carousel. You can add
                    images.
                  </div>
                  <div className="mb-3 text-sm text-gray-500">
                    Recommended: 1200x760px
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 dark:bg-gray-800">
                    <ImageUploader
                      images={[
                        ...existingCarouselImages.map((img, index) => {
                          const url = img.startsWith("http")
                            ? img
                            : `${process.env.NEXT_PUBLIC_API_URL}${img}`;
                          return {
                            id: `existing-${index}`,
                            url,
                            imageAlt: carouselImageAlts[url] || "",
                          };
                        }),
                        ...carouselImages.map((file, index) => {
                          let url = carouselObjectUrlsRef.current.get(file);
                          if (!url) {
                            url = URL.createObjectURL(file);
                            carouselObjectUrlsRef.current.set(file, url);
                          }
                          return {
                            id: `new-${index}`,
                            url,
                            file,
                            imageAlt: carouselImageAlts[url] || "",
                          };
                        }),
                      ]}
                      ImageTitle="Image"
                      onChange={(images) => {
                        const newImageAlts = { ...carouselImageAlts };
                        const existing: string[] = [];
                        const newFiles: File[] = [];

                        images.forEach((img) => {
                          newImageAlts[img.url] = img.imageAlt || "";
                          if (img.file) {
                            newFiles.push(img.file);
                          } else {
                            const originalUrl = img.url.replace(
                              process.env.NEXT_PUBLIC_API_URL || "",
                              "",
                            );
                            existing.push(originalUrl);
                          }
                        });

                        setCarouselImageAlts(newImageAlts);
                        setExistingCarouselImages(existing);
                        setCarouselImages(newFiles);
                      }}
                      onRemove={(index) => {
                        if (index < existingCarouselImages.length) {
                          setExistingCarouselImages((prev) =>
                            prev.filter((_, i) => i !== index),
                          );
                        } else {
                          const newImageIndex =
                            index - existingCarouselImages.length;
                          handleRemoveImage(newImageIndex);
                        }
                      }}
                      withImageAlt={true}
                      multiple={true}
                      maxFiles={10}
                      height="h-40"
                    />
                  </div>
                  {errors.images && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                      {errors.images}
                    </p>
                  )}
                  {(existingCarouselImages.length > 0 ||
                    carouselImages.length > 0) && (
                    <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                      {existingCarouselImages.length + carouselImages.length}{" "}
                      image(s) selected
                    </div>
                  )}
                </div>
                <div>
                  <FormLabel label="Content" />
                  <TextEditor
                    value={formData.content}
                    onChange={(content) =>
                      setFormData((prev) => ({
                        ...prev,
                        content,
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FiImage className="h-5 w-5 text-blue-600" />
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                    {format.charAt(0).toUpperCase() + format.slice(1)} Items
                  </h2>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAddItem}
                >
                  Add Item
                </Button>
              </div>

              <div className="space-y-6">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-gray-200 p-4 dark:border-gray-700"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-medium text-gray-900 dark:text-gray-100">
                        Blog Item {index + 1}
                      </h3>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <FormLabel
                          label="Image"
                          required={format !== "center"}
                        />
                        <div className="mb-3 text-sm text-gray-500">
                          Recommended: 800×600px (landscape)
                        </div>
                        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                          <ImageUploader
                            images={
                              items[index].image &&
                              items[index].image instanceof File
                                ? [
                                    {
                                      id: `new-${index}`,
                                      url: itemImageUrls[index],
                                      file: item.image as File,
                                      imageAlt: item.imageAlt || "",
                                    },
                                  ]
                                : items[index].existingImageUrl
                                  ? [
                                      {
                                        id: `existing-${index}`,
                                        url: items[
                                          index
                                        ].existingImageUrl.startsWith("http")
                                          ? items[index].existingImageUrl
                                          : `${process.env.NEXT_PUBLIC_API_URL}${items[index].existingImageUrl}`,
                                        imageAlt: item.imageAlt || "",
                                      },
                                    ]
                                  : []
                            }
                            ImageTitle="Image"
                            onChange={(images) => {
                              if (images.length === 0) {
                                setItems((prev) => {
                                  const newItems = [...prev];
                                  newItems[index] = {
                                    ...newItems[index],
                                    image: null,
                                    existingImageUrl: null,
                                    imageAlt: "",
                                  };
                                  return newItems;
                                });
                              } else {
                                const img = images[0];
                                setItems((prev) => {
                                  const newItems = [...prev];
                                  newItems[index] = {
                                    ...newItems[index],
                                    imageAlt: img.imageAlt || "",
                                  };
                                  if (img.file) {
                                    newItems[index].image = img.file;
                                    newItems[index].existingImageUrl = null;
                                  }
                                  return newItems;
                                });
                              }
                            }}
                            onFilesSelected={(files) =>
                              handleItemFilesSelected(index, files)
                            }
                            onRemove={() => {
                              handleItemChange(index, "image", null);
                              handleItemChange(index, "existingImageUrl", null);
                            }}
                            withImageAlt={true}
                            multiple={false}
                            maxFiles={1}
                            height="h-40"
                            replaceImages={true}
                          />
                        </div>
                        {errors.items &&
                          format !== "center" &&
                          !items[index].image &&
                          !items[index].existingImageUrl && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                              Image is required
                            </p>
                          )}
                      </div>

                      <div>
                        <FormLabel label="Content" required />
                        <TextEditor
                          value={item.content}
                          onChange={(content) =>
                            handleItemChange(index, "content", content)
                          }
                        />
                        {errors.items && !item.content.trim() && (
                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                            Content is required
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {/* <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                        <div className="mb-6 flex items-center gap-2">
                            <FiTag className="h-5 w-5 text-blue-600" />
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                                Tags
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                            <div>
                                <FormLabel label="Add Tags" />
                                <div className="flex space-x-2">
                                    <input
                                        type="text"
                                        name="tagInput"
                                        value={formData.tagInput}
                                        onChange={handleTagInputChange}
                                        placeholder="Enter a tag"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleAddTag();
                                            }
                                        }}
                                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                    />
                                    <Button
                                        type="button"
                                        variant="primary"
                                        onClick={handleAddTag}
                                        disabled={formData.tagInput.trim().length === 0}
                                    >
                                        Add
                                    </Button>
                                </div>
                            </div>

                            {formData.tags.length > 0 && (
                                <div>
                                    <FormLabel label="Current Tags" />
                                    <div className="flex flex-wrap gap-2">
                                        {formData.tags.map((tag, index) => (
                                            <span
                                                key={index}
                                                className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                            >
                                                {tag}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveTag(tag)}
                                                    className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full text-red-600 hover:text-red-800 dark:text-red-300 dark:hover:text-red-100"
                                                >
                                                    X
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div> */}

          {/* 📝 Basic SEO */}
          <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-6 flex items-center gap-2">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                📝 Basic SEO
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <FormLabel label="Meta Title" />
                <TextField
                  name="metaTitle"
                  value={formData.metaTitle}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      metaTitle: e.target.value,
                    }))
                  }
                  placeholder="Enter meta title"
                />
              </div>

              <div>
                <FormLabel label="Meta Tags" />
                <TextField
                  name="metaTags"
                  value={formData.metaTags}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      metaTags: e.target.value,
                    }))
                  }
                  placeholder="Enter meta tags"
                />
              </div>

              <div>
                <FormLabel label="Meta Keywords" />
                <div className="mb-3 flex gap-2">
                  <TextField
                    name="metaKeywordInput"
                    value={formData.metaKeywordInput}
                    onChange={handleMetaKeywordInputChange}
                    placeholder="Enter meta keyword and press Enter"
                    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddMetaKeyword();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    onClick={handleAddMetaKeyword}
                    variant="primary"
                  >
                    Add
                  </Button>
                </div>

                {formData.metaKeywords.length > 0 && (
                  <ul className="flex max-h-40 flex-wrap gap-2 overflow-y-auto px-2">
                    {formData.metaKeywords.map((keyword, index) => (
                      <li
                        key={index}
                        className="flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                      >
                        <span className="mr-2 flex-1 truncate">{keyword}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveMetaKeyword(keyword)}
                        >
                          <IoMdClose size={18} color="red" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <FormLabel label="Focus Keyword" />
                <div className="mb-3 flex gap-2">
                  <TextField
                    name="focusKeywordInput"
                    value={formData.focusKeywordInput}
                    onChange={handleFocusKeywordInputChange}
                    placeholder="Enter focus keyword and press Enter"
                    onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddFocusKeyword();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    onClick={handleAddFocusKeyword}
                    variant="primary"
                  >
                    Add
                  </Button>
                </div>

                {formData.focusKeywords.length > 0 && (
                  <ul className="flex max-h-40 flex-wrap gap-2 overflow-y-auto px-2">
                    {formData.focusKeywords.map((keyword, index) => (
                      <li
                        key={index}
                        className="flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                      >
                        <span className="mr-2 flex-1 truncate">{keyword}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFocusKeyword(keyword)}
                        >
                          <IoMdClose size={18} color="red" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="md:col-span-2">
                <FormLabel label="Meta Description" />
                <textarea
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  rows={4}
                  value={formData.metaDescription}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      metaDescription: e.target.value,
                    }))
                  }
                  placeholder="Enter meta description"
                />
              </div>
            </div>

            {/* 🌐 Open Graph (Social Sharing) */}
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                🌐 Open Graph (Social Sharing)
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <FormLabel label="OG Title" />
                <TextField
                  name="ogTitle"
                  value={formData.ogTitle}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      ogTitle: e.target.value,
                    }))
                  }
                  placeholder="Leave empty to use Meta Title"
                />
              </div>

              <div className="md:col-span-1" />

              <div className="md:col-span-2">
                <FormLabel label="OG Description" />
                <textarea
                  name="ogDescription"
                  rows={2}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  value={formData.ogDescription}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      ogDescription: e.target.value,
                    }))
                  }
                  placeholder="Leave empty to use Meta Description"
                />
              </div>
            </div>

            {/* 🔗 Canonical URL & Structured Data */}
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                🔗 Canonical URL & Structured Data
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <FormLabel label="Canonical URL" />
                <TextField
                  name="canonicalUrl"
                  value={formData.canonicalUrl}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      canonicalUrl: e.target.value,
                    }))
                  }
                  placeholder="https://rfinfra.com/blog/slug (auto-generated if empty)"
                />
              </div>
            </div>

            <div className="mt-4">
              <FormLabel label="Structured Data (JSON-LD)" />
              <textarea
                name="structuredData"
                rows={8}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                value={formData.structuredData}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    structuredData: e.target.value,
                  }))
                }
                placeholder='{"@context":"https://schema.org","@type":"BlogPosting","headline":"...","description":"..."}'
              />
              <p className="mt-1 text-xs text-gray-400">
                Enter valid JSON-LD schema for this blog post. This will be
                rendered as structured data on the blog page.
              </p>
            </div>
          </div>

          <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FiFileText className="h-5 w-5 text-blue-600" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                  ❓ Frequently Asked Questions (FAQs)
                </h2>
              </div>
              <Button
                type="button"
                onClick={handleAddFaq}
                variant="primary"
                className="text-sm"
              >
                + Add FAQ
              </Button>
            </div>

            {faqs.length === 0 ? (
              <p className="text-sm italic text-gray-500 dark:text-gray-400">
                No FAQs added yet. Click &quot;+ Add FAQ&quot; to add questions
                and answers.
              </p>
            ) : (
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="relative space-y-3 rounded-lg border border-gray-200 p-4 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        FAQ #{index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFaq(index)}
                        className="p-1 text-red-500 transition-colors hover:text-red-700"
                        title="Remove FAQ"
                      >
                        <FiTrash2 size={18} />
                      </button>
                    </div>
                    <div>
                      <FormLabel label="Question" />
                      <TextField
                        name={`faq-question-${index}`}
                        value={faq.question}
                        onChange={(e) =>
                          handleFaqChange(index, "question", e.target.value)
                        }
                        placeholder="Enter question (e.g. What is a PEB building?)"
                      />
                    </div>
                    <div>
                      <FormLabel label="Answer" />
                      <TextEditor
                        value={faq.answer}
                        minHeight="min-h-[140px]"
                        onChange={(content) =>
                          handleFaqChange(index, "answer", content)
                        }
                        placeholder="Enter detailed answer..."
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end gap-2">
            {isEdit && (
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  if (returnPage) {
                    router.push(`/blog?page=${returnPage}`);
                  } else {
                    router.push("/blogs");
                  }
                }}
              >
                Cancel
              </Button>
            )}
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isEdit
                ? isSubmitting
                  ? "Update..."
                  : "Update Blog"
                : isSubmitting
                  ? "Create..."
                  : "Create Blog"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBlogPage;
