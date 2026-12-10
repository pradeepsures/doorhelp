import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, ZoomControl } from "react-leaflet";
import { reverseGeocode } from "../Services/reverseGeocodeService";
import "leaflet/dist/leaflet.css";

const TILE_URL =
  import.meta.env.VITE_OSM_TILE_URL ||
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

const vendorIcon = L.divIcon({
  className: "",
  html: `<div style="width:38px;height:38px;background:#0D877F;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 10px #0f172a55;display:flex;align-items:center;justify-content:center">
    <span style="width:11px;height:11px;background:#fff;border-radius:50%;transform:rotate(45deg)"></span>
  </div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -34],
});

const addressFields = [
  ["Location name", "locationName"],
  ["House / building", "houseNumber"],
  ["Building name", "building"],
  ["Street / road", "street"],
  ["Neighbourhood", "neighbourhood"],
  ["Quarter", "quarter"],
  ["Suburb / sector", "suburb"],
  ["City district", "cityDistrict"],
  ["Locality / area", "locality"],
  ["District", "district"],
  ["City", "city"],
  ["State", "state"],
  ["Postal code", "postalCode"],
  ["Country", "country"],
];

export default function VendorLocationMap({
  latitude,
  longitude,
  fallbackAddress = "",
  vendorName,
  vendorEmail,
  vendorPhone,
  specialties = [],
}) {
  const markerRef = useRef(null);
  const popupCloseTimer = useRef(null);
  const [address, setAddress] = useState(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState("");
  const [tileError, setTileError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [viewerLocation, setViewerLocation] = useState(null);
  const [viewerLocationError, setViewerLocationError] = useState("");

  const coordinates = useMemo(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    const isValid =
      latitude !== null &&
      latitude !== undefined &&
      latitude !== "" &&
      longitude !== null &&
      longitude !== undefined &&
      longitude !== "" &&
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180;
    return isValid ? [lat, lng] : null;
  }, [latitude, longitude]);

  useEffect(() => {
    if (!coordinates) {
      setAddress(null);
      setGeocodeError("");
      setGeocoding(false);
      return undefined;
    }

    let active = true;
    setGeocoding(true);
    setGeocodeError("");
    setAddress(null);
    reverseGeocode(coordinates[0], coordinates[1])
      .then((result) => {
        if (active) setAddress(result);
      })
      .catch((error) => {
        if (active) setGeocodeError(error.message || "Unable to retrieve the address.");
      })
      .finally(() => {
        if (active) setGeocoding(false);
      });

    return () => {
      active = false;
    };
  }, [coordinates, retryCount]);

  useEffect(() => {
    setTileError(false);
  }, [coordinates]);

  useEffect(() => {
    if (!coordinates) return undefined;
    if (!navigator.geolocation) {
      setViewerLocationError("Your browser does not support location access for distance.");
      return undefined;
    }

    let active = true;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (active) {
          setViewerLocation([coords.latitude, coords.longitude]);
          setViewerLocationError("");
        }
      },
      (error) => {
        if (active) {
          setViewerLocationError(
            error.code === 1
              ? "Allow location access to calculate distance from your current position."
              : "Unable to get your current location for distance.",
          );
        }
      },
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 },
    );

    return () => {
      active = false;
    };
  }, [coordinates]);

  useEffect(() => () => window.clearTimeout(popupCloseTimer.current), []);

  if (!coordinates) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        A map cannot be shown because valid latitude and longitude are unavailable.
      </div>
    );
  }

  const primaryAddress =
    address?.suburb ||
    address?.neighbourhood ||
    address?.locationName ||
    address?.street ||
    address?.city;
  const markerLabel = primaryAddress || "Vendor current location";
  const hasAddressDetails = address && addressFields.some(([, key]) => address[key]);
  const distanceInKm = viewerLocation
    ? calculateDistanceInKm(viewerLocation, coordinates)
    : null;

  const keepPopupOpen = () => {
    window.clearTimeout(popupCloseTimer.current);
  };
  const schedulePopupClose = () => {
    window.clearTimeout(popupCloseTimer.current);
    popupCloseTimer.current = window.setTimeout(() => {
      markerRef.current?.closePopup();
    }, 250);
  };

  return (
    <div className="space-y-4">
      <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 md:h-[480px]">
        <MapContainer
          key={`${coordinates[0]},${coordinates[1]}`}
          center={coordinates}
          zoom={15}
          scrollWheelZoom={false}
          zoomControl={false}
          className="h-full w-full"
        >
          <TileLayer
            url={TILE_URL}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            eventHandlers={{
              tileerror: () => setTileError(true),
              load: () => setTileError(false),
            }}
          />
          <ZoomControl position="topright" />
          <Marker
            ref={markerRef}
            position={coordinates}
            icon={vendorIcon}
            eventHandlers={{
              click: (event) => event.target.openPopup(),
              mouseover: (event) => {
                keepPopupOpen();
                event.target.openPopup();
              },
              mouseout: schedulePopupClose,
            }}
          >
            <Popup
              eventHandlers={{
                mouseover: keepPopupOpen,
                mouseout: schedulePopupClose,
              }}
            >
              <div className="min-w-[210px] space-y-2 p-1 text-slate-800">
                <h3 className="border-b border-slate-100 pb-2 text-sm font-bold">
                  {vendorName || "Vendor"}
                </h3>
                {vendorEmail && (
                  <p className="break-all text-xs">
                    <span className="font-semibold">Email:</span> {vendorEmail}
                  </p>
                )}
                {vendorPhone && (
                  <p className="text-xs">
                    <span className="font-semibold">Mobile:</span> {vendorPhone}
                  </p>
                )}
                {specialties.length > 0 && (
                  <div className="text-xs">
                    <span className="font-semibold">Specialties:</span>
                    <p className="mt-1 leading-5">{specialties.join(", ")}</p>
                  </div>
                )}
                {!vendorEmail && !vendorPhone && specialties.length === 0 && (
                  <p className="text-xs text-slate-500">{markerLabel}</p>
                )}
              </div>
            </Popup>
          </Marker>
        </MapContainer>
        {geocoding && (
          <div className="absolute left-3 top-3 z-[1000] rounded bg-white/95 px-3 py-2 text-xs text-slate-600 shadow">
            Loading address...
          </div>
        )}
        {tileError && (
          <div className="absolute bottom-3 left-3 z-[1000] rounded bg-white/95 px-3 py-2 text-xs text-red-600 shadow">
            Some map tiles could not be loaded.
          </div>
        )}
      </div>

      {distanceInKm !== null ? (
        <p className="text-sm font-medium text-slate-700">
          Straight-line distance from your location: {formatDistance(distanceInKm)}
        </p>
      ) : viewerLocationError ? (
        <p className="text-xs text-slate-500">{viewerLocationError}</p>
      ) : (
        <p className="text-xs text-slate-500">Checking your location to calculate distance...</p>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-bold uppercase text-slate-500">Address at this location</h3>
        {geocoding ? (
          <p className="mt-2 text-sm text-slate-500">Looking up address details from the saved coordinates...</p>
        ) : address?.formattedAddress ? (
          <p className="mt-2 text-sm font-medium leading-6 text-slate-800">
            {address.formattedAddress}
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No address was returned for these coordinates.</p>
        )}
        {geocodeError && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-red-600">
            <span>{geocodeError}</span>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}
        {geocodeError && fallbackAddress && (
          <div className="mt-3 rounded-lg bg-amber-50 p-3">
            <p className="text-xs font-semibold uppercase text-amber-800">Saved vendor address (not verified at this pin)</p>
            <p className="mt-1 text-sm text-amber-900">{fallbackAddress}</p>
          </div>
        )}
        {hasAddressDetails && (
          <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {addressFields.map(([label, key]) => address[key] && (
              <div key={key}>
                <dt className="text-xs font-bold uppercase text-slate-400">{label}</dt>
                <dd className="mt-1 text-sm text-slate-800">{address[key]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}

function calculateDistanceInKm([startLatitude, startLongitude], [endLatitude, endLongitude]) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(endLatitude - startLatitude);
  const longitudeDifference = radians(endLongitude - startLongitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(startLatitude)) *
      Math.cos(radians(endLatitude)) *
      Math.sin(longitudeDifference / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function formatDistance(distanceInKm) {
  return distanceInKm < 1
    ? `${Math.round(distanceInKm * 1000)} m`
    : `${distanceInKm.toFixed(1)} km`;
}
