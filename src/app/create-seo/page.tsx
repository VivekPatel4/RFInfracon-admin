"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import TextField from "@/components/ui/TextField";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { FormLabel } from "@/components/ui/FormLabel";
import { createSeo, getSeoByPage, updateSeo, getAllSeo } from "@/services/SeoService";
import { toast } from "react-hot-toast";
import { IoMdClose } from "react-icons/io";

const PAGE_OPTIONS = [
    { label: "Home", value: "home" },
    { label: "About Us", value: "about-us" },
    { label: "Projects", value: "projects" },
    { label: "Services", value: "services" },
    { label: "Products", value: "products" },
    { label: "Industries Served", value: "industries-served" },
    { label: "Industrial Served (Legacy)", value: "industrial-served" },
    { label: "Capabilities", value: "capabilities" },
    { label: "Contact Us", value: "contact-us" },
    { label: "Blog", value: "blog" },
    { label: "Service Location", value: "service-location" },
    { label: "Landing Page", value: "landing-page" },
    { label: "PEB Gujarat", value: "pebgujarat" },
    { label: "Privacy Policy", value: "privacy-policy" },
    { label: "Terms and Conditions", value: "terms-and-conditions" },
];

const SERVICE_OPTIONS = [
    { label: "Select Service", value: "services" },
    { label: "PEB Plus", value: "peb-plus" },
    { label: "PEB Precast", value: "peb-precast" },
    { label: "Pre-Engineered Buildings", value: "pre-engineered-buildings" },
    { label: "PEB Steel Buildings (Legacy)", value: "peb-steel-buildings" },
    { label: "Warehouse Construction", value: "warehouse-construction" },
    { label: "Prefab Building Solutions", value: "prefab-building-solutions" },
    { label: "Structural Steel Fabrication", value: "structural-steel-fabrication" },
    { label: "Industrial Shed Construction", value: "industrial-shed-construction" },
    { label: "Turnkey Industrial EPC Projects", value: "turnkey-industrial-epc-projects" },
];

const SERVICE_SLUGS = SERVICE_OPTIONS.map(opt => opt.value);

const LOCATION_OPTIONS = [
    { label: "PEB Structure Manufacturer", value: "peb-structure-manufacturer" },
    { label: "Industrial Shed Manufacturer", value: "industrial-shed-manufacturer" },
    { label: "Warehouse Construction (Ahmedabad)", value: "warehouse-construction-company" },
    { label: "PEB Buildings in Changodar", value: "peb-buildings-in-changodar" },
    { label: "PEB Structures in Sanand", value: "peb-structures-in-sanand" },
    { label: "PEB Construction in Vatva GIDC", value: "peb-construction-in-vatva-gidc" },
    { label: "Factory Shed Construction in Naroda GIDC", value: "factory-shed-construction-in-naroda-gidc" },
    { label: "PEB Structure (Odhav GIDC)", value: "peb-structure-in-odhav-gidc" },
    { label: "PEB Construction (Kathwada GIDC)", value: "peb-construction-in-kathwada-gidc" },
    { label: "Industrial Construction (Aslali)", value: "industrial-construction-in-aslali" },
    { label: "Warehouse Construction (Bavla)", value: "warehouse-construction-in-bavla" },
    { label: "Factory Setup (Gujarat)", value: "factory-setup-company" },
    { label: "PEB Structure Services (Dahej SEZ)", value: "peb-structure-services-in-dahej-sez" },
    { label: "Industrial Shed Construction (Vapi)", value: "industrial-shed-construction-in-vapi" },
    { label: "PEB Contractor (Rajkot)", value: "peb-contractor-in-rajkot" },
    { label: "Industrial Shed (Vadodara)", value: "industrial-shed-in-vadodara" },
    { label: "Industrial Shed Services (Mehsana)", value: "industrial-shed-in-mehsana" },
];

const LOCATION_SLUGS = LOCATION_OPTIONS.map(opt => opt.value);

