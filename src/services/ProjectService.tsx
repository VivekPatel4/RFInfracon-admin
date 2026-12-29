import { postMethod, getMethod, putMethod, deleteMethod } from "./methods";

export interface Project {
    _id: string;
    title: string;
    slug?: string;
    category: string;
    location: string;
    projectImages: string[];
    description: string;
    isActive: boolean;
    featured: boolean;
    duration: string;
    features: string[];
    createdAt: string;
    updatedAt: string;
}

export interface ProjectResponse {
    statusCode: number;
    data: Project;
    message: string;
    success: boolean;
}

export interface ProjectListResponse {
    statusCode: number;
    data: Project[];
    message: string;
    success: boolean;
}

export const createProject = async (formData: FormData) => {
    const response = await postMethod<ProjectResponse>("/api/v1/project/create-project", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response;
};

export const getAllProjects = async () => {
    const response = await getMethod<ProjectListResponse>("/api/v1/project/get-all-projects");
    return response;
};

export const getProjectById = async (id: string) => {
    const response = await getMethod<ProjectResponse>(`/api/v1/project/get-project/${id}`);
    return response;
};

export const updateProject = async (id: string, formData: FormData) => {
    const response = await putMethod<ProjectResponse>(`/api/v1/project/update-project/${id}`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response;
};

export const deleteProject = async (id: string) => {
    const response = await deleteMethod<ProjectResponse>(`/api/v1/project/delete-project/${id}`, {});
    return response;
};
