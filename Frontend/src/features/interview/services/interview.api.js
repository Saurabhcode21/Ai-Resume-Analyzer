import { api } from "../../auth/services/auth.api";

export async function generateInterviewReport({ jobDescription, selfDescription, resumeFile }) {
    const formData = new FormData();
    formData.append("jobDescription", jobDescription);
    if (selfDescription) {
        formData.append("selfDescription", selfDescription);
    }
    if (resumeFile) {
        formData.append("resume", resumeFile);
    }

    const response = await api.post("/api/interview", formData, {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    });

    return response.data;
}

export const generateInterviewReportApi = generateInterviewReport;

export async function getInterviewReportById(interviewId) {
    const response = await api.get(`/api/interview/report/${interviewId}`);
    return response.data;
}

export async function getAllInterviewReports() {
    const response = await api.get("/api/interview/");
    return response.data;
}
