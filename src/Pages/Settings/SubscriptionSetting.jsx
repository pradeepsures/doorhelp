
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  getSubscriptionSettings,
  updateSubscriptionSettings,
} from "../../Services/subscriptionSettingService";

const defaultSettings = {
  oneVisitFee: 10,
  twoVisitFee: 18,
};

const getErrorMessage = (error) =>
  error.response?.data?.error?.message ||
  error.response?.data?.message ||
  error.message ||
  "Unable to save subscription settings.";

export default function SubscriptionSetting() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Get existing settings
  useEffect(() => {
    let active = true;

    getSubscriptionSettings()
      .then((response) => {
        if (active && response.data?.frequencyPricing) {
          const pricing = response.data.frequencyPricing;

          setSettings({
            oneVisitFee:
              pricing.find((item) => item.visitsPerDay === 1)
                ?.platformFeePerDay ?? defaultSettings.oneVisitFee,

            twoVisitFee:
              pricing.find((item) => item.visitsPerDay === 2)
                ?.platformFeePerDay ?? defaultSettings.twoVisitFee,
          });
        }
      })
      .catch((error) => {
        toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setSettings((current) => ({
      ...current,
      [name]: value,
    }));
  };

  // Update settings
  const handleSubmit = async (event) => {
    event.preventDefault();

    const oneVisitFee = Number(settings.oneVisitFee);
    const twoVisitFee = Number(settings.twoVisitFee);

    if (
      settings.oneVisitFee === "" ||
      settings.twoVisitFee === "" ||
      !Number.isFinite(oneVisitFee) ||
      !Number.isFinite(twoVisitFee) ||
      oneVisitFee < 0 ||
      twoVisitFee < 0
    ) {
      toast.error("Please enter valid platform fees.");
      return;
    }

    const payload = {
      frequencyPricing: [
        {
          visitsPerDay: 1,
          platformFeePerDay: oneVisitFee,
        },
        {
          visitsPerDay: 2,
          platformFeePerDay: twoVisitFee,
        },
      ],
    };

    setSaving(true);

    try {
      const response = await updateSubscriptionSettings(payload);

      if (response.success) {
        const pricing = response.data.frequencyPricing;

        setSettings({
          oneVisitFee:
            pricing.find((item) => item.visitsPerDay === 1)
              ?.platformFeePerDay ?? oneVisitFee,

          twoVisitFee:
            pricing.find((item) => item.visitsPerDay === 2)
              ?.platformFeePerDay ?? twoVisitFee,
        });

        toast.success("Subscription settings updated successfully.");
      } else {
        toast.error(response.message || "Unable to save settings.");
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading subscription settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-gray-900">
          Subscription Settings
        </h1>

        <p className="mt-1 text-sm text-gray-600">
          Configure the daily platform fee based on the number of service
          visits selected by the customer.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          {/* One visit per day */}
          <div>
            <label className="text-sm font-semibold text-gray-700">
              Platform Fee - 1 Visit Per Day
            </label>

            <div className="relative mt-2">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                %
              </span>

              <input
                type="number"
                name="oneVisitFee"
                min="0"
                step="0.01"
                value={settings.oneVisitFee}
                onChange={handleChange}
                required
                className="block w-full rounded-lg border border-gray-300 py-2.5 pl-8 pr-3 text-base"
                placeholder="Enter platform fee"
              />
            </div>

            <p className="mt-1 text-xs text-gray-500">
              Platform fee charged per subscription day for one daily visit.
            </p>
          </div>

          {/* Two visits per day */}
          <div>
            <label className="text-sm font-semibold text-gray-700">
              Platform Fee - 2 Visits Per Day
            </label>

            <div className="relative mt-2">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                %
              </span>

              <input
                type="number"
                name="twoVisitFee"
                min="0"
                step="0.01"
                value={settings.twoVisitFee}
                onChange={handleChange}
                required
                className="block w-full rounded-lg border border-gray-300 py-2.5 pl-8 pr-3 text-base"
                placeholder="Enter platform fee"
              />
            </div>

            <p className="mt-1 text-xs text-gray-500">
              Platform fee charged per subscription day for two daily visits.
            </p>
          </div>

          {/* Save button */}
          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0D877F] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Update Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
