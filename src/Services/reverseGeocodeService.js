const NOMINATIM_URL =
  import.meta.env.VITE_NOMINATIM_URL || "https://nominatim.openstreetmap.org/reverse";
const NOMINATIM_SEARCH_URL =
  import.meta.env.VITE_NOMINATIM_SEARCH_URL || "https://nominatim.openstreetmap.org/search";
const CACHE_STORAGE_KEY = "doorhelp:nominatim-cache:v3";
const LAST_REQUEST_KEY = "doorhelp:nominatim-last-request";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 1100;
const MAX_CACHE_ENTRIES = 200;
const LOCK_NAME = "doorhelp:nominatim-request-limit";

const memoryCache = new Map();
const inFlightRequests = new Map();
let requestQueue = Promise.resolve();
let lastRequestAt = 0;

const coordinateKey = (latitude, longitude) =>
  `${NOMINATIM_URL}:${Number(latitude).toFixed(6)},${Number(longitude).toFixed(6)}`;

const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn("Unable to read location cache from local storage:", error);
    return null;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn("Unable to save location cache to local storage:", error);
  }
};

const getCachedAddress = (key) => {
  const cachedInMemory = memoryCache.get(key);
  if (cachedInMemory?.expiresAt > Date.now()) {
    return cachedInMemory.address;
  }

  const storedCache = readStorage(CACHE_STORAGE_KEY);
  if (!storedCache) return null;

  try {
    const cache = JSON.parse(storedCache);
    if (!cache || typeof cache !== "object" || Array.isArray(cache)) return null;
    const entry = cache[key];
    if (entry?.expiresAt > Date.now()) {
      memoryCache.set(key, entry);
      return entry.address;
    }
  } catch (error) {
    console.warn("Unable to parse cached location addresses:", error);
  }

  return null;
};

const cacheAddress = (key, address) => {
  const entry = { address, expiresAt: Date.now() + CACHE_TTL_MS };
  memoryCache.set(key, entry);

  const storedCache = readStorage(CACHE_STORAGE_KEY);
  let cache = {};
  if (storedCache) {
    try {
      cache = JSON.parse(storedCache);
      if (!cache || typeof cache !== "object" || Array.isArray(cache)) cache = {};
    } catch (error) {
      console.warn("Unable to parse cached location addresses before updating:", error);
    }
  }

  cache[key] = entry;
  const keys = Object.keys(cache);
  if (keys.length > MAX_CACHE_ENTRIES) {
    keys
      .sort((first, second) => cache[first].expiresAt - cache[second].expiresAt)
      .slice(0, keys.length - MAX_CACHE_ENTRIES)
      .forEach((expiredKey) => delete cache[expiredKey]);
  }
  writeStorage(CACHE_STORAGE_KEY, JSON.stringify(cache));
};

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const withRequestLimit = async (request) => {
  const run = async () => {
    const persistedLastRequest = Number(readStorage(LAST_REQUEST_KEY)) || 0;
    const previousRequestAt = Math.max(lastRequestAt, persistedLastRequest);
    const waitFor = Math.max(
      0,
      previousRequestAt + MIN_REQUEST_INTERVAL_MS - Date.now(),
    );
    if (waitFor > 0) await delay(waitFor);

    lastRequestAt = Date.now();
    writeStorage(LAST_REQUEST_KEY, String(lastRequestAt));
    return request();
  };

  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(LOCK_NAME, run);
  }

  const queuedRequest = requestQueue.then(run, run);
  requestQueue = queuedRequest.catch(() => {});
  return queuedRequest;
};

const formatNominatimAddress = (address, locationName) => {
  const house = address.house_number || address.house_name || address.building || "";
  const street =
    address.road || address.pedestrian || address.residential || address.footway || "";
  const locality =
    address.neighbourhood ||
    address.suburb ||
    address.quarter ||
    address.hamlet ||
    address.city_district ||
    "";
  const city = address.city || address.town || address.municipality || address.village || "";
  const cityDistrict =
    address.city_district || address.state_district || address.county || "";
  const landmark = address.landmark || locationName;
  const otherAddressParts = [
    house,
    street !== house ? street : "",
    locality,
    landmark && ![house, street, locality, city].some(
      (part) => part && part.toLowerCase() === landmark.toLowerCase(),
    )
      ? `Near ${landmark}`
      : "",
    cityDistrict !== locality && cityDistrict !== city ? cityDistrict : "",
    city,
    address.state || "",
    address.postcode ? `PIN: ${address.postcode}` : "",
    address.country || "",
  ];

  return otherAddressParts.filter(Boolean).join(", ");
};

