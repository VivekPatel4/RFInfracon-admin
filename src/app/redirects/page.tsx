"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Table, { Column } from "@/components/ui/table";
import { MdModeEdit, MdDelete } from "react-icons/md";
import Button from "@/components/ui/Button";
import { getAllRedirects, deleteRedirect } from "@/services/RedirectService";
import { toast } from "react-hot-toast";
import Tooltip from "@/components/ui/Tooltip";
import EmptyState from "@/components/EmptyState";

interface RedirectEntry {
    _id: string;
    fromUrl: string;
    toUrl: string;
    statusCode: number;
    isActive: boolean;
    createdAt: string;
}

const RedirectList: React.FC = () => {
    const router = useRouter();
    const [redirects, setRedirects] = useState<RedirectEntry[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchRedirects = async () => {
        try {
            setLoading(true);
            const response = await getAllRedirects();
            if (response.status === 200) {
                setRedirects(response.data);
            }
        } catch (error) {
            console.error("Failed to fetch redirects", error);
            toast.error("Failed to fetch redirects");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRedirects();
    }, []);

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this redirect?")) {
            try {
                const response = await deleteRedirect(id);
                if (response.status === 200) {
                    toast.success("Redirect deleted successfully");
                    fetchRedirects();
                } else {
                    toast.error("Failed to delete redirect");
                }
            } catch (error) {
                console.error("Error deleting redirect:", error);
                toast.error("Error deleting redirect");
            }
        }
    };

    const columns: Column<RedirectEntry>[] = [
        { title: "SR.NO", key: "index", render: (_, index) => index + 1 },
        {
            title: "From URL",
            key: "fromUrl",
            render: (item) => (
                <code className="text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                    {item.fromUrl}
                </code>
            ),
        },
        {
            title: "To URL",
            key: "toUrl",
            render: (item) => (
                <code className="text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                    {item.toUrl}
                </code>
            ),
        },
        {
            title: "Status",
            key: "statusCode",
            align: "center",
            render: (item) => (
                <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 font-medium">
                    {item.statusCode}
                </span>
            ),
        },
        {
            title: "Active",
            key: "isActive",
            align: "center",
            render: (item) => (
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${item.isActive
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                    {item.isActive ? "Active" : "Inactive"}
                </span>
            ),
        },
        {
            title: "Actions",
            key: "_id",
            align: "center",
            render: (item) => (
                <div className="flex justify-center items-center gap-2">
                    <button
                        onClick={() => router.push(`/create-redirect?id=${item._id}`)}
                        className="cursor-pointer text-gray-600 hover:text-gray-700"
                        aria-label="Edit Redirect"
                    >
                        <Tooltip content="Edit Redirect">
                            <MdModeEdit className="h-5 w-5" />
                        </Tooltip>
                    </button>
                    <button
                        onClick={() => handleDelete(item._id)}
                        className="cursor-pointer text-red-500 hover:text-red-700"
                        aria-label="Delete Redirect"
                    >
                        <Tooltip content="Delete Redirect">
                            <MdDelete className="h-5 w-5" />
                        </Tooltip>
                    </button>
                </div>
            ),
        },
    ];

    if (loading) {
        return (
            <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
                <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 mb-6">
                    URL Redirects
                </h1>
                <div className="flex justify-center items-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300">
                    URL Redirects ({redirects.length})
                </h1>
                <Button
                    variant="primary"
                    onClick={() => router.push("/create-redirect")}
                >
                    + Add Redirect
                </Button>
            </div>
            <div className="overflow-x-auto">
                {redirects.length === 0 ? (
                    <EmptyState message="No redirects configured." />
                ) : (
                    <Table
                        columns={columns}
                        data={redirects}
                        className="min-w-full dark:divide-gray-700"
                    />
                )}
            </div>
        </div>
    );
};

export default RedirectList;
