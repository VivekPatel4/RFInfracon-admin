"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import TextField from "@/components/ui/TextField";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { FormLabel } from "@/components/ui/FormLabel";
import { createRedirect, getAllRedirects, updateRedirect } from "@/services/RedirectService";
import { toast } from "react-hot-toast";

const STATUS_OPTIONS = [
    { label: "301 - Permanent Redirect", value: "301" },
    { label: "302 - Temporary Redirect", value: "302" },
];

const ACTIVE_OPTIONS = [
    { label: "Active", value: "true" },
    { label: "Inactive", value: "false" },
];

const CreateRedirect = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectId = searchParams.get("id");

    const [formData, setFormData] = useState({
        fromUrl: "",
        toUrl: "",
        statusCode: "301",
        isActive: "true",
    });

    const [loading, setLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        const fetchRedirect = async () => {
            if (redirectId) {
                setIsFetching(true);
                try {
                    const response = await getAllRedirects();
                    const redirect = response.data.find((item: any) => item._id === redirectId);
                    if (redirect) {
                        setFormData({
                            fromUrl: redirect.fromUrl || "",
                            toUrl: redirect.toUrl || "",
                            statusCode: String(redirect.statusCode || 301),
                            isActive: String(redirect.isActive ?? true),
                        });
                    }
                } catch (error) {
                    console.error("Error fetching redirect:", error);
                    toast.error("Error fetching redirect details");
                } finally {
                    setIsFetching(false);
                }
            }
        };

        fetchRedirect();
    }, [redirectId]);

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const submitData = {
            fromUrl: formData.fromUrl,
            toUrl: formData.toUrl,
            statusCode: parseInt(formData.statusCode),
            isActive: formData.isActive === "true",
        };

        try {
            if (redirectId) {
                await updateRedirect(redirectId, submitData);
                toast.success("Redirect updated successfully");
            } else {
                await createRedirect(submitData);
                toast.success("Redirect created successfully");
            }
            router.push("/redirects");
        } catch (error: any) {
            console.error("Error saving redirect:", error);
            toast.error(error.response?.data?.message || "Error saving redirect");
        } finally {
            setLoading(false);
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
                {redirectId ? "Edit Redirect" : "Create New Redirect"}
            </h1>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                    <div>
                        <FormLabel label="From URL" required htmlFor="fromUrl" />
                        <TextField
                            name="fromUrl"
                            value={formData.fromUrl}
                            onChange={(e) => handleInputChange("fromUrl", e.target.value)}
                            placeholder="/old-page-url"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                            The old URL path (e.g., /old-page)
                        </p>
                    </div>

                    <div>
                        <FormLabel label="To URL" required htmlFor="toUrl" />
                        <TextField
                            name="toUrl"
                            value={formData.toUrl}
                            onChange={(e) => handleInputChange("toUrl", e.target.value)}
                            placeholder="/new-page-url"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                            The new URL path (e.g., /new-page)
                        </p>
                    </div>

                    <div>
                        <Select
                            label="Redirect Type"
                            name="statusCode"
                            value={formData.statusCode}
                            onChange={(value) => handleInputChange("statusCode", value)}
                            options={STATUS_OPTIONS}
                            placeholder="Select Redirect Type"
                        />
                    </div>

                    <div>
                        <Select
                            label="Status"
                            name="isActive"
                            value={formData.isActive}
                            onChange={(value) => handleInputChange("isActive", value)}
                            options={ACTIVE_OPTIONS}
                            placeholder="Select Status"
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-4">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => router.push("/redirects")}
                        disabled={loading}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        disabled={loading}
                    >
                        {loading ? (redirectId ? "Updating..." : "Creating...") : (redirectId ? "Update Redirect" : "Create Redirect")}
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default CreateRedirect;
