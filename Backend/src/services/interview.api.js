import axios  from 'axios';

const api = axios.create({
    baseURL : "http://localhost:3000",
    withCredentials : true,
})

export const  generateInterviewReport = async ({ jobdescription, selfdescription, resume}) => {
    const formData = new FormData() 
    formData.append("jobdescription", jobdescription)
    formData.append("selfdescription" , selfdescription)
    formData.append("resume", resumeFile)

    const  response = await api.post("/api/interview" , formData, {
        headers : {
            "Content-type" : "multipart/form-data"
        }
    })
    return response.data
}

export const getInterviewReportById =  async (interviewId) => {
            const response =  await api.get("/api/interview/report/${interviewId")

            return response.data
}

export const getAllInterviewReports = async () => {
  const response = await api.get("/api/interview/")
}