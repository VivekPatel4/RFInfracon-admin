import { getMethod } from "./methods";

export interface Contact {
    _id: string;
    fullName: string;
    company?: string;
    phoneNumber: string;
    email: string;
    projectLocation?: string;
    projectType?: string;
    builtUpArea?: string;
    projectStage?: string;
    serviceRequired?: string;
    projectDetails: string;
    source?: string;
    isDelete: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ContactResponse {
    statusCode: number;
    data: Contact[];
    message: string;
    success: boolean;
}

export const getAllContacts = async () => {
    const response = await getMethod<ContactResponse>("/api/v1/contact/get-all-contacts");
    return response;
};
