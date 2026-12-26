import axios from "axios";

export const apiClient = axios.create({
    baseURL: "/api",
    withCredentials:true,
    headers: { "Content-Type": "application/json "},
});

apiClient.interceptors.response.use(
    (res) => res,
    (res) => {
        const message = 
            err.response?.data?.error?.message || 
            err.message ||
            "request failed";
            return Promise.reject ({
                status: err.response?.status,
                message,
                details: err.response?.data?.erroe?.details,
                original:err,
            });
    },
);
