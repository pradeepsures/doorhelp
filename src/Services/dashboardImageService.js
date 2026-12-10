import axiosInstance from "../api/axios";

const endpoint = "/api/v1/admin/login-images";

export const getDashboardImages = async () => {
  const response = await axiosInstance.get(endpoint);
  return response.data;
};

export const createDashboardImage = async (data) => {
  const response = await axiosInstance.post(endpoint, data);
  return response.data;
};

export const updateDashboardImage = async (id, data) => {
  const response = await axiosInstance.put(`${endpoint}/${id}`, data);
  return response.data;
};

export const deleteDashboardImage = async (id) => {
  const response = await axiosInstance.delete(`${endpoint}/${id}`);
  return response.data;
};