const ROBOTS_OPTIONS = [
    { label: "Index, Follow", value: "index, follow" },
    { label: "NoIndex, Follow", value: "noindex, follow" },
    { label: "NoIndex, NoFollow", value: "noindex, nofollow" },
    { label: "Index, NoFollow", value: "index, nofollow" },
];

const TWITTER_CARD_OPTIONS = [
    { label: "Summary Large Image", value: "summary_large_image" },
    { label: "Summary", value: "summary" },
];

const CreateSeo = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const seoId = searchParams.get("id");

    const [formData, setFormData] = useState({
        page: "",
        title: "",
        description: "",
        keywords: "",
        canonicalUrl: "",
        robots: "index, follow",
        ogTitle: "",
        ogDescription: "",
        ogImage: "",
        twitterCard: "summary_large_image",
        structuredData: "",
    });

    const [currentKeywordInput, setCurrentKeywordInput] = useState("");
    const [keywordsList, setKeywordsList] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const isService = formData.page === "services" || SERVICE_SLUGS.includes(formData.page);
    const isLocation = formData.page === "service-location" || LOCATION_SLUGS.includes(formData.page);
    const isSubActive = isService || isLocation;

    useEffect(() => {
        const fetchSeo = async () => {
            if (seoId) {
                setIsFetching(true);
                try {
                    const response = await getAllSeo();
                    const seo = response.data.find((item: any) => item._id === seoId);
                    if (seo) {
                        setFormData({
                            page: seo.page || "",
                            title: seo.title || "",
                            description: seo.description || "",
                            keywords: seo.keywords || "",
                            canonicalUrl: seo.canonicalUrl || "",
                            robots: seo.robots || "index, follow",
                            ogTitle: seo.ogTitle || "",
                            ogDescription: seo.ogDescription || "",
                            ogImage: seo.ogImage || "",
                            twitterCard: seo.twitterCard || "summary_large_image",
                            structuredData: seo.structuredData || "",
                        });
                        if (seo.keywords) {
                            setKeywordsList(seo.keywords.split(',').map((k: string) => k.trim()).filter(Boolean));
                        }
                        // Show advanced section if any advanced field has data
                        if (seo.canonicalUrl || seo.ogTitle || seo.ogDescription || seo.ogImage || seo.structuredData) {
                            setShowAdvanced(true);
                        }
                    }
                } catch (error) {
                    console.error("Error fetching SEO:", error);
                    toast.error("Error fetching SEO details");
                } finally {
                    setIsFetching(false);
                }
            }
        };

        fetchSeo();
    }, [seoId]);

    const handleInputChange = (field: string, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleAddKeyword = () => {
        if (currentKeywordInput.trim()) {
            setKeywordsList(prev => [...prev, currentKeywordInput.trim()]);
            setCurrentKeywordInput("");
        }
    };

    const handleRemoveKeyword = (index: number) => {
        setKeywordsList(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Validate structured data if provided
        if (formData.structuredData) {
            try {
                JSON.parse(formData.structuredData);
            } catch {
                toast.error("Structured Data must be valid JSON");
                setLoading(false);
                return;
            }
        }

        const submitData = {
            ...formData,
            keywords: keywordsList.join(', ')
        };

        try {
            if (seoId) {
                await updateSeo(seoId, submitData);
                toast.success("SEO updated successfully");
            } else {
                await createSeo(submitData);
                toast.success("SEO created successfully");
            }
            router.push("/seo");
        } catch (error: any) {
            console.error("Error saving SEO:", error);
            toast.error(error.response?.data?.message || "Error saving SEO");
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
                {seoId ? "Edit SEO" : "Create New SEO"}
            </h1>

            <form onSubmit={handleSubmit}>
                {/* === BASIC SEO SECTION === */}
                <div className="mb-6">
                    <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                        📝 Basic SEO
                    </h2>
                    <div className={`grid grid-cols-1 ${isSubActive ? "md:grid-cols-3" : "md:grid-cols-2"} gap-5 mb-3 items-start`}>
                        {/* Page selection */}
                        <div>
                            {!seoId ? (
                                <Select
                                    label="Page Name"
                                    required
                                    name="page"
                                    value={
                                        isService ? "services" :
                                            isLocation ? "service-location" :
                                                formData.page
                                    }
                                    onChange={(value) => handleInputChange("page", value)}
                                    options={PAGE_OPTIONS}
                                    placeholder="Select Page"
                                />
                            ) : (
                                <div>
                                    <FormLabel label="Page Name" required htmlFor="page" />
                                    <TextField
                                        name="page"
                                        value={
                                            isService ? "Services" :
                                                isLocation ? "Service Location" :
                                                    formData.page
                                        }
                                        onChange={() => { }}
                                        disabled={true}
                                        placeholder="Page Name"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Sub-Route Selection (Services) */}
                        {isService && (
                            <div>
                                {!seoId ? (
                                    <Select
                                        label="Select Service"
                                        required
                                        name="service_route"
                                        value={formData.page}
                                        onChange={(value) => handleInputChange("page", value)}
                                        options={SERVICE_OPTIONS}
                                        placeholder="Select Service Route"
                                    />
                                ) : (
                                    <div>
                                        <FormLabel label="Service Route" required htmlFor="sub_route" />
                                        <TextField
                                            name="sub_route"
                                            value={formData.page}
                                            onChange={() => { }}
                                            disabled={true}
                                            placeholder="Route"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Sub-Route Selection (Service Location) */}
                        {isLocation && (
                            <div>
                                {!seoId ? (
                                    <Select
                                        label="Select Service Location"
                                        required
                                        name="location_route"
                                        value={formData.page}
                                        onChange={(value) => handleInputChange("page", value)}
                                        options={LOCATION_OPTIONS}
                                        placeholder="Select Service Location"
                                    />
                                ) : (
                                    <div>
                                        <FormLabel label="Service Location Route" required htmlFor="sub_route" />
                                        <TextField
                                            name="sub_route"
                                            value={formData.page}
                                            onChange={() => { }}
                                            disabled={true}
                                            placeholder="Route"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <FormLabel label="Meta Title" required htmlFor="title" />
                            <TextField
                                name="title"
                                value={formData.title}
                                onChange={(e) => handleInputChange("title", e.target.value)}
                                placeholder="Enter meta title (50-60 characters recommended)"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                                {formData.title.length}/60 characters
                            </p>
                        </div>

                        <div className={isSubActive ? "md:col-span-2" : "md:col-span-1"}>
                            <FormLabel label="Keywords" htmlFor="keywords" />
                            <div className="flex gap-2 mb-3">
                                <TextField
                                    name="keywordInput"
                                    value={currentKeywordInput}
                                    onChange={(e) => setCurrentKeywordInput(e.target.value)}
                                    placeholder="Enter keyword and press Enter"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddKeyword();
                                        }
                                    }}
                                />
                                <Button
                                    type="button"
                                    onClick={handleAddKeyword}
                                    variant="primary"
                                >
                                    Add
                                </Button>
                            </div>

                            {keywordsList.length > 0 && (
                                <ul className="flex flex-wrap gap-2 max-h-40 overflow-y-auto px-2">
                                    {keywordsList.map((keyword, index) => (
                                        <li key={index} className="flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800 dark:bg-gray-900 dark:text-gray-200">
                                            <span className="truncate flex-1 mr-2">{keyword}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveKeyword(index)}
                                            >
                                                <IoMdClose size={18} color="red" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div>
                            <Select
                                label="Robots Meta"
                                name="robots"
                                value={formData.robots}
                                onChange={(value) => handleInputChange("robots", value)}
                                options={ROBOTS_OPTIONS}
                                placeholder="Select Robots Directive"
                            />
                        </div>

                        <div className={isSubActive ? "md:col-span-3" : "md:col-span-2"}>
                            <FormLabel label="Meta Description" htmlFor="description" />
                            <textarea
                                name="description"
                                rows={3}
                                className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:focus:border-primary"
                                value={formData.description}
                                onChange={(e) => handleInputChange("description", e.target.value)}
                                placeholder="Enter meta description (150-160 characters recommended)"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                                {formData.description.length}/160 characters
                            </p>
                        </div>
                    </div>
                </div>

                {/* === TOGGLE ADVANCED === */}
                <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="mb-4 text-sm font-medium text-primary hover:underline flex items-center gap-1"
                >
                    {showAdvanced ? "▼" : "▶"} Advanced SEO Settings (Open Graph, Twitter, Structured Data)
                </button>

                {showAdvanced && (
                    <>
                        {/* === OPEN GRAPH SECTION === */}
                        <div className="mb-6">
                            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                                🌐 Open Graph (Social Sharing)
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <FormLabel label="OG Title" htmlFor="ogTitle" />
                                    <TextField
                                        name="ogTitle"
                                        value={formData.ogTitle}
                                        onChange={(e) => handleInputChange("ogTitle", e.target.value)}
                                        placeholder="Leave empty to use Meta Title"
                                    />
                                </div>

                                <div>
                                    <FormLabel label="OG Image URL" htmlFor="ogImage" />
                                    <TextField
                                        name="ogImage"
                                        value={formData.ogImage}
                                        onChange={(e) => handleInputChange("ogImage", e.target.value)}
                                        placeholder="https://... or /uploads/image.jpg"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <FormLabel label="OG Description" htmlFor="ogDescription" />
                                    <textarea
                                        name="ogDescription"
                                        rows={2}
                                        className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:focus:border-primary"
                                        value={formData.ogDescription}
                                        onChange={(e) => handleInputChange("ogDescription", e.target.value)}
                                        placeholder="Leave empty to use Meta Description"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* === TWITTER CARD SECTION === */}
                        <div className="mb-6">
                            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                                🐦 Twitter Card
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <Select
                                        label="Twitter Card Type"
                                        name="twitterCard"
                                        value={formData.twitterCard}
                                        onChange={(value) => handleInputChange("twitterCard", value)}
                                        options={TWITTER_CARD_OPTIONS}
                                        placeholder="Select Twitter Card Type"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* === CANONICAL & STRUCTURED DATA === */}
                        <div className="mb-6">
                            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                                🔗 Canonical URL & Structured Data
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <FormLabel label="Canonical URL" htmlFor="canonicalUrl" />
                                    <TextField
                                        name="canonicalUrl"
                                        value={formData.canonicalUrl}
                                        onChange={(e) => handleInputChange("canonicalUrl", e.target.value)}
                                        placeholder="https://rfinfra.com/page-url (auto-generated if empty)"
                                    />
                                </div>
                            </div>

                            <div className="mt-4">
                                <FormLabel label="Structured Data (JSON-LD)" htmlFor="structuredData" />
                                <textarea
                                    name="structuredData"
                                    rows={8}
                                    className="w-full rounded-xl border border-gray-300 bg-transparent px-4 py-2.5 text-sm font-mono outline-none focus:border-primary dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:focus:border-primary"
                                    value={formData.structuredData}
                                    onChange={(e) => handleInputChange("structuredData", e.target.value)}
                                    placeholder='{"@context":"https://schema.org","@type":"Service","name":"...","description":"..."}'
                                />
                                <p className="text-xs text-gray-400 mt-1">
                                    Enter valid JSON-LD schema. Default schemas (Organization, WebSite, LocalBusiness) are auto-added globally.
                                </p>
                            </div>
                        </div>
                    </>
                )}

                <div className="flex justify-end gap-4">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => router.push("/seo")}
                        disabled={loading}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        disabled={loading}
                    >
                        {loading ? (seoId ? "Updating..." : "Creating...") : (seoId ? "Update SEO" : "Create SEO")}
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default CreateSeo;
