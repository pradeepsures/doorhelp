import axiosInstance from "../api/axios";

const endpoint = "/api/v1/admin/shift-time";

export const getShiftTime = async () => {
  const response = await axiosInstance.get(endpoint);
  return response.data;
};

export const updateShiftTime = async (data) => {
  const response = await axiosInstance.put(endpoint, data);
  return response.data;
};
