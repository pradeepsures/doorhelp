import axiosInstance from "../api/axios";

const endpoint = "/api/v1/admin/attendance-addresses";

export const getAttendanceAddresses = async () => {
  const response = await axiosInstance.get(endpoint);
  return response.data;
};

export const createAttendanceAddress = async (data) => {
  const response = await axiosInstance.post(endpoint, data);
  return response.data;
};

export const updateAttendanceAddress = async (id, data) => {
  const response = await axiosInstance.put(`${endpoint}/${id}`, data);
  return response.data;
};

export const deleteAttendanceAddress = async (id) => {
  const response = await axiosInstance.delete(`${endpoint}/${id}`);
  return response.data;
};