const normalizeNominatimAddress = (result) => {
  const address = result.address || {};
  const locationName = result.name || "";
  return {
    formattedAddress:
      formatNominatimAddress(address, locationName) || result.display_name || "",
    locationName,
    houseNumber: address.house_number || "",
    building: address.building || address.house_name || "",
    street: address.road || address.pedestrian || address.residential || address.footway || "",
    neighbourhood: address.neighbourhood || "",
    quarter: address.quarter || "",
    suburb: address.suburb || "",
    cityDistrict: address.city_district || "",
    district: address.state_district || address.county || "",
    locality:
      address.neighbourhood ||
      address.suburb ||
      address.quarter ||
      address.hamlet ||
      address.city_district ||
      "",
    city:
      address.city || address.town || address.municipality || address.village || "",
    state: address.state || "",
    postalCode: address.postcode || "",
    country: address.country || "",
  };
};

const fetchNominatimAddress = async (latitude, longitude) => {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("zoom", "18");

  const response = await fetch(url, {
    referrerPolicy: "origin",
    headers: {
      Accept: "application/json",
      "Accept-Language": typeof navigator !== "undefined"
        ? navigator.languages?.join(",") || navigator.language || "en"
        : "en",
    },
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("Address lookup is rate-limited. Please try again later.");
    }
    throw new Error(`Address lookup failed (HTTP ${response.status}).`);
  }

  const result = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new Error("Address lookup returned an invalid response.");
  }
  if (result.error) {
    throw new Error(result.error);
  }
  return normalizeNominatimAddress(result);
};

export const reverseGeocode = (latitude, longitude) => {
  const numericLatitude = Number(latitude);
  const numericLongitude = Number(longitude);
  if (
    !Number.isFinite(numericLatitude) ||
    numericLatitude < -90 ||
    numericLatitude > 90 ||
    !Number.isFinite(numericLongitude) ||
    numericLongitude < -180 ||
    numericLongitude > 180
  ) {
    return Promise.reject(new Error("Cannot look up an address for invalid coordinates."));
  }

  const key = coordinateKey(numericLatitude, numericLongitude);
  const cachedAddress = getCachedAddress(key);
  if (cachedAddress) return Promise.resolve(cachedAddress);
  if (inFlightRequests.has(key)) return inFlightRequests.get(key);

  const request = withRequestLimit(() => fetchNominatimAddress(numericLatitude, numericLongitude))
    .then((address) => {
      cacheAddress(key, address);
      return address;
    })
    .finally(() => inFlightRequests.delete(key));

  inFlightRequests.set(key, request);
  return request;
};

export const searchLocalPlaces = (query, { signal } = {}) => {
  const normalizedQuery = String(query || "").trim();
  if (normalizedQuery.length < 3) {
    return Promise.resolve([]);
  }

  const url = new URL(NOMINATIM_SEARCH_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "8");
  url.searchParams.set("countrycodes", "in");
  url.searchParams.set("viewbox", "76.70,28.95,77.70,28.30");
  url.searchParams.set("bounded", "1");
  url.searchParams.set("q", normalizedQuery);

  return withRequestLimit(async () => {
    const response = await fetch(url, {
      signal,
      referrerPolicy: "origin",
      headers: {
        Accept: "application/json",
        "Accept-Language": typeof navigator !== "undefined"
          ? navigator.languages?.join(",") || navigator.language || "en"
          : "en",
      },
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error("Place search is rate-limited. Please try again later.");
      }
      throw new Error(`Place search failed (HTTP ${response.status}).`);
    }

    const results = await response.json();
    if (!Array.isArray(results)) {
      throw new Error("Place search returned an invalid response.");
    }

    return results
      .filter((result) => {
        const latitude = Number(result.lat);
        const longitude = Number(result.lon);
        return (
          result.display_name &&
          Number.isFinite(latitude) &&
          latitude >= -90 &&
          latitude <= 90 &&
          Number.isFinite(longitude) &&
          longitude >= -180 &&
          longitude <= 180
        );
      })
      .map((result) => ({
        displayName: result.display_name,
        latitude: Number(result.lat),
        longitude: Number(result.lon),
      }));
  });
};
