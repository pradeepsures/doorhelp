import React, { useState, useEffect } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import { getUserById, getUserWalletHistory } from "../../Services/userService";
import { formatDate } from "../../utils/dateFormatter";
import { formatStatus } from "../../utils/stringFormatter";
import toast from "react-hot-toast";

const BASE_URL = import.meta.env.VITE_BASE_URL || "http://localhost:3000";

export default function UserView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const listPath = location.state?.from || "/home/user";
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [walletHistory, setWalletHistory] = useState([]);
  const [walletPagination, setWalletPagination] = useState({
    page: 1,
    totalPages: 1,
  });
  const [walletLoading, setWalletLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const res = await getUserById(id);
        setUser(res.data);
      } catch (error) {
        console.error("Error fetching user details:", error);
        toast.error("Failed to load user details");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [id]);

  useEffect(() => {
    const fetchWalletHistory = async () => {
      try {
        setWalletLoading(true);
        const res = await getUserWalletHistory(id, walletPagination.page);
        setWalletHistory(res.data.transactions || []);
        setWalletPagination(res.data.pagination || { page: 1, totalPages: 1 });
      } catch (error) {
        console.error("Error fetching user wallet history:", error);
        toast.error("Failed to load user wallet history");
      } finally {
        setWalletLoading(false);
      }
    };
    fetchWalletHistory();
  }, [id, walletPagination.page]);

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-50">
        <div className="text-gray-600">Loading user details...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-50">
        <div className="text-red-500">User not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 w-full">
      <div className="w-full">
        {/* Back Button */}
        <button
          onClick={() => navigate(listPath)}
          className="flex items-center gap-2 text-[#0D877F] hover:underline mb-6 font-semibold"
        >
          <FiArrowLeft size={18} /> Back to Users List
        </button>

        {/* Card */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          {/* Header Banner */}
          <div className="bg-theme-gradient-horizontal h-24 w-full"></div>

          {/* Profile Header */}
          <div className="px-6 pb-6 relative flex flex-col items-center sm:items-start sm:flex-row gap-6 -mt-10">
            <img
              src={
                user.profileImage
                  ? `${BASE_URL}${user.profileImage}`
                  : "https://via.placeholder.com/120x120?text=User"
              }
              alt={user.name || "User"}
              className="w-24 h-24 rounded-full border-4 border-white object-cover shadow-md bg-white"
              onError={(e) => {
                e.target.src = "https://via.placeholder.com/120x120?text=User";
              }}
            />
            <div className="text-center sm:text-left sm:mt-12 flex-1">
              <h2 className="text-2xl font-bold text-gray-900">
                {user.name || "N/A"}
              </h2>
              {user.role && (
                <p className="text-sm font-semibold text-[#0D877F] uppercase tracking-wider">
                  {formatStatus(user.role)}
                </p>
              )}
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* User Details */}
          {(user.phoneNumber ||
            user.email ||
            user.gender ||
            user.createdAt) && (
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {user.phoneNumber && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                    Phone Number
                  </label>
                  <div className="text-sm font-medium text-gray-800">
                    {user.phoneNumber}
                  </div>
                </div>
              )}

              {user.email && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="text-sm font-medium text-gray-800">
                    {user.email}
                  </div>
                </div>
              )}

              {user.gender && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                    Gender
                  </label>
                  <div className="text-sm font-medium text-gray-800">
                    {formatStatus(user.gender)}
                  </div>
                </div>
              )}

              {user.createdAt && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                    Joined Date
                  </label>
                  <div className="text-sm font-medium text-gray-800">
                    {formatDate(user.createdAt)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <section className="bg-white rounded-xl shadow-lg border border-gray-100 mt-6 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Wallet History
              </h3>
              <p className="text-sm text-gray-500">
                Current balance: ₹{Number(user.walletBalance || 0).toFixed(2)}
              </p>
            </div>
          </div>
          {walletLoading ? (
            <div className="p-6 text-sm text-gray-500">
              Loading wallet history...
            </div>
          ) : walletHistory.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">
              No wallet transactions found.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                {/* <table className="min-w-full text-sm"> */}
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="text-white text-sm uppercase">
                      <th className="px-6 py-4 text-center font-medium tracking-wider bg-theme-gradient-horizontal">
                        Sr No
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Date
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Type
                      </th>
                      <th className="px-6 py-4 text-right font-medium tracking-wider bg-theme-gradient-horizontal">
                        Amount
                      </th>
                      <th className="px-6 py-4 text-right font-medium tracking-wider bg-theme-gradient-horizontal">
                        Balance
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Description
                      </th>
                      <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">
                        Booking
                      </th>
                    </tr>
                  </thead>

                  {/* <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                    <tr>
                    <th className="px-6 py-3 text-center">S.No.</th>
                      <th className="px-6 py-3 text-left">Date</th>
                      <th className="px-6 py-3 text-left">Type</th>
                      <th className="px-6 py-3 text-right">Amount</th>
                      <th className="px-6 py-3 text-right">Balance</th>
                      <th className="px-6 py-3 text-left">Description</th>
                      <th className="px-6 py-3 text-left">Booking</th>
                    </tr>
                  </thead> */}
                  <tbody className="divide-y divide-gray-100">
                    {walletHistory.map((transaction, index) => (
                      <tr key={transaction._id}>
                        <td className="px-6 py-4 text-center text-gray-600">
                          {(walletPagination.page - 1) *
                            walletPagination.limit +
                            index +
                            1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                          {formatDate(
                            transaction.date || transaction.createdAt,
                          )}
                        </td>
                        <td
                          className={`px-6 py-4 capitalize font-semibold ${transaction.transactionType === "credit" ? "text-green-600" : "text-red-600"}`}
                        >
                          {transaction.transactionType}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          ₹{Number(transaction.amount || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap text-gray-700">
                          ₹{Number(transaction.currentBalance || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {transaction.description || "—"}
                        </td>
                        <td className="px-6 py-4 text-gray-600">
                          {transaction.bookingId?.bookingId ||
                            transaction.bookingId?._id ||
                            "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-4 flex justify-end items-center gap-3 text-sm">
                <button
                  type="button"
                  disabled={walletPagination.page <= 1}
                  onClick={() =>
                    setWalletPagination((current) => ({
                      ...current,
                      page: current.page - 1,
                    }))
                  }
                  className="px-3 py-1 rounded border disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-gray-500">
                  Page {walletPagination.page} of {walletPagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={
                    walletPagination.page >= walletPagination.totalPages
                  }
                  onClick={() =>
                    setWalletPagination((current) => ({
                      ...current,
                      page: current.page + 1,
                    }))
                  }
                  className="px-3 py-1 rounded border disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
