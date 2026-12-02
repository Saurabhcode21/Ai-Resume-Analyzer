import { createContext, useState } from "react";

// eslint-disable-next-line react-refresh/only-export-components
export const interviewContext = createContext(null);

export const InterviewProvider = ({ children }) => {
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState(null);
    const [reports, setReports] = useState([]);

    return (
        <interviewContext.Provider value={{ loading, setLoading, report, setReport, reports, setReports }}>
            {children}
        </interviewContext.Provider>
    );
};