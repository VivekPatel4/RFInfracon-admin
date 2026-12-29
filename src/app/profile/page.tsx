"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import { FormLabel } from "@/components/ui/FormLabel";
import TextField from "@/components/ui/TextField";
import { Toast } from "@/components/ui/Toast";
import CommonDialog from "@/components/ui/Dialogbox";
import CommonPhoneInput from "@/components/ui/CommonPhoneInput";
import { getImages } from "@/lib/utils";
import { parsePhoneNumber } from "react-phone-number-input";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/Store/Store";
import { UpdateProfile } from "@/services/AdminService";
import { updateAdmin } from "@/Store/Slice/authSlice";
import { getAllContactInfo, createContactInfo, updateContactInfo, ContactInfo } from "@/services/ContactInfoService";
import Link from "next/link";

const Page = () => {
  const dispatch = useDispatch();
  const { admin } = useSelector((state: RootState) => state.auth);
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: admin?.name || "",
    email: admin?.email || "",
    phone: admin?.phone || "",
    avatar: admin?.avatar || "",
  });
  const [formErrors, setFormErrors] = useState({
    name: "",
    email: "",
    phone: "",
    avatar: "",
  });
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({
    oldPassword: "",
    newPassword: "",
  });
  const [profile, setProfile] = useState(admin || {
    _id: "",
    name: "",
    email: "",
    phone: "",
    avatar: "",
  });
  const [imageHash, setImageHash] = useState(Date.now());

  useEffect(() => {
    if (admin) {
      setProfile(admin);
      setImageHash(Date.now());
      setFormData({
        name: admin.name || "",
        email: admin.email || "",
        phone: admin.phone || "",
        avatar: admin.avatar || "",
      });
    }
  }, [admin]);

  // Contact Info State
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [contactForm, setContactForm] = useState({
    phoneNumber: "",
    email: "",
    address: "",
    mapLink: "",
    manufacturingAddress: "",
    manufacturingMapLink: "",
  });

  useEffect(() => {
    fetchContactInfo();
  }, []);

  const fetchContactInfo = async () => {
    try {
      const response = await getAllContactInfo();
      if (response.data && response.data.data && response.data.data.length > 0) {
        const info = response.data.data[0];
        setContactInfo(info);
        setContactForm({
          phoneNumber: "",
          email: "",
          address: "",
          mapLink: "",
          manufacturingAddress: "",
          manufacturingMapLink: "",
        });
      }
    } catch (error) {
      console.error("Failed to fetch contact info", error);
    }
  };

  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setContactForm({ ...contactForm, [e.target.name]: e.target.value });
  };

  const handleContactSubmit = async () => {
    try {
      if (contactInfo?._id) {
        // Update
        const response = await updateContactInfo(contactInfo._id, contactForm);
        if (response.data && (response.data.success || response.status === 200 || response.status === 201)) {
          showToast("Contact Info updated successfully", "success");
          setContactInfo(response.data.data);
          setIsEditingContact(false);
        }
      } else {
        // Create
        const response = await createContactInfo(contactForm);
        if (response.data && (response.data.success || response.status === 200 || response.status === 201)) {
          showToast("Contact Info created successfully", "success");
          setContactInfo(response.data.data);
          setIsEditingContact(false);
        }
      }
    } catch (error) {
      console.error("Failed to save contact info", error);
      showToast("Failed to save contact info", "error");
    }
  };

  const showToast = (message: string, type: "success" | "error" = "success") =>
    Toast({ message, type });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setFormErrors({ ...formErrors, [name]: "" });

    // Email validation
    if (name === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (value && !emailRegex.test(value)) {
        setFormErrors({ ...formErrors, [name]: "Please enter a valid email address" });
      }
    }

    // Phone validation - allow + sign and digits only
    if (name === "phone") {
      // Allow + sign only at the beginning and digits only
      const phoneRegex = /^\+?[0-9]*$/;
      if (!phoneRegex.test(value)) {
        // Remove any invalid characters
        let cleanValue = value.replace(/[^0-9+]/g, '');

        // Ensure + is only at the beginning
        if (cleanValue.includes('+')) {
          const plusCount = (cleanValue.match(/\+/g) || []).length;
          if (plusCount > 1 || cleanValue[0] !== '+') {
            // Keep only the first + at the beginning
            cleanValue = cleanValue.replace(/\+/g, '');
            cleanValue = '+' + cleanValue;
          }
        }

        // Limit to 16 characters (15 digits + 1 plus sign)
        if (cleanValue.length > 16) {
          cleanValue = cleanValue.substring(0, 16);
        }

        setFormData({ ...formData, [name]: cleanValue });

        // Show error only if value is not empty and doesn't match pattern
        if (value && !/^\+?[0-9]*$/.test(cleanValue)) {
          setFormErrors({ ...formErrors, [name]: "Phone number must contain only digits, optionally start with +" });
        }
      } else if (value.length > 16) {
        // Handle case where user pastes a long valid number
        const trimmedValue = value.substring(0, 16);
        setFormData({ ...formData, [name]: trimmedValue });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleUpdate = async () => {
    const errors: any = {};
    if (!formData.name) errors.name = "Name is required";

    // Email validation
    if (!formData.email) {
      errors.email = "Email is required";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        errors.email = "Please enter a valid email address";
      }
    }

    // Phone validation
    if (!formData.phone) {
      errors.phone = "Phone is required";
    } else {
      // Allow + sign and digits only, with max length of 16 (15 digits + 1 plus sign)
      const phoneRegex = /^\+?[0-9]{1,15}$/;
      if (!phoneRegex.test(formData.phone)) {
        errors.phone = "Phone number must contain only digits, optionally start with +, and be maximum 15 digits";
      }
    }

    setFormErrors(errors);

    if (Object.keys(errors).length) return;

    try {
      if (!admin?._id) return;
      const payload = {
        id: admin._id,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      };
      const updatedAdmin = await UpdateProfile(payload, selectedFile || undefined);
      dispatch(updateAdmin(updatedAdmin.data));
      showToast("Profile updated successfully", "success");
      setIsEditing(false);
      setSelectedFile(null);
      setPreview(null);
    } catch (error) {
      console.log(error);
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
    setPasswordErrors({ ...passwordErrors, [e.target.name]: "" });
  };

  const handlePasswordSubmit = async () => {
    const errors: any = {};
    if (!passwordData.oldPassword)
      errors.oldPassword = "Old password is required";
    if (!passwordData.newPassword)
      errors.newPassword = "New password is required";
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    try {
      if (!admin?._id) return;
      const password = await UpdateProfile({
        id: admin._id,
        newPassword: passwordData.newPassword,
        oldPassword: passwordData.oldPassword,
      });
      if (password) {
        showToast("Password changed successfully", "success");
        setPasswordData({ oldPassword: "", newPassword: "" });
        setIsChangingPassword(false);
      }
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className="flex flex-col gap-8 p-6 lg:flex-row lg:items-start lg:justify-start">
      <div className="w-full flex flex-col gap-6">
        {isEditing ? (
          <div className="rounded-xl p-6 shadow bg-white dark:bg-gray-800">
            <h2 className="mb-4 text-2xl font-bold text-gray-800 dark:text-gray-100">
              Update Profile
            </h2>
            <div className="space-y-4">
              <div>
                <FormLabel label="Name" required />
                <TextField
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                />
                {formErrors.name && (
                  <p className="text-sm text-red-600">{formErrors.name}</p>
                )}
              </div>

              <div>
                <FormLabel label="Email" required />
                <TextField
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  error={formErrors.email}
                />
              </div>
              <div>
                <CommonPhoneInput
                  label="Phone"
                  required
                  name="phone"
                  value={`${formData.phone || ""}`}
                  onChange={(value) => {
                    if (value) {
                      try {
                        const parsedPhone = parsePhoneNumber(value);
                        if (parsedPhone) {
                          setFormData({
                            ...formData,
                            phone: value,
                          });
                        } else {
                          setFormData({ ...formData, phone: value });
                        }
                      } catch (error) {
                        setFormData({ ...formData, phone: value });
                      }
                    } else {
                      setFormData({ ...formData, phone: "" });
                    }
                    setFormErrors({ ...formErrors, phone: "" });
                  }}
                  onClearError={() => setFormErrors({ ...formErrors, phone: "" })}
                  onTouch={() => { }}
                  error={formErrors.phone}
                  touched={!!formErrors.phone}
                />
              </div>

              <div>
                <FormLabel label="Avatar" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-700"
                />
                {(preview || formData.avatar) && (
                  <div className="mt-3 cursor-pointer" onClick={() => setShowImagePreview(true)}>
                    <Image
                      src={preview ? preview : `${getImages(formData.avatar)}?t=${imageHash}`}
                      alt="avatar"
                      width={96}
                      height={96}
                      className="h-24 w-24 rounded-full object-cover"
                      unoptimized
                    />
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button
                  color="primary"
                  onClick={handleUpdate}
                  className="w-full sm:w-auto"
                >
                  Save
                </Button>
                <Button
                  color="gray"
                  onClick={() => setIsEditing(false)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        ) : isChangingPassword ? (
          <div className="rounded-xl p-6 shadow bg-white dark:bg-gray-800">
            <h2 className="mb-4 text-2xl font-bold text-gray-800 dark:text-gray-100">
              Change Password
            </h2>
            <div className="space-y-4">
              <div>
                <FormLabel label="Old Password" required />
                <TextField
                  type="password"
                  name="oldPassword"
                  value={passwordData.oldPassword}
                  onChange={handlePasswordChange}
                />
                {passwordErrors.oldPassword && (
                  <p className="text-sm text-red-600">
                    {passwordErrors.oldPassword}
                  </p>
                )}
              </div>
              <div>
                <FormLabel label="New Password" required />
                <TextField
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                />
                {passwordErrors.newPassword && (
                  <p className="text-sm text-red-600">
                    {passwordErrors.newPassword}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button
                  color="primary"
                  onClick={handlePasswordSubmit}
                  className="w-full sm:w-auto"
                >
                  Change Password
                </Button>
                <Button
                  color="gray"
                  onClick={() => setIsChangingPassword(false)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 rounded-xl p-6 shadow bg-white dark:bg-gray-800">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
              Profile
            </h2>
            {profile.avatar && (
              <div className="cursor-pointer" onClick={() => setShowImagePreview(true)}>
                <Image
                  src={`${getImages(profile.avatar)}?t=${imageHash}`}
                  alt="avatar"
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-full object-cover"
                  unoptimized
                />
              </div>
            )}
            <div className="w-full space-y-3">
              <h1 className="break-words text-3xl font-bold text-gray-800 dark:text-gray-100">
                {profile.name}
              </h1>
              <div className="mt-4 space-y-1 break-words text-base text-gray-700 dark:text-gray-300">
                <p>
                  <span className="font-semibold">Email:</span>{" "}
                  {profile.email}
                </p>
                <p>
                  <span className="font-semibold">Phone:</span>{" "}
                  {profile.phone}
                </p>
              </div>
              <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row">
                <Button color="primary" onClick={() => setIsEditing(true)}>
                  Update Profile
                </Button>
                <Button
                  color="primary"
                  onClick={() => setIsChangingPassword(true)}
                >
                  Change Password
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Contact Info Section */}
      <div className="w-full flex flex-col gap-6">
        <div className="rounded-xl p-6 shadow bg-white dark:bg-gray-800">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
              Company Contact Info
            </h2>
            {!isEditingContact && (
              <Button
                color="primary"
                onClick={() => {
                  if (contactInfo) {
                    setContactForm({
                      phoneNumber: contactInfo.phoneNumber,
                      email: contactInfo.email,
                      address: contactInfo.address,
                      mapLink: contactInfo.mapLink,
                      manufacturingAddress: contactInfo.manufacturingAddress || "",
                      manufacturingMapLink: contactInfo.manufacturingMapLink || "",
                    });
                  }
                  setIsEditingContact(true);
                }}
                className="py-1 px-3 text-sm h-fit"
              >
                {contactInfo ? "Edit" : "Create"}
              </Button>
            )}
          </div>

          {isEditingContact ? (
            <div className="space-y-4">
              <div>
                <CommonPhoneInput
                  label="Phone Number"
                  required
                  name="phoneNumber"
                  value={contactForm.phoneNumber}
                  onChange={(value) => setContactForm({ ...contactForm, phoneNumber: value || "" })}
                  onClearError={() => { }}
                  onTouch={() => { }}
                  error={undefined}
                  touched={false}
                />
              </div>
              <div>
                <FormLabel label="Email" required />
                <TextField
                  type="email"
                  name="email"
                  value={contactForm.email}
                  onChange={handleContactChange}
                  placeholder="contact@company.com"
                />
              </div>
              <div>
                <FormLabel label="Address" required />
                <TextField
                  type="text"
                  name="address"
                  value={contactForm.address}
                  onChange={handleContactChange}
                  placeholder="123 Street, City, Country"
                />
              </div>
              <div>
                <FormLabel label="Map Link" required />
                <TextField
                  type="text"
                  name="mapLink"
                  value={contactForm.mapLink}
                  onChange={handleContactChange}
                  placeholder="https://maps.google.com/..."
                />
              </div>
              <div>
                <FormLabel label="Manufacturing Plant Address" />
                <TextField
                  type="text"
                  name="manufacturingAddress"
                  value={contactForm.manufacturingAddress}
                  onChange={handleContactChange}
                  placeholder="Manufacturing plant address"
                />
              </div>
              <div>
                <FormLabel label="Manufacturing Plant Map Link" />
                <TextField
                  type="text"
                  name="manufacturingMapLink"
                  value={contactForm.manufacturingMapLink}
                  onChange={handleContactChange}
                  placeholder="https://maps.google.com/..."
                />
              </div>
              <div className="mt-6 flex gap-3">
                <Button color="primary" onClick={handleContactSubmit}>
                  Save
                </Button>
                <Button color="gray" onClick={() => setIsEditingContact(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : contactInfo ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Phone</h3>
                <p className="text-base text-gray-800 dark:text-gray-200">{contactInfo.phoneNumber}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Email</h3>
                <p className="text-base text-gray-800 dark:text-gray-200">{contactInfo.email}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Address</h3>
                <p className="text-base text-gray-800 dark:text-gray-200">{contactInfo.address}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Map Link</h3>
                <Link
                  href={contactInfo.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary line-clamp-2 hover:underline break-all"
                >
                  {contactInfo.mapLink}
                </Link>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Manufacturing Plant Address</h3>
                <p className="text-base text-gray-800 dark:text-gray-200">{contactInfo.manufacturingAddress || "N/A"}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Manufacturing Plant Map Link</h3>
                {contactInfo.manufacturingMapLink ? (
                  <Link
                    href={contactInfo.manufacturingMapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary line-clamp-2 hover:underline break-all"
                  >
                    {contactInfo.manufacturingMapLink}
                  </Link>
                ) : (
                  <p className="text-base text-gray-800 dark:text-gray-200">N/A</p>
                )}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-gray-500 dark:text-gray-400">
              <p>No contact information added yet.</p>
              <Button
                color="primary"
                onClick={() => setIsEditingContact(true)}
                className="mt-4"
              >
                Add Contact Info
              </Button>
            </div>
          )}
        </div>
      </div>

      <CommonDialog
        isOpen={showImagePreview}
        onClose={() => setShowImagePreview(false)}
        size="lg"
        title="Profile Picture"
      >
        <div className="flex justify-center">
          <Image
            src={preview ? preview : (profile.avatar ? `${getImages(profile.avatar)}?t=${imageHash}` : '')}
            alt="avatar preview"
            width={500}
            height={500}
            className="rounded-lg object-contain max-h-[80vh]"
            unoptimized
          />
        </div>
      </CommonDialog>

    </div>
  );
};

export default Page;
