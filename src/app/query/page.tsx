"use client";

import React, { useState, useEffect } from "react";
import Table, { Column } from "@/components/ui/table";
import CommonDialog from "@/components/ui/Dialogbox";
import { EyeIcon } from "@/components/Layouts/sidebar/icons";
import Tooltip from "@/components/ui/Tooltip";
import Badge from "@/components/ui/Badge";
import { formatPhoneNumber } from "@/lib/utils";
import { getAllContacts, Contact } from "@/services/ContactService";
import EmptyState from "@/components/EmptyState";

export const getInquiryValue = (
  contact: Contact,
  field: "company" | "projectLocation" | "projectType" | "builtUpArea" | "projectStage"
): string => {
  const directValue = (contact as any)?.[field];
  if (directValue && typeof directValue === "string" && directValue.trim()) {
    return directValue.trim();
  }

  if (contact.projectDetails) {
    if (field === "company") {
      const match = contact.projectDetails.match(/Company:\s*([^|]+)/i);
      if (match && match[1]?.trim()) return match[1].trim();
    }
    if (field === "projectLocation") {
      const match = contact.projectDetails.match(/Location:\s*([^|]+)/i);
      if (match && match[1]?.trim()) return match[1].trim();
    }
    if (field === "projectType") {
      const match = contact.projectDetails.match(/Project Type:\s*([^|]+)/i);
      if (match && match[1]?.trim()) return match[1].trim();
      if (contact.serviceRequired && contact.serviceRequired.trim()) {
        return contact.serviceRequired.trim();
      }
    }
    if (field === "builtUpArea") {
      const match = contact.projectDetails.match(
        /(?:Built-up Area|Area):\s*([^|]+)/i
      );
      if (match && match[1]?.trim()) {
        return match[1].trim().replace(/\s*sq\.ft\./i, "").trim();
      }
    }
    if (field === "projectStage") {
      const match = contact.projectDetails.match(
        /(?:Project Stage|Stage):\s*([^|]+)/i
      );
      if (match && match[1]?.trim()) return match[1].trim();
    }
  }

  return "";
};

