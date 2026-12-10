import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FiEye, FiSearch, FiRefreshCw, FiUserPlus } from "react-icons/fi";
import Pagination from "../../compoents/Pagination";
import useListPage from "../../hooks/useListPage";
import {
  getBookings,
  assignVendor,
  getAvailableVendors,
  updatePaymentStatusToPaid,
} from "../../Services/bookingService";
import { getVendors } from "../../Services/vendorService";
import { formatDate } from "../../utils/dateFormatter";
import toast from "react-hot-toast";

export default function BookingList() {
  const navigate = useNavigate();
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useListPage();
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assigningBooking, setAssigningBooking] = useState(null); // booking model
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [submittingAssign, setSubmittingAssign] = useState(false);

  const fetchBookings = async (currentPage, searchQuery, currentStatus) => {
    try {
      setLoading(true);
      const res = await getBookings(currentPage, searchQuery, currentStatus);
      setBookings(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      toast.error("Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchBookings(page, search, statusFilter);
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [page, search, statusFilter]);

  useEffect(() => {
    if (!assigningBooking) {
      setVendors([]);
      return;
    }
    const fetchAvailableVendors = async () => {
      try {
        const res = await getAvailableVendors(
          assigningBooking.bookingId || assigningBooking._id,
        );
        setVendors(res.data || []);
      } catch (error) {
        console.error("Error fetching available vendors:", error);
        toast.error("Failed to load available vendors");
      }
    };
    fetchAvailableVendors();
  }, [assigningBooking]);

  const handleReset = () => {
    setSearch("");
    setStatusFilter("");
    setPage(1);
    toast.success("Filters reset successfully");
  };

  const handleAssignVendor = async (e) => {
    e.preventDefault();
    if (!selectedVendorId) {
      toast.error("Please select a vendor");
      return;
    }

    if (assigningBooking && assigningBooking.paymentStatus !== "paid") {
      toast.error("Booking payment is not paid");
      return;
    }

    try {
      setSubmittingAssign(true);
      await assignVendor(assigningBooking.bookingId, selectedVendorId);
      toast.success("Vendor assigned successfully");
      setAssigningBooking(null);
      setSelectedVendorId("");
      fetchBookings(page, search, statusFilter);
    } catch (error) {
      console.error("Error assigning vendor:", error);
      toast.error(error.message || "Failed to assign vendor");
    } finally {
      setSubmittingAssign(false);
    }
  };

  const handleMarkAsPaid = async (bookingId) => {
    if (
      !window.confirm(
        `Are you sure you want to mark booking ${bookingId} as paid?`,
      )
    ) {
      return;
    }
    try {
      setLoading(true);
      await updatePaymentStatusToPaid(bookingId);
      toast.success("Payment status updated to paid");
      fetchBookings(page, search, statusFilter);
    } catch (error) {
      console.error("Error updating payment status:", error);
      toast.error(error.message || "Failed to update payment status");
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800",
      scheduled: "bg-blue-100 text-blue-800",
      assigned: "bg-purple-100 text-purple-800",
      accepted: "bg-green-100 text-green-800",
      declined: "bg-red-100 text-red-800",
      completed: "bg-gray-100 text-gray-800",
      cancelled: "bg-red-200 text-red-950",
    };
    return styles[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 w-full">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-center mb-6 gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Manage Bookings</h1>

          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-auto flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search ID, customer, vendor..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full sm:w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0D877F] focus:outline-none text-sm bg-white"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0D877F] focus:outline-none text-sm bg-white text-gray-700 font-medium"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending Payment/Assign</option>
              <option value="scheduled">Scheduled / Paid</option>
              <option value="assigned">Assigned</option>
              <option value="accepted">Accepted</option>
              <option value="declined">Declined</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            {/* Reset */}
            <button
              onClick={handleReset}
              className="px-4 py-2 flex items-center justify-center gap-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium text-sm"
            >
              <FiRefreshCw /> Reset
            </button>
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white shadow-lg rounded-xl border border-gray-200 overflow-visible">
          {loading ? (
            <div className="py-20 text-center text-gray-600 font-medium">
              Loading Bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-20 text-center text-gray-500 font-medium">
              No bookings found
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="text-white text-sm uppercase">
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Sr No
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Booking ID
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Customer
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Category
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Services
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Date & Time
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Grand Total
                      </th>
                      <th className="px-6 py-4 text-center font-medium tracking-wider bg-theme-gradient-horizontal">
                        Payment
                      </th>
                      <th className="px-6 py-4 text-center font-medium tracking-wider bg-theme-gradient-horizontal">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Assigned Partner
                      </th>
                      <th className="px-6 py-4 text-center font-medium tracking-wider bg-theme-gradient-horizontal">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {bookings.map((row, index) => (
                      <tr
                        key={row._id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-gray-700">
                          {(page - 1) * 10 + index + 1}
                        </td>

                        <td className="px-6 py-4 text-sm font-bold">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/home/booking/view/${row._id}`, {
                                state: {
                                  from: `${location.pathname}${location.search}`,
                                },
                              })
                            }
                            className="text-[#0D877F] hover:text-[#0a6660] hover:underline cursor-pointer transition-colors"
                            title="View Booking Details"
                          >
                            {row.bookingId}
                          </button>
                        </td>

                        {/* <td className="px-6 py-4 text-sm font-bold text-gray-900">
                          {row.bookingId}
                        </td> */}
                        <td className="px-6 py-4 text-sm">
                          <div className="flex flex-col">
                            <span className="font-semibold text-gray-800">
                              {row.userId?.name || "Guest"}
                            </span>
                            <span className="text-xs text-gray-500">
                              {row.userId?.phoneNumber || "N/A"}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 font-semibold">
                          {row.items && Array.isArray(row.items)
                            ? [
                                ...new Set(
                                  row.items
                                    .map((i) => i.categoryId?.name)
                                    .filter(Boolean),
                                ),
                              ].join(", ") || "N/A"
                            : "N/A"}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          <div
                            className="max-w-xs truncate"
                            title={
                              row.items && Array.isArray(row.items)
                                ? row.items
                                    .map(
                                      (i) =>
                                        `${i.name || "Service"} (x${i.quantity || 1})`,
                                    )
                                    .join(", ")
                                : ""
                            }
                          >
                            {row.items && Array.isArray(row.items)
                              ? row.items
                                  .map(
                                    (i) =>
                                      `${i.name || "Service"} (x${i.quantity || 1})`,
                                  )
                                  .join(", ")
                              : ""}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-800">
                              {formatDate(row.date)}
                            </span>
                            <span className="text-xs text-gray-500">
                              {row.timeSlot} ({row.slotType})
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-bold text-gray-800">
                          ₹{row.grandTotal}
                        </td>
                        <td className="px-6 py-4 text-sm text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-semibold ${row.paymentStatus === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}
                            >
                              {row.paymentStatus}
                            </span>
                            {row.paymentStatus !== "paid" && (
                              <button
                                onClick={() => handleMarkAsPaid(row.bookingId)}
                                className="px-2.5 py-0.5 bg-[#0D877F] hover:bg-[#0a6660] text-white rounded text-[10px] font-semibold transition-all shadow-sm"
                              >
                                Paid
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBadge(row.bookingStatus)}`}
                          >
                            {row.bookingStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          {row.vendorId ? (
                            <div className="flex flex-col">
                              <span className="font-semibold text-gray-800">
                                {row.vendorId.name}
                              </span>
                              <span className="text-xs text-gray-500">
                                {row.vendorId.phoneNumber}
                              </span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-sm italic text-gray-400">
                                Not Assigned
                              </span>
                              {row.bookingStatus === "scheduled" ||
                              row.bookingStatus === "pending" ||
                              row.bookingStatus === "declined" ? (
                                <button
                                  onClick={() => {
                                    if (row.paymentStatus !== "paid") {
                                      toast.error(
                                        "Booking payment is not paid",
                                      );
                                      return;
                                    }
                                    setAssigningBooking(row);
                                  }}
                                  className="flex items-center gap-1 text-xs text-[#0D877F] hover:text-[#0a6660] font-bold"
                                >
                                  <FiUserPlus /> Assign Partner
                                </button>
                              ) : null}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() =>
                              navigate(`/home/booking/view/${row._id}`, {
                                state: {
                                  from: `${location.pathname}${location.search}`,
                                },
                              })
                            }
                            className="p-2 bg-gray-100 hover:bg-[#0D877F] hover:text-white rounded-full text-gray-600 transition-colors"
                            title="View Details"
                          >
                            <FiEye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile/Tablet Card Grid View */}
              <div className="grid md:hidden grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {bookings.map((row, index) => (
                  <div
                    key={row._id}
                    className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3 relative hover:border-[#0D877F] transition-all"
                  >
                    <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                      <span className="text-sm font-bold text-gray-900">
                        {row.bookingId}
                      </span>
                      <span className="text-xs font-semibold text-gray-500">
                        #{(page - 1) * 10 + index + 1}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs text-gray-600">
                      <div>
                        <strong className="text-gray-500 uppercase text-[9px] block">
                          Customer
                        </strong>
                        <span className="font-semibold text-gray-850 text-sm">
                          {row.userId?.name || "Guest"}
                        </span>
                        <span className="text-gray-500 block">
                          {row.userId?.phoneNumber || "N/A"}
                        </span>
                      </div>

                      <div>
                        <strong className="text-gray-500 uppercase text-[9px] block">
                          Services
                        </strong>
                        <span
                          className="font-medium text-gray-700 block truncate"
                          title={
                            row.items && Array.isArray(row.items)
                              ? row.items
                                  .map((i) => `${i.name} (x${i.quantity})`)
                                  .join(", ")
                              : ""
                          }
                        >
                          {row.items && Array.isArray(row.items)
                            ? row.items
                                .map((i) => `${i.name} (x${i.quantity})`)
                                .join(", ")
                            : "N/A"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <strong className="text-gray-500 uppercase text-[9px] block">
                            Date & Time
                          </strong>
                          <span className="font-medium text-gray-800">
                            {formatDate(row.date)}
                          </span>
                          <span className="text-gray-500 block">
                            {row.timeSlot}
                          </span>
                        </div>
                        <div>
                          <strong className="text-gray-500 uppercase text-[9px] block">
                            Grand Total
                          </strong>
                          <span className="text-sm font-bold text-[#0D877F]">
                            ₹{row.grandTotal}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1 pb-1 border-b border-gray-100">
                        <div>
                          <strong className="text-gray-500 uppercase text-[9px] block">
                            Payment
                          </strong>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${row.paymentStatus === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}
                            >
                              {row.paymentStatus}
                            </span>
                            {row.paymentStatus !== "paid" && (
                              <button
                                onClick={() => handleMarkAsPaid(row.bookingId)}
                                className="px-2 py-0.5 bg-[#0D877F] hover:bg-[#0a6660] text-white rounded text-[9px] font-semibold transition-all shadow-sm"
                              >
                                Paid
                              </button>
                            )}
                          </div>
                        </div>
                        <div>
                          <strong className="text-gray-500 uppercase text-[9px] block">
                            Status
                          </strong>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mt-0.5 ${getStatusBadge(row.bookingStatus)}`}
                          >
                            {row.bookingStatus}
                          </span>
                        </div>
                      </div>

                      <div className="pt-1 flex items-center justify-between">
                        <div>
                          <strong className="text-gray-500 uppercase text-[9px] block">
                            Assigned Partner
                          </strong>
                          {row.vendorId ? (
                            <span className="font-semibold text-gray-800 text-xs">
                              {row.vendorId.name}
                            </span>
                          ) : (
                            <div className="flex flex-col items-start gap-1 mt-0.5">
                              <span className="text-xs italic text-gray-400">
                                Not Assigned
                              </span>
                              {(row.bookingStatus === "scheduled" ||
                                row.bookingStatus === "pending" ||
                                row.bookingStatus === "declined") && (
                                <button
                                  onClick={() => {
                                    if (row.paymentStatus !== "paid") {
                                      toast.error(
                                        "Booking payment is not paid",
                                      );
                                      return;
                                    }
                                    setAssigningBooking(row);
                                  }}
                                  className="flex items-center gap-1 text-[10px] text-[#0D877F] hover:text-[#0a6660] font-bold"
                                >
                                  <FiUserPlus /> Assign Partner
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <button
                          onClick={() =>
                            navigate(`/home/booking/view/${row._id}`, {
                              state: {
                                from: `${location.pathname}${location.search}`,
                              },
                            })
                          }
                          className="p-2.5 bg-gray-100 hover:bg-[#0D877F] hover:text-white rounded-full text-gray-600 transition-colors shadow-sm"
                          title="View Details"
                        >
                          <FiEye size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Pagination */}
          {!loading && (
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>

      {/* Assign Vendor Modal */}
      {assigningBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              Assign Partner
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Choose an active professional for booking{" "}
              <strong>{assigningBooking.bookingId}</strong>.
            </p>

            <form onSubmit={handleAssignVendor}>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Partner
                </label>
                <select
                  value={selectedVendorId}
                  onChange={(e) => setSelectedVendorId(e.target.value)}
                  className="w-full py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0D877F] focus:outline-none text-sm bg-white"
                  required
                >
                  <option value="">-- Select Active Vendor --</option>
                  {(() => {
                    const bookingCategoryIds = assigningBooking
                      ? assigningBooking.items
                          .map((item) =>
                            (
                              item.categoryId?._id ||
                              item.categoryId ||
                              ""
                            ).toString(),
                          )
                          .filter(Boolean)
                      : [];

                    const filteredVendors = vendors.filter((v) => {
                      // 1. Must be active and online
                      const isOnline = v.onlineStatus === "online";
                      const isActive = v.status === "active";
                      if (!isActive || !isOnline) return false;

                      // 2. Must belong to the booking category
                      const vendorCategoryIds = v.categories
                        ? v.categories.map((cat) => (cat._id || cat).toString())
                        : [];
                      return vendorCategoryIds.some((catId) =>
                        bookingCategoryIds.includes(catId),
                      );
                    });

                    if (filteredVendors.length === 0) {
                      return (
                        <option disabled value="">
                          No partner found
                        </option>
                      );
                    }

                    return filteredVendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name} ({v.phoneNumber}) -{" "}
                        {v.skills?.join(", ") || "No specific skill"}
                      </option>
                    ));
                  })()}
                </select>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setAssigningBooking(null);
                    setSelectedVendorId("");
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAssign}
                  className="px-5 py-2 bg-[#0D877F] hover:bg-[#0a6660] text-white rounded-lg transition text-sm font-bold shadow-md disabled:opacity-50"
                >
                  {submittingAssign ? "Assigning..." : "Assign Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
