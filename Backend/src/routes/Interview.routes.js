const  express = require("express");
const authMiddleware = require("../middlewares/auth.middleware")
const interviewController = require("../Controllers/Interview.Controller")
const upload = require("../middlewares/file.middleware")
const interviewRouter = express.Router()





interviewRouter.post("/", authMiddleware.authUser, upload.single("resume"), interviewController.generateInterviewViewController);

interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportController);

interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController);

module.exports = interviewRouter;