const ContactList: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewContact, setViewContact] = useState<Contact | null>(null);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllContacts();
      if (response.data?.data) {
        setContacts(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch contacts");
    } finally {
      setLoading(false);
    }
  };

  const handleViewContact = (contact: Contact) => {
    setViewContact(contact);
  };

  const handleCloseViewModal = () => {
    setViewContact(null);
  };

  const isProjectReviewPopup = (c?: Contact | null): boolean => {
    if (!c) return false;
    const src = c.source?.toLowerCase() || "";
    return (
      src.includes("popup") ||
      src.includes("project review") ||
      !!c.projectType ||
      !!c.builtUpArea ||
      !!c.projectStage ||
      (!!c.projectDetails && c.projectDetails.includes("Built-up Area"))
    );
  };

  const columns: Column<Contact>[] = [
    {
      title: "SR.NO",
      key: "index",
      render: (item, index) => (
        <span className="whitespace-nowrap">{index + 1}</span>
      ),
    },
    {
      title: "Name",
      key: "fullName",
      render: (item) => (
        <div className="font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap" title={item.fullName}>
          {item.fullName}
        </div>
      ),
    },
    {
      title: "Company",
      key: "company",
      render: (item) => {
        const val = getInquiryValue(item, "company");
        return (
          <div className="text-gray-700 dark:text-gray-300 whitespace-nowrap" title={val || "-"}>
            {val || "-"}
          </div>
        );
      },
    },
    {
      title: "Phone",
      key: "phoneNumber",
      render: (item) => (
        <a href={`tel:${item.phoneNumber}`} className="text-primary hover:underline font-medium whitespace-nowrap">
          {formatPhoneNumber(item.phoneNumber)}
        </a>
      ),
    },
    {
      title: "Email",
      key: "email",
      render: (item) => {
        const isPopup = isProjectReviewPopup(item);
        const emailValue =
          isPopup ||
          item.email?.includes("@inquiry.rfinfra.com") ||
          !item.email ||
          item.email.trim() === ""
            ? "-"
            : item.email;
        return (
          <div className="text-gray-700 dark:text-gray-300 whitespace-nowrap" title={emailValue}>
            {emailValue}
          </div>
        );
      },
    },
    {
      title: "Service / Type",
      key: "serviceRequired",
      render: (item) => {
        const val = getInquiryValue(item, "projectType") || item.serviceRequired;
        return (
          <div
            className="font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap"
            title={val || "-"}
          >
            {val || "-"}
          </div>
        );
      },
    },
    {
      title: "Source",
      key: "source",
      render: (item) => {
        const isPopup = isProjectReviewPopup(item);
        return (
          <div className="whitespace-nowrap">
            <Badge
              label={item.source || "Contact Us"}
              color={isPopup ? "red" : "blue"}
              size="sm"
            />
          </div>
        );
      },
    },
    {
      title: "Date",
      key: "date",
      render: (item) => {
        if (!item.createdAt) return "-";
        const date = new Date(item.createdAt);
        return (
          <span className="whitespace-nowrap">
            {`${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`}
          </span>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      render: (item) => (
        <div className="flex justify-center whitespace-nowrap">
          <button
            onClick={() => handleViewContact(item)}
            className="cursor-pointer text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
            aria-label="View query"
          >
            <Tooltip content="View query">
              <EyeIcon className="h-5 w-5" />
            </Tooltip>
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
        <h1 className="mb-6 text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
          Manage Query
        </h1>
        <div className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-white p-4 sm:p-6 shadow-md dark:bg-gray-900">
        <h1 className="mb-6 text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
          Manage Query
        </h1>
        <div className="text-center py-10">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={fetchContacts}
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
      <h1 className="mb-6 text-xl sm:text-2xl font-semibold text-primary dark:text-gray-300 text-left">
        Manage Query ({contacts.length})
      </h1>
      <div className="overflow-x-auto">
        {contacts.length === 0 ? (
          <EmptyState message="No Query found." />
        ) : (
          <Table
            columns={columns}
            data={contacts}
            className="min-w-full dark:divide-gray-700"
          />
        )}
      </div>

      {/* View Contact Modal */}
      <CommonDialog
        isOpen={!!viewContact}
        onClose={handleCloseViewModal}
        title={isProjectReviewPopup(viewContact) ? "Project Review Inquiry Details" : "Query"}
        size="lg"
      >
        {viewContact && (
          <div className="space-y-4">
            {isProjectReviewPopup(viewContact) ? (
              /* Specific structured layout for Project Review Popup */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Full Name
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {viewContact.fullName || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Company
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {getInquiryValue(viewContact, "company") || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Phone
                  </h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    <a
                      href={`tel:${viewContact.phoneNumber}`}
                      className="text-primary hover:underline font-medium"
                    >
                      {formatPhoneNumber(viewContact.phoneNumber) || "-"}
                    </a>
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Project Location
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {getInquiryValue(viewContact, "projectLocation") || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Project Type
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {getInquiryValue(viewContact, "projectType") || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Approx. Built-up Area
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {getInquiryValue(viewContact, "builtUpArea")
                      ? (getInquiryValue(viewContact, "builtUpArea").toLowerCase().includes("sq") || getInquiryValue(viewContact, "builtUpArea").toLowerCase().includes("decided")
                          ? getInquiryValue(viewContact, "builtUpArea")
                          : `${getInquiryValue(viewContact, "builtUpArea")} sq.ft.`)
                      : "-"}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Project Stage
                  </h3>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                    {getInquiryValue(viewContact, "projectStage") || "-"}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Source
                  </h3>
                  <div className="mt-1">
                    <Badge label={viewContact.source || "Project Review Popup"} color="red" size="sm" />
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Submitted Date & Time
                  </h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    {viewContact.createdAt
                      ? (() => {
                          const date = new Date(viewContact.createdAt);
                          return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}, ${date.toLocaleTimeString()}`;
                        })()
                      : "-"}
                  </p>
                </div>

                {viewContact.projectDetails && (
                  <div className="sm:col-span-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Summary Details
                    </h3>
                    <div className="mt-1 text-sm text-gray-900 dark:text-gray-100 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 max-h-48 overflow-y-auto leading-relaxed">
                      {viewContact.projectDetails}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Original unmodified layout for Contact Us */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Name</h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100 max-h-20 overflow-auto">
                    {viewContact.fullName || "-"}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    {formatPhoneNumber(viewContact.phoneNumber) || "-"}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Date</h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    {viewContact.createdAt
                      ? (() => {
                          const date = new Date(viewContact.createdAt);
                          return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}, ${date.toLocaleTimeString()}`;
                        })()
                      : "-"}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Service Required</h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    {viewContact.serviceRequired || "-"}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</h3>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                    {viewContact.email || "-"}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Project Details</h3>
                  <div className="mt-1 text-sm text-gray-900 dark:text-gray-100 p-3 bg-gray-50 dark:bg-gray-800 rounded max-h-56 overflow-y-auto">
                    {viewContact.projectDetails || "-"}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CommonDialog>
    </div>
  );
};

export default ContactList;
