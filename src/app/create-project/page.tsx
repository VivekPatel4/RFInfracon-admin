"use client";

import React, { useState, useActionState, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import TextField from "@/components/ui/TextField";
import Select from "@/components/ui/Select";
import TextEditor from "@/components/ui/TextEditor";
import ImageUploader from "@/components/ui/ImageUpload";
import ToggleSwitch from "@/components/ui/Toggle";
import Button from "@/components/ui/Button";
import { FormLabel } from "@/components/ui/FormLabel";
import { createProject, getProjectById, updateProject } from "@/services/ProjectService";
import { toast } from "react-hot-toast";
import { useAppDispatch } from "@/Store/hooks";
import { RootState } from "@/Store/Store";
import {
    setFormField,
    resetForm,
    ProjectFormData,
} from "@/Store/Slice/projectSlice";
import { getImages, getProjectSlug } from "@/lib/utils";
import { useSelector } from "react-redux";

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

const CATEGORY_OPTIONS = [
    { label: "PEB BUILDING", value: "peb-building" },
    { label: "INDUSTRIAL SHED", value: "industrial-shed" },
    { label: "WAREHOUSE", value: "warehouse" },
    { label: "Turnkey EPC", value: "turnkey-epc" },
];

const CreateProject = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const projectId = searchParams.get("id");
    const dispatch = useAppDispatch();
    const formData = useSelector((state: RootState) => state.project.formData);
    const [images, setImages] = useState<ImageItem[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const formRef = useRef<HTMLFormElement>(null);
    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        const fetchProject = async () => {
            if (projectId) {
                setIsFetching(true);
                try {
                    const response = await getProjectById(projectId);
                    const project = response.data.data;
                    const resolvedSlug = (project as any).slug || getProjectSlug(project);
                    dispatch(setFormField({ field: "title", value: project.title }));
                    dispatch(setFormField({ field: "slug", value: resolvedSlug }));
                    dispatch(setFormField({ field: "category", value: project.category }));
                    dispatch(setFormField({ field: "location", value: project.location }));
                    dispatch(setFormField({ field: "description", value: project.description }));
                    dispatch(setFormField({ field: "featured", value: project.featured ?? false }));
                    dispatch(setFormField({ field: "duration", value: (project as any).duration ?? "" }));
                    dispatch(setFormField({ field: "features", value: (project as any).features ?? [] }));

                    // Set existing images with deduplication
                    if (project.projectImages && project.projectImages.length > 0) {
                        const existingImages: ImageItem[] = [];
                        const seenUrls = new Set<string>();

                        project.projectImages.forEach((img: string, index: number) => {
                            const fullUrl = getImages(img);
                            if (!seenUrls.has(fullUrl)) {
                                seenUrls.add(fullUrl);
                                existingImages.push({
                                    id: `existing-${index}-${img}`,
                                    url: fullUrl,
                                });
                            }
                        });
                        setImages(existingImages);
                    }

                } catch (error) {
                    console.error("Error fetching project:", error);
                    toast.error("Error fetching project details");
                } finally {
                    setIsFetching(false);
                }
            } else {
                dispatch(resetForm());
                setImages([]);
            }
        };

        fetchProject();
    }, [projectId, dispatch]);

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.title.trim()) {
            newErrors.title = "Title is required";
        }
        if (!formData.category) {
            newErrors.category = "Category is required";
        }
        if (!formData.location.trim()) {
            newErrors.location = "Location is required";
        }
        if (!formData.description.trim() || formData.description === "<p></p>") {
            newErrors.description = "Description is required";
        }
        if (images.length === 0) {
            newErrors.images = "At least one project image is required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const submitProjectAction = async (
        prevState: ActionState,
        formDataSubmit: FormData
    ): Promise<ActionState> => {
        // Validate before submission
        if (!validateForm()) {
            return { success: false, error: "Please fill in all required fields" };
        }

        try {
            const submitData = new FormData();
            submitData.append("title", formData.title);
            if (formData.slug !== undefined) {
                submitData.append("slug", formData.slug.trim());
            }
            submitData.append("category", formData.category);
            submitData.append("location", formData.location);
            submitData.append("description", formData.description);
            submitData.append("isActive", String(formData.isActive));
            submitData.append("featured", String(formData.featured));
            submitData.append("duration", formData.duration);
            formData.features.forEach((feature: string) => {
                submitData.append("features", feature);
            });
            const appendedFiles = new Set<string>();
            images.forEach((image) => {
                if (image.file) {
                    const fileKey = `${image.file.name}-${image.file.size}`;
                    if (!appendedFiles.has(fileKey)) {
                        appendedFiles.add(fileKey);
                        submitData.append("projectImages", image.file);
                    }
                }
            });

            // For existing images (URLs to keep) - ONLY for update
            if (projectId) {
                const appendedPaths = new Set<string>();
                images.forEach((image) => {
                    if (!image.file) {
                        let imagePath = image.url;
                        try {
                            const urlObj = new URL(image.url);
                            imagePath = urlObj.pathname;
                        } catch (e) {
                            imagePath = image.url;
                        }
                        if (imagePath && !appendedPaths.has(imagePath)) {
                            appendedPaths.add(imagePath);
                            submitData.append("projectImages", imagePath);
                        }
                    }
                });
                if (appendedPaths.size === 0) {
                    submitData.append("projectImages", "");
                }
            }

            let response;
            if (projectId) {
                response = await updateProject(projectId, submitData);
            } else {
                response = await createProject(submitData);
            }

            if (response.status === 201 || response.status === 200) {
                return { success: true, error: null };
            }
            return { success: false, error: "Something went wrong. Please try again." };
        } catch (err: any) {
            return {
                success: false,
                error: err.response?.data?.message || `Failed to ${projectId ? 'update' : 'create'} project`,
            };
        }
    };

    const [state, formAction, isPending] = useActionState(submitProjectAction, initialState);

    // Handle success/error effects
    useEffect(() => {
        if (state.success) {
            toast.success(`Project ${projectId ? 'updated' : 'created'} successfully!`);
            dispatch(resetForm());
            router.push("/project");
        }
        if (state.error) {
            toast.error(state.error);
        }
    }, [state, dispatch, router, projectId]);

    const handleInputChange = (field: keyof ProjectFormData, value: string | boolean) => {
        dispatch(setFormField({ field, value }));
        // Clear error when user starts typing
        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: "" }));
        }
    };

    const handleImagesChange = (newImages: ImageItem[]) => {
        setImages(newImages);
        if (errors.images && newImages.length > 0) {
            setErrors((prev) => ({ ...prev, images: "" }));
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
                {projectId ? "Edit Project" : "Create New Project"}
            </h1>

            <form action={formAction} ref={formRef} className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-gray-200 dark:border-gray-700 h-fit">
                        <ImageUploader
                            images={images}
                            onChange={handleImagesChange}
                            maxFiles={50}
                            maxSizeMB={10}
                            multiple={true}
                            video={true}
                            ImageTitle="Project Images & Videos"
                            replaceImages={false}
                            ImageRatio="Recommended: 16:9 aspect ratio for images/videos"
                            height="h-40"
                        />
                        {errors.images && (
                            <p className="px-6 pb-4 text-sm text-red-600">{errors.images}</p>
                        )}
                    </div>
                    <div className="space-y-6">
                        <div>
                            <FormLabel label="Project Title" required htmlFor="title" />
                            <TextField
                                name="title"
                                value={formData.title}
                                onChange={(e) => handleInputChange("title", e.target.value)}
                                placeholder="Enter project title"
                                error={errors.title}
                            />
                        </div>

                        <div>
                            <FormLabel label="Slug" htmlFor="slug" />
                            <TextField
                                name="slug"
                                value={formData.slug || ""}
                                onChange={(e) => handleInputChange("slug", e.target.value)}
                                placeholder="e.g. v-tech-engineering-unit-ahmedabad"
                                error={errors.slug}
                            />
                            <p className="mt-1 text-xs text-gray-500">
                                The slug is used in the URL (e.g. /projects/your-slug). Only lowercase letters, numbers, and hyphens.
                            </p>
                        </div>

                        <div>
                            <Select
                                label="Category"
                                required
                                name="category"
                                value={formData.category}
                                onChange={(value) => handleInputChange("category", value)}
                                options={CATEGORY_OPTIONS}
                                placeholder="Select category"
                                error={errors.category}
                                searchable
                            />
                        </div>

                        <div>
                            <FormLabel label="Location" required htmlFor="location" />
                            <TextField
                                name="location"
                                value={formData.location}
                                onChange={(e) => handleInputChange("location", e.target.value)}
                                placeholder="Enter project location"
                                error={errors.location}
                            />
                        </div>

                        <div>
                            <FormLabel label="Project Description" required />
                            <TextEditor
                                value={formData.description}
                                onChange={(content) => handleInputChange("description", content)}
                                className="min-h-48"
                            />
                            {errors.description && (
                                <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            <ToggleSwitch
                                checked={formData.featured}
                                onChange={(checked) => handleInputChange("featured", checked)}
                            />
                            <span className="text-gray-900 dark:text-gray-300 font-medium">Featured Project</span>
                        </div>


                        <div>
                            <FormLabel label="Duration" htmlFor="duration" />
                            <TextField
                                name="duration"
                                value={formData.duration}
                                onChange={(e) => handleInputChange("duration", e.target.value)}
                                placeholder="Enter project duration (e.g., 6 Months)"
                            />
                        </div>

                        <div>
                            <FormLabel label="Project Features" />
                            <div className="flex space-x-2 mb-2">
                                <input
                                    type="text"
                                    placeholder="Enter a feature"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            const val = e.currentTarget.value.trim();
                                            if (val && !formData.features.includes(val)) {
                                                dispatch(setFormField({ field: "features", value: [...formData.features, val] }));
                                                e.currentTarget.value = "";
                                            }
                                        }
                                    }}
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                                <Button
                                    type="button"
                                    variant="primary"
                                    onClick={(e) => {
                                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                        const val = input.value.trim();
                                        if (val && !formData.features.includes(val)) {
                                            dispatch(setFormField({ field: "features", value: [...formData.features, val] }));
                                            input.value = "";
                                        }
                                    }}
                                >
                                    Add
                                </Button>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {formData.features.map((feature: string, index: number) => (
                                    <span
                                        key={index}
                                        className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                    >
                                        {feature}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const newFeatures = formData.features.filter((_: string, i: number) => i !== index);
                                                dispatch(setFormField({ field: "features", value: newFeatures }));
                                            }}
                                            className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full text-red-600 hover:text-red-800 dark:text-red-300 dark:hover:text-red-100"
                                        >
                                            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                                <path
                                                    fillRule="evenodd"
                                                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                                    clipRule="evenodd"
                                                />
                                            </svg>
                                        </button>
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-4 border-gray-200 dark:border-gray-700">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                    dispatch(resetForm());
                                    router.push("/project");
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
                                {isPending ? (projectId ? "Updating..." : "Creating...") : (projectId ? "Update Project" : "Create Project")}
                            </Button>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default CreateProject;