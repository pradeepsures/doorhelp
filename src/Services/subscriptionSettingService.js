
import axiosInstance from "../api/axios";

const endpoint = "/api/v1/admin/subscription-settings";

// Get subscription settings
export const getSubscriptionSettings = async () => {
  const response = await axiosInstance.get(endpoint);
  return response.data;
};

// Create or update subscription settings
export const updateSubscriptionSettings = async (data) => {
  const response = await axiosInstance.post(endpoint, data);
  return response.data;
};
