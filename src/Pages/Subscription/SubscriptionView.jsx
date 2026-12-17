import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import toast from "react-hot-toast";
import { getSubscriptionById } from "../../Services/subscriptionService";
import { formatDate, formatDateTime } from "../../utils/dateFormatter";

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

const Detail = ({ label, children }) => (
  <div>
    <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">{label}</div>
    <div className="text-sm font-medium text-gray-800">{children || "N/A"}</div>
  </div>
);

export default function SubscriptionView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const listPath = location.state?.from || "/home/subscriptions";
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const result = await getSubscriptionById(id);
        setSubscription(result.data);
      } catch (error) {
        console.error("Failed to load subscription details:", error);
        toast.error(error.response?.data?.error?.message || error.message || "Failed to load subscription details");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-center text-gray-600">Loading subscription details...</div>;
  }

  if (!subscription) {
    return (
      <div className="p-8 text-center text-gray-600">
        Subscription not found.
        <button
          type="button"
          onClick={() => navigate(listPath)}
          className="mt-4 flex items-center gap-2 mx-auto text-[#0D877F] font-semibold"
        >
          <FiArrowLeft /> Back to subscriptions
        </button>
      </div>
    );
  }

  const user = subscription.userId || {};
  const address = subscription.addressId || {};

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 w-full">
      <div className="max-w-7xl mx-auto">
        <button
          type="button"
          onClick={() => navigate(listPath)}
          className="flex items-center gap-2 text-gray-600 hover:text-[#0D877F] font-semibold mb-6"
        >
          <FiArrowLeft /> Back to subscriptions
        </button>

        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-theme-gradient-horizontal px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Subscription Details</h1>
              <p className="text-sm text-white/80 mt-1">{user.name || "Unnamed user"}</p>
            </div>
            <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-white/20 text-sm font-semibold capitalize">
              {subscription.status || "unknown"}
            </span>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <Detail label="Subscription ID">{subscription.subscriptionId}</Detail>
            <Detail label="Customer">{user.name}</Detail>
            <Detail label="Phone number">{user.phoneNumber}</Detail>
            <Detail label="Email">{user.email}</Detail>
            <Detail label="Service">{subscription.variantId?.name}</Detail>
            <Detail label="Category">{subscription.categoryId?.name}</Detail>
            <Detail label="Subcategory">{subscription.subcategoryId?.name}</Detail>
            <Detail label="Frequency">{formatFrequency(subscription.frequency)}</Detail>
            <Detail label="Quantity">{subscription.quantity}</Detail>
            <Detail label="Booking type">{subscription.bookingType}</Detail>
            <Detail label="Start date">{formatDate(subscription.startDate)}</Detail>
            <Detail label="End date">{formatDate(subscription.endDate) || "No end date"}</Detail>
            <Detail label="Next service date">{formatDate(subscription.nextBookingDate)}</Detail>
            <Detail label="Preferred slot">
              {subscription.timeSlot ? `${subscription.timeSlot} (${subscription.slotType || "N/A"})` : null}
            </Detail>
            <Detail label="Timezone">{subscription.timezone}</Detail>
            <Detail label="Modification allowed">{subscription.allowModification ? "Yes" : "No"}</Detail>
            <Detail label="Created">{formatDateTime(subscription.createdAt)}</Detail>
            <Detail label="Modified">{formatDateTime(subscription.modifiedAt) || "Never"}</Detail>
            <div className="sm:col-span-2 lg:col-span-3">
              <Detail label="Address">
                {[address.address, address.locality, address.city, address.state, address.pin].filter(Boolean).join(", ")}
              </Detail>
            </div>
            {subscription.cancelReason && (
              <div className="sm:col-span-2 lg:col-span-3">
                <Detail label="Cancellation reason">{subscription.cancelReason}</Detail>
              </div>
            )}
            {subscription.pauseHistory?.length > 0 && (
              <div className="sm:col-span-2 lg:col-span-3">
                <Detail label="Pause history">
                  {subscription.pauseHistory.map((pause, index) => (
                    <span key={`${pause.pausedAt}-${index}`} className="block">
                      Pause: {formatDateTime(pause.pauseStartDate || pause.pausedAt)}
                      {" – "}
                      {pause.pauseEndDate
                        ? `Resume: ${formatDateTime(pause.pauseEndDate)}`
                        : pause.resumedAt
                          ? `resumed ${formatDateTime(pause.resumedAt)}`
                          : "resume date not scheduled"}
                      {pause.pauseEndDate && pause.resumedAt
                        ? ` (resumed ${formatDateTime(pause.resumedAt)})`
                        : ""}
                      {pause.reason ? ` (${pause.reason})` : ""}
                    </span>
                  ))}
                </Detail>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
