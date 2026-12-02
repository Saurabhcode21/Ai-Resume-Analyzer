import {
    getAllInterviewReports,
    getInterviewReportById,
    generateInterviewReport
} from "../services/interview.api";

import { useContext } from "react";
import { interviewContext } from "../Interview.context";

export const useInterview = () => {
    const context = useContext(interviewContext);

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider");
    }

    const { loading, setLoading, report, setReport, reports, setReports } = context;

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true);
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile });
            if (response?.interviewReport) {
                setReport(response.interviewReport);
                setReports((prev) => [
                    response.interviewReport,
                    ...(Array.isArray(prev) ? prev.filter((item) => item._id !== response.interviewReport._id) : [])
                ]);
                return { success: true, interviewReport: response.interviewReport };
            }
            return { success: false, message: response?.message || "Failed to generate interview report." };
        } catch (error) {
            console.error("Report generation failed:", error);
            const message = error?.response?.data?.message || error.message || "Something went wrong while generating the report.";
            return { success: false, message };
        } finally {
            setLoading(false);
        }
    };

    const clearReport = () => {
        setReport(null);
    };

    const getReportById = async (interviewId) => {
        setLoading(true);
        try {
            const response = await getInterviewReportById(interviewId);
            if (response?.interviewReport) {
                setReport(response.interviewReport);
            }
            return response;
        } catch (error) {
            console.error("Failed to fetch report:", error);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const getReports = async () => {
        setLoading(true);
        try {
            const response = await getAllInterviewReports();
            if (response?.interviewReports) {
                setReports(response.interviewReports);
            }
            return response;
        } catch (error) {
            console.error("Failed to fetch reports:", error);
            return null;
        } finally {
            setLoading(false);
        }
    };

    return { loading, report, reports, setReport, clearReport, generateReport, getReportById, getReports };
};