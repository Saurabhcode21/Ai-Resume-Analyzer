const pdfParse = require("pdf-parse");
const generateInterviewReport = require("../services/ai.service");
const interviewReportModel = require("../models/interviewreport.model");

async function generateInterviewViewController(req, res) {
    try {
        const { selfDescription, jobDescription } = req.body;

        if (!jobDescription) {
            return res.status(400).json({
                message: "jobDescription is required"
            });
        }

        let resumeContent = "";
        if (req.file && req.file.buffer) {
            try {
                const parser = new pdfParse.PDFParse({ data: Uint8Array.from(req.file.buffer) });
                const parsed = await parser.getText();
                resumeContent = parsed.text || "";
            } catch (pdfErr) {
                console.error("PDF Parsing error:", pdfErr);
                return res.status(400).json({
                    message: "Failed to parse uploaded PDF file. Please ensure it is a valid PDF."
                });
            }
        }

        const interViewReportByAi = await generateInterviewReport({
            resume: resumeContent,
            selfDescription: selfDescription || "",
            jobDescription
        });

        const interviewReport = await interviewReportModel.create({
            user: req.user?.id,
            resume: resumeContent,
            selfDescription: selfDescription || "",
            jobDescription,
            matchScore: interViewReportByAi.matchScore,
            technicalQuestions: interViewReportByAi.technicalQuestions || interViewReportByAi.technicalQuestion,
            behavioralQuestions: interViewReportByAi.behavioralQuestions || interViewReportByAi.behavioralQuestion,
            skillGaps: interViewReportByAi.skillGaps,
            preparationPlan: interViewReportByAi.preparationPlan || interViewReportByAi.preparationplan
        });

        return res.status(201).json({
            message: "Interview report generated successfully",
            interviewReport
        });
    } catch (error) {
        console.error("Interview report generation error:", error);
        return res.status(error.statusCode || 500).json({
            message: error.message || "Internal server error"
        });
    }
}


async function getInterviewReportByIdController(req, res) {
    try {
        const { interviewId } = req.params;

        const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id });

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            });
        }

        return res.status(200).json({
            message: "Interview report fetched successfully.",
            interviewReport
        });
    } catch (error) {
        console.error("Fetch interview report error:", error);
        return res.status(500).json({
            message: error.message || "Internal server error"
        });
    }
}

async function getAllInterviewReportController(req, res) {
    try {
        const interviewReports = await interviewReportModel
            .find({ user: req.user.id })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Interview reports fetched successfully.",
            interviewReports
        });
    } catch (error) {
        console.error("Fetch all interview reports error:", error);
        return res.status(500).json({
            message: error.message || "Internal server error"
        });
    }
}

module.exports = {
    generateInterviewViewController,
    getInterviewReportByIdController,
    getAllInterviewReportController
};