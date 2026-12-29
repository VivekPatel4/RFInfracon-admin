"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Table, { Column } from "@/components/ui/table";
import { MdModeEdit, MdDelete } from "react-icons/md";
import Button from "@/components/ui/Button";
import CommonDialog from "@/components/ui/Dialogbox";
import { getAllSeo, deleteSeo } from "@/services/SeoService";
import { toast } from "react-hot-toast";
import Tooltip from "@/components/ui/Tooltip";
import EmptyState from "@/components/EmptyState";

interface SeoEntry {
    _id: string;
    page: string;
    title: string;
    description: string;
    keywords: string;
    robots: string;
    canonicalUrl: string;
    ogTitle: string;
    ogImage: string;
    createdAt: string;
}

const SeoList: React.FC = () => {
    const router = useRouter();
    const [seoEntries, setSeoEntries] = useState<SeoEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; seoId: string | null }>({
        isOpen: false,
        seoId: null,
    });

    const openDeleteModal = (id: string) => {
        setDeleteModal({ isOpen: true, seoId: id });
    };

    const closeDeleteModal = () => {
        setDeleteModal({ isOpen: false, seoId: null });
    };

    const fetchSeo = async () => {
        try {
            setLoading(true);
            const response = await getAllSeo();
            if (response.status === 200) {
                setSeoEntries(response.data);
            }
        } catch (error) {
            console.error("Failed to fetch SEO entries", error);
            toast.error("Failed to fetch SEO entries");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSeo();
    }, []);

    const confirmDelete = async () => {
        if (!deleteModal.seoId) return;
        try {
            const response = await deleteSeo(deleteModal.seoId);
            if (response.status === 200) {
                toast.success("SEO entry deleted successfully");
                fetchSeo();
                closeDeleteModal();
            } else {
                toast.error("Failed to delete SEO entry");
            }
        } catch (error) {
            console.error("Error deleting SEO entry:", error);
            toast.error("Error deleting SEO entry");
        }
    };

    const columns: Column<SeoEntry>[] = [
        { title: "SR.NO", key: "index", render: (_, index) => index + 1 },
        {
            title: "Page Name",
            key: "page",
            render: (item) => <span className="font-medium capitalize">{item.page}</span>,
        },
        {
            title: "Title",
            key: "title",
            render: (item) => (
                <div className="line-clamp-1 max-w-xs" title={item.title}>
                    {item.title}
                </div>
            ),
        },
        {
            title: "Robots",
            key: "robots",
            render: (item) => (
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${item.robots?.includes('noindex')
                    ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    }`}>
                    {item.robots || "index, follow"}
                </span>
            ),
        },
        {
            title: "OG",
            key: "ogTitle",
            align: "center",
            render: (item) => (
                <span className={`text-xs px-2 py-1 rounded-full ${item.ogTitle || item.ogImage
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                    }`}>
                    {item.ogTitle || item.ogImage ? "✓ Set" : "Default"}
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
                        onClick={() => router.push(`/create-seo?id=${item._id}`)}
                        className="cursor-pointer text-gray-600 hover:text-gray-700"
                        aria-label="Edit SEO"
                    >
                        <Tooltip content="Edit SEO">
                            <MdModeEdit className="h-5 w-5" />
                        </Tooltip>
                    </button>
                    <button
                        onClick={() => openDeleteModal(item._id)}
                        className="cursor-pointer text-red-500 hover:text-red-700"
                        aria-label="Delete SEO"
                    >
                        <Tooltip content="Delete SEO">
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
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
                        Manage SEO
                    </h1>
                </div>
                <div className="flex justify-center items-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h1 className="text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
                    Manage SEO ({seoEntries.length})
                </h1>
                <Button
                    variant="primary"
                    onClick={() => router.push("/create-seo")}
                >
                    + Add New SEO
                </Button>
            </div>
            <div className="overflow-x-auto">
                {seoEntries.length === 0 ? (
                    <EmptyState message="No SEO entries found." />
                ) : (
                    <Table
                        columns={columns}
                        data={seoEntries}
                        className="min-w-full dark:divide-gray-700"
                    />
                )}
            </div>

            {/* Delete Confirmation Dialog */}
            <CommonDialog
                isOpen={deleteModal.isOpen}
                onClose={closeDeleteModal}
                title="Delete SEO Entry"
                size="md"
            >
                <div className="flex flex-col items-center justify-center p-4">
                    <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                        <MdDelete size={24} />
                    </div>
                    <p className="text-center text-gray-600 dark:text-gray-300">
                        Are you sure you want to delete this SEO entry?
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

export default SeoList;
