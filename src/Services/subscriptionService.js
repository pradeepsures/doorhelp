const BASE_URL = import.meta.env.VITE_BASE_URL;

const getToken = () => localStorage.getItem("token");

export const getSubscriptions = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `${BASE_URL}/api/v1/admin/subscriptions${queryString ? `?${queryString}` : ""}`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result?.error?.message || result?.message || "Failed to fetch subscriptions");
  }
  return result;
};

export const getSubscriptionById = async (id) => {
  const res = await fetch(`${BASE_URL}/api/v1/admin/subscriptions/${encodeURIComponent(id)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result?.error?.message || result?.message || "Failed to fetch subscription details");
  }
  return result;
};

export const deleteSubscription = async (id) => {
  const res = await fetch(`${BASE_URL}/api/v1/admin/subscriptions/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result?.error?.message || result?.message || "Failed to delete subscription");
  }
  return result;
};

// Get all subscriptions with filters and pagination
export const getSubscriptionsNew = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();

  const url = `${BASE_URL}/api/v1/admin/subscriptions-new${
    queryString ? `?${queryString}` : ""
  }`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(
      result?.error?.message ||
      result?.message ||
      "Failed to fetch new subscriptions"
    );
  }

  return result;
};
