import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { FiEye, FiMoreVertical, FiRefreshCw, FiSearch, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";
import Pagination from "../../compoents/Pagination";
import useListPage from "../../hooks/useListPage";
import { deleteSubscription, getSubscriptions } from "../../Services/subscriptionService";
import { formatDate } from "../../utils/dateFormatter";

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const deletableStatuses = ["completed", "cancelled"];

const formatFrequency = (frequency) => {
  if (!frequency?.type) return "N/A";
  if (frequency.type === "weekly") {
    return `Weekly (${(frequency.daysOfWeek || []).map((day) => dayNames[day]).join(", ")})`;
  }
  if (frequency.type === "monthly") {
    return `Monthly (${(frequency.daysOfMonth || []).join(", ")})`;
  }
  return frequency.type === "alternateDay"
    ? "Every other day"
    : frequency.type === "every3Day"
      ? "Every 3 days"
      : "Daily";
};

const statusClass = {
  active: "bg-green-100 text-green-800",
  pause: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-800",
  inactive: "bg-gray-100 text-gray-700",
  completed: "bg-blue-100 text-blue-800",
};

export default function SubscriptionList() {
  const navigate = useNavigate();
  const location = useLocation();
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useListPage();
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const buttonRefs = useRef({});
  const menuRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const params = { page, limit: 10 };
        if (search.trim()) params.search = search.trim();
        if (status) params.status = status;
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
        const result = await getSubscriptions(params);
        setSubscriptions(result.data || []);
        setTotalPages(result.pagination?.totalPages || 1);
      } catch (error) {
        console.error("Failed to load subscriptions:", error);
        toast.error(error.response?.data?.error?.message || error.message || "Failed to load subscriptions");
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [page, search, status, fromDate, toDate, reloadKey]);

  useEffect(() => {
    if (!openMenuId) return undefined;

    const handleClickOutside = (event) => {
      const button = buttonRefs.current[openMenuId];
      if (!button?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenuId]);

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setFromDate("");
    setToDate("");
    setPage(1);
    setOpenMenuId(null);
  };

  const toggleMenu = (event, id) => {
    if (openMenuId === id) {
      setOpenMenuId(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 144;
    setMenuPosition({
      top: rect.bottom + 8,
      left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
    });
    setOpenMenuId(id);
  };

  const handleDelete = async (subscription) => {
    if (!window.confirm("Are you sure you want to delete this subscription?")) return;

    try {
      await deleteSubscription(subscription._id);
      setOpenMenuId(null);
      setReloadKey((key) => key + 1);
      toast.success("Subscription deleted successfully");
    } catch (error) {
      console.error("Failed to delete subscription:", error);
      toast.error(error.response?.data?.error?.message || error.message || "Failed to delete subscription");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 w-full">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Subscription Users</h1>
            <p className="text-sm text-gray-500 mt-1">Review customer subscription plans and schedules.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-56">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search subscription ID, user, or service..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0D877F] focus:outline-none text-sm bg-white"
              />
            </div>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="py-2 px-3 border border-gray-300 rounded-lg text-sm bg-white"
              aria-label="Filter by subscription status"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="pause">Paused</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
              <option value="inactive">Inactive</option>
            </select>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => {
                setFromDate(event.target.value);
                setPage(1);
              }}
              aria-label="Subscriptions starting from"
              className="py-2 px-3 border border-gray-300 rounded-lg text-sm bg-white"
            />
            <input
              type="date"
              value={toDate}
              onChange={(event) => {
                setToDate(event.target.value);
                setPage(1);
              }}
              aria-label="Subscriptions starting until"
              className="py-2 px-3 border border-gray-300 rounded-lg text-sm bg-white"
            />
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 flex items-center gap-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm font-medium"
            >
              <FiRefreshCw /> Reset
            </button>
          </div>
        </div>

        <div className="bg-white shadow-lg rounded-xl border border-gray-200 overflow-visible">
          {loading ? (
            <div className="py-20 text-center text-gray-600">Loading subscriptions...</div>
          ) : subscriptions.length === 0 ? (
            <div className="py-20 text-center text-gray-500">No subscriptions found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead className="text-white text-sm uppercase">
                  <tr>
                    {["Sr No", "Subscription ID", "User", "Service", "Frequency", "Start date", "Status", "Actions"].map((heading) => (
                      <th key={heading} className="px-5 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((subscription, index) => {
                    const user = subscription.userId || {};

                    return (
                      <tr key={subscription._id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-5 py-4 text-sm font-medium text-gray-700">
                          {(page - 1) * 10 + index + 1}
                        </td>
                        <td className="px-5 py-4 text-sm font-mono text-gray-700 whitespace-nowrap">
                          {subscription.subscriptionId || "N/A"}
                        </td>
                        <td className="px-5 py-4 text-sm">
                          <div className="font-semibold text-gray-800">{user.name || "Unnamed user"}</div>
                          <div className="text-gray-500">{user.phoneNumber || "No phone number"}</div>
                          {user.email && <div className="text-gray-500">{user.email}</div>}
                        </td>
                        <td className="px-5 py-4 text-sm">
                          <div className="font-semibold text-gray-800">{subscription.variantId?.name || "Service unavailable"}</div>
                          <div className="text-gray-500">
                            {[subscription.categoryId?.name, subscription.subcategoryId?.name].filter(Boolean).join(" / ") || "N/A"}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-700">{formatFrequency(subscription.frequency || {})}</td>
                        <td className="px-5 py-4 text-sm text-gray-700">{formatDate(subscription.startDate) || "N/A"}</td>
                        <td className="px-5 py-4 text-sm">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusClass[subscription.status] || statusClass.inactive}`}>
                            {subscription.status || "unknown"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm">
                          <button
                            ref={(element) => { buttonRefs.current[subscription._id] = element; }}
                            type="button"
                            onClick={(event) => toggleMenu(event, subscription._id)}
                            className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
                            aria-label={`Actions for ${user.name || "subscription"}`}
                            aria-expanded={openMenuId === subscription._id}
                          >
                            <FiMoreVertical size={18} />
                          </button>
                          {openMenuId === subscription._id && menuPosition && createPortal(
                            <ul
                              ref={menuRef}
                              className="fixed w-36 bg-white border border-gray-100 rounded-lg shadow-xl text-sm z-[100] overflow-hidden"
                              style={menuPosition}
                            >
                              <li>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    navigate(`/home/subscriptions/view/${subscription._id}`, {
                                      state: { from: `${location.pathname}${location.search}` },
                                    });
                                  }}
                                  className="w-full px-4 py-2.5 hover:bg-[#0D877F]/10 flex items-center gap-3 text-[#0D877F] transition-colors font-medium"
                                >
                                  <FiEye size={15} /> View
                                </button>
                              </li>
                              {deletableStatuses.includes(subscription.status) && (
                                <li>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(subscription)}
                                    className="w-full px-4 py-2.5 hover:bg-red-50 flex items-center gap-3 text-red-600 transition-colors font-medium"
                                  >
                                    <FiTrash2 size={15} /> Delete
                                  </button>
                                </li>
                              )}
                            </ul>,
                            document.body
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!loading && subscriptions.length > 0 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      </div>
    </div>
  );
}
