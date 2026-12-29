import { createSlice, PayloadAction } from "@reduxjs/toolkit";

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

export interface ProjectFormData {
    title: string;
    slug: string;
    category: string;
    location: string;
    description: string;
    isActive: boolean;
    featured: boolean;
    duration: string;
    features: string[];
}

export interface ProjectState {
    projects: Project[];
    currentProject: Project | null;
    formData: ProjectFormData;
    loading: boolean;
    error: string | null;
    success: boolean;
}

const initialFormData: ProjectFormData = {
    title: "",
    slug: "",
    category: "",
    location: "",
    description: "",
    isActive: true,
    featured: false,
    duration: "",
    features: [],
};

const initialState: ProjectState = {
    projects: [],
    currentProject: null,
    formData: initialFormData,
    loading: false,
    error: null,
    success: false,
};

const projectSlice = createSlice({
    name: "project",
    initialState,
    reducers: {
        setFormField(state, action: PayloadAction<{ field: keyof ProjectFormData; value: string | boolean | string[] }>) {
            const { field, value } = action.payload;
            (state.formData as any)[field] = value;
        },
        setFormData(state, action: PayloadAction<ProjectFormData>) {
            state.formData = action.payload;
        },
        resetForm(state) {
            state.formData = initialFormData;
            state.error = null;
            state.success = false;
        },
        setLoading(state, action: PayloadAction<boolean>) {
            state.loading = action.payload;
        },
        setError(state, action: PayloadAction<string | null>) {
            state.error = action.payload;
        },
        setSuccess(state, action: PayloadAction<boolean>) {
            state.success = action.payload;
        },
        setProjects(state, action: PayloadAction<Project[]>) {
            state.projects = action.payload;
        },
        addProject(state, action: PayloadAction<Project>) {
            state.projects.unshift(action.payload);
        },
        setCurrentProject(state, action: PayloadAction<Project | null>) {
            state.currentProject = action.payload;
        },
    },
});

export const {
    setFormField,
    setFormData,
    resetForm,
    setLoading,
    setError,
    setSuccess,
    setProjects,
    addProject,
    setCurrentProject,
} = projectSlice.actions;

export const projectReducer = projectSlice.reducer;
