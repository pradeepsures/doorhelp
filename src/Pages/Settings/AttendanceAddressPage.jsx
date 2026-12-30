import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  ZoomControl,
  useMapEvents,
} from "react-leaflet";
import { FiEdit2, FiMapPin, FiPlus, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";
import {
  createAttendanceAddress,
  deleteAttendanceAddress,
  getAttendanceAddresses,
  updateAttendanceAddress,
} from "../../Services/attendanceAddressService";
import { searchLocalPlaces } from "../../Services/reverseGeocodeService";
import "leaflet/dist/leaflet.css";

const initialForm = {
  name: "",
  address: "",
  latitude: "",
  longitude: "",
  radiusMeters: 100,
  status: "active",
};

const defaultMapCenter = [28.6139, 77.209];

const attendanceMarkerIcon = L.divIcon({
  className: "",
  html: '<div style="width:24px;height:24px;background:#0D877F;border:3px solid #fff;border-radius:50%;box-shadow:0 2px 8px #0f172a66"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function MapSelection({ coordinates, radiusMeters, onSelect, tileError }) {
  const map = useMapEvents({
    click(event) {
      const nextCoordinates = {
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      };
      onSelect(nextCoordinates);
      map.flyTo([nextCoordinates.latitude, nextCoordinates.longitude], 15);
    },
  });

  useEffect(() => {
    if (coordinates) {
      map.setView([coordinates.latitude, coordinates.longitude], 15);
    }
  }, [coordinates, map]);

  if (!coordinates) return null;

  const position = [coordinates.latitude, coordinates.longitude];
  return (
    <>
      <Marker position={position} icon={attendanceMarkerIcon} />
      <Circle
        center={position}
        radius={Number(radiusMeters) || 1}
        pathOptions={{ color: "#0D877F", fillColor: "#0D877F", fillOpacity: 0.15 }}
      />
      {tileError && (
        <div className="pointer-events-none absolute left-3 top-3 z-[1000] rounded bg-white px-3 py-2 text-xs text-rose-700 shadow">
          Map tiles could not load. Check your internet connection; map selection is still enabled.
        </div>
      )}
    </>
  );
}

const getErrorMessage = (error, fallback) =>
  error.response?.data?.error?.message ||
  error.response?.data?.message ||
  error.message ||
  fallback;

export default function AttendanceAddressPage() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [addressSearchError, setAddressSearchError] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const selectedAddressRef = useRef("");

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getAttendanceAddresses();
      setAddresses(response.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load attendance addresses"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  useEffect(() => {
    const query = form.address.trim();
    if (query.length < 3 || query === selectedAddressRef.current) {
      setAddressSuggestions([]);
      setSearchingAddress(false);
      setAddressSearchError("");
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearchingAddress(true);
      setAddressSearchError("");
      searchLocalPlaces(query, { signal: controller.signal })
        .then((results) => {
          if (controller.signal.aborted) return;
          setAddressSuggestions(results);
        })
        .catch((error) => {
          if (controller.signal.aborted || error.name === "AbortError") return;
          setAddressSuggestions([]);
          setAddressSearchError(error.message || "Unable to search for this place.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchingAddress(false);
        });
    }, 650);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [form.address]);

  const coordinates =
    form.latitude !== "" && form.longitude !== ""
      ? { latitude: Number(form.latitude), longitude: Number(form.longitude) }
      : null;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleAddressChange = (event) => {
    const address = event.target.value;
    selectedAddressRef.current = "";
    setSuggestionsOpen(true);
    setForm((current) => ({
      ...current,
      address,
      latitude: "",
      longitude: "",
    }));
  };

  const handleSelectAddress = (place) => {
    const address = place.displayName;
    selectedAddressRef.current = address;
    setForm((current) => ({
      ...current,
      address,
      latitude: place.latitude.toFixed(7),
      longitude: place.longitude.toFixed(7),
    }));
    setAddressSuggestions([]);
    setAddressSearchError("");
    setSuggestionsOpen(false);
  };

  const selectCoordinates = ({ latitude, longitude }) => {
    setForm((current) => ({
      ...current,
      latitude: latitude.toFixed(7),
      longitude: longitude.toFixed(7),
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    selectedAddressRef.current = "";
    setAddressSuggestions([]);
    setSuggestionsOpen(false);
  };

  const handleEdit = (address) => {
    setEditingId(address._id);
    selectedAddressRef.current = address.address;
    setForm({
      name: address.name,
      address: address.address,
      latitude: String(address.latitude),
      longitude: String(address.longitude),
      radiusMeters: address.radiusMeters,
      status: address.status,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.address.trim()) {
      toast.error("Enter a location name and address.");
      return;
    }
    if (form.latitude === "" || form.longitude === "") {
      toast.error("Click the map to choose the attendance location.");
      return;
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      address: form.address.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      radiusMeters: Number(form.radiusMeters),
    };
    if (!Number.isFinite(payload.radiusMeters) || payload.radiusMeters < 1) {
      toast.error("Radius must be at least 1 metre.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateAttendanceAddress(editingId, payload);
      } else {
        await createAttendanceAddress(payload);
      }
      toast.success(`Attendance address ${editingId ? "updated" : "created"}.`);
      resetForm();
      await loadAddresses();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save attendance address"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (address) => {
    try {
      await updateAttendanceAddress(address._id, {
        status: address.status === "active" ? "inactive" : "active",
      });
      await loadAddresses();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update attendance address"));
    }
  };

  const handleDelete = async (address) => {
    if (!window.confirm(`Delete attendance address "${address.name}"?`)) return;
    try {
      await deleteAttendanceAddress(address._id);
      toast.success("Attendance address deleted.");
      if (editingId === address._id) resetForm();
      await loadAddresses();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete attendance address"));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-gray-900">Attendance Addresses</h1>
          <p className="mt-1 text-sm text-gray-600">
            Vendors can punch in and out only when they are inside an active location radius.
          </p>
        </header>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">
            {editingId ? "Edit attendance address" : "Add attendance address"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Location name
                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  maxLength={120}
                  required
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                  placeholder="For example, Main Office"
                />
              </label>
              <div className="relative">
                <label htmlFor="attendance-address" className="block text-sm font-medium text-gray-700">
                  Address, locality, or landmark
                  <input
                    id="attendance-address"
                    name="address"
                    value={form.address}
                    onChange={handleAddressChange}
                    onFocus={() => setSuggestionsOpen(true)}
                    onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 150)}
                    maxLength={500}
                    autoComplete="off"
                    required
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                    placeholder="Sector 63, Noida / near metro station / Electronic City"
                  />
                </label>
                {suggestionsOpen && addressSuggestions.length > 0 && (
                  <div
                    role="listbox"
                    className="absolute left-0 right-0 top-full z-[1200] mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl"
                  >
                    {addressSuggestions.map((place, index) => (
                      <button
                        key={`${place.latitude}-${place.longitude}-${index}`}
                        type="button"
                        role="option"
                        aria-selected="false"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => handleSelectAddress(place)}
                        className="block w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-teal-50"
                      >
                        {place.displayName}
                      </button>
                    ))}
                  </div>
                )}
                {searchingAddress && (
                  <p className="mt-1 text-xs text-gray-500">Searching Delhi NCR places...</p>
                )}
                {!searchingAddress &&
                  !addressSearchError &&
                  form.address.trim().length >= 3 &&
                  form.address !== selectedAddressRef.current &&
                  addressSuggestions.length === 0 && (
                    <p className="mt-1 text-xs text-gray-500">
                      No matching place found. You can still choose the point directly on the map.
                    </p>
                  )}
                {addressSearchError && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {addressSearchError} You can still choose the point directly on the map.
                  </p>
                )}
              </div>
              <label className="text-sm font-medium text-gray-700">
                Punch radius (metres)
                <input
                  type="number"
                  name="radiusMeters"
                  value={form.radiusMeters}
                  onChange={updateField}
                  min="1"
                  max="100000"
                  required
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Status
                <select
                  name="status"
                  value={form.status}
                  onChange={updateField}
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200">
              <div className="flex items-center gap-2 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                <FiMapPin className="text-[#0D877F]" />
                Click the map to choose the pin. Drag/zoom to the correct location.
              </div>
              <div
                className="relative w-full"
                style={{ height: "min(70vh, 720px)", minHeight: 420 }}
              >
                <MapContainer
                  center={
                    coordinates
                      ? [coordinates.latitude, coordinates.longitude]
                      : defaultMapCenter
                  }
                  zoom={coordinates ? 15 : 10}
                  scrollWheelZoom
                  zoomControl={false}
                  className="w-full"
                  style={{ height: "100%", width: "100%" }}
                >
                  <TileLayer
                    url={
                      import.meta.env.VITE_OSM_TILE_URL ||
                      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    }
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    eventHandlers={{
                      tileerror: () => setTileError(true),
                      load: () => setTileError(false),
                    }}
                  />
                  <ZoomControl position="topright" />
                  <MapSelection
                    coordinates={coordinates}
                    radiusMeters={form.radiusMeters}
                    onSelect={selectCoordinates}
                    tileError={tileError}
                  />
                </MapContainer>
              </div>
            </div>

            <div className="grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
              <p>Latitude: {coordinates?.latitude ?? "Select a map location"}</p>
              <p>Longitude: {coordinates?.longitude ?? "Select a map location"}</p>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                >
                  Cancel edit
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D877F] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {editingId ? <FiEdit2 /> : <FiPlus />}
                {saving ? "Saving..." : editingId ? "Save changes" : "Add address"}
              </button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <h2 className="border-b border-gray-100 px-5 py-4 text-lg font-semibold text-gray-800">
            Configured locations
          </h2>
          {loading ? (
            <div className="p-10 text-center text-gray-500">Loading attendance addresses...</div>
          ) : addresses.length === 0 ? (
            <div className="p-10 text-center text-gray-500">No attendance addresses configured.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-5 py-3">Name / address</th>
                    <th className="px-5 py-3">Map coordinates</th>
                    <th className="px-5 py-3">Radius</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {addresses.map((address) => (
                    <tr key={address._id} className="border-t border-gray-100">
                      <td className="max-w-sm px-5 py-4">
                        <p className="font-semibold text-gray-900">{address.name}</p>
                        <p className="mt-1 text-gray-600">{address.address}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {Number(address.latitude).toFixed(6)}, {Number(address.longitude).toFixed(6)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">{address.radiusMeters} m</td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(address)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            address.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {address.status}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleEdit(address)}
                          className="mr-3 inline-flex items-center gap-1 text-[#0D877F]"
                        >
                          <FiEdit2 /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(address)}
                          className="inline-flex items-center gap-1 text-rose-600"
                        >
                          <FiTrash2 /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
