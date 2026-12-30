import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getShiftTime, updateShiftTime } from "../../Services/shiftTimeService";

const defaultShift = { startTime: "08:00", endTime: "20:00" };

const getErrorMessage = (error) =>
  error.response?.data?.error?.message ||
  error.response?.data?.message ||
  error.message ||
  "Unable to save shift times.";

export default function ShiftTimeSettings() {
  const [shiftTime, setShiftTime] = useState(defaultShift);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getShiftTime()
      .then((response) => {
        if (active && response.data) {
          setShiftTime({
            startTime: response.data.startTime,
            endTime: response.data.endTime,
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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setShiftTime((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!shiftTime.startTime || !shiftTime.endTime) {
      toast.error("Choose both a start time and an end time.");
      return;
    }
    if (shiftTime.endTime <= shiftTime.startTime) {
      toast.error("End time must be later than start time.");
      return;
    }

    setSaving(true);
    try {
      const response = await updateShiftTime(shiftTime);
      if (response.success) {
        setShiftTime({
          startTime: response.data.startTime,
          endTime: response.data.endTime,
        });
        toast.success("Booking shift time saved.");
      } else {
        toast.error(response.message || "Unable to save shift times.");
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading shift time settings...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-gray-900">Shift Time</h1>
        <p className="mt-1 text-sm text-gray-600">
          Choose the daily time range in which customers can book services.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-gray-700">
              Start time
              <input
                type="time"
                name="startTime"
                value={shiftTime.startTime}
                onChange={handleChange}
                required
                className="mt-2 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base font-normal"
              />
            </label>
            <label className="text-sm font-semibold text-gray-700">
              End time
              <input
                type="time"
                name="endTime"
                value={shiftTime.endTime}
                onChange={handleChange}
                required
                className="mt-2 block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base font-normal"
              />
            </label>
          </div>

          <p className="rounded-lg bg-teal-50 p-4 text-sm leading-6 text-teal-900">
            Booking slots will be generated between {shiftTime.startTime} and{" "}
            {shiftTime.endTime}, using each service&apos;s duration. The final
            slot is shown only when the full service duration fits before the
            end time.
          </p>

          <div className="flex justify-end border-t border-gray-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0D877F] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save shift time"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
