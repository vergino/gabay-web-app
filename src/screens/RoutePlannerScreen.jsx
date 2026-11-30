import { useEffect, useRef, useState } from "react";
import { destinations, userStop } from "../data/network.js";
import { getDrivingRoute, reverseGeocode, searchPlaces } from "../lib/routing.js";
import GabayMap from "../components/GabayMap.jsx";

const BARANGAYS = [
  "Arkong Bato", "Bagbaguin", "Balangkas", "Bignay", "Bisig", "Canumay East", "Canumay West", "Coloong", "Dalandanan", "Gen. T. de Leon", "Isla", "Karuhatan", "Lawang Bato", "Lingunan", "Mabolo", "Malanday", "Malinta", "Mapulang Lupa", "Marulas", "Maysan", "Palasan", "Parada", "Pariancillo Villa", "Paso de Blas", "Pasolo", "Poblacion", "Pulo", "Punturin", "Rincon", "Tagalag", "Ugong", "Veinte Reales", "Wawang Pulo"
];
const POPULAR_SEARCHES = ["Jollibee", "KFC", "Tokyo Tokyo", "McDonald's", "Chowking", "Mang Inasal", "Greenwich", "7-Eleven", "SM City Valenzuela", "Puregold", "hospital", "school", "pharmacy", "park"];

function coordinatePlace(lat, lon, label = "Selected map point") {
  return {
    id: `coordinate-${lat.toFixed(6)}-${lon.toFixed(6)}`,
    name: label,
    shortName: label,
    displayName: `${lat.toFixed(6)}, ${lon.toFixed(6)}`,
    inputLabel: label === "My current location" ? "My current location" : undefined,
    barangay: "Address lookup pending",
    category: "map point",
    lat,
    lon,
    isHub: false,
  };
}

function getLocationError(error) {
  if (error?.code === 1) return "Location permission was denied. Allow location access in your browser settings and try again.";
  if (error?.code === 2) return "Your device could not determine its location. Try again or choose a point on the map.";
  if (error?.code === 3) return "Location request timed out. Try again or choose a point on the map.";
  return error?.message || "Could not get your current location.";
}

export default function RoutePlannerScreen({ request, onStart }) {
  const [origin, setOrigin] = useState(userStop);
  const [destination, setDestination] = useState(destinations[1]);
  const [originInput, setOriginInput] = useState(userStop.name);
  const [destinationInput, setDestinationInput] = useState(destinations[1].name);
  const [results, setResults] = useState([]);
  const [resultsQuery, setResultsQuery] = useState("");
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [searchTarget, setSearchTarget] = useState("destination");
  const [locationLoading, setLocationLoading] = useState(false);
  const [mapTarget, setMapTarget] = useState("destination");
  const [mapPick, setMapPick] = useState(null);
  const [mapLookupLoading, setMapLookupLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const mapPickSequence = useRef(0);

  useEffect(() => {
    if (request?.dest?.id) {
      setDestination(request.dest);
      setDestinationInput(request.dest.displayName || request.dest.name);
      setRoute(null);
    } else if (typeof request?.dest === "string" && request.dest.trim()) {
      setDestinationInput(request.dest);
      setSearchTarget("destination");
      setRoute(null);
    }
  }, [request]);

  const setSelectedPlace = (target, place) => {
    if (target === "origin") {
      setOrigin(place);
      setOriginInput(place.inputLabel || place.displayName || place.name || "Selected location");
    } else {
      setDestination(place);
      setDestinationInput(place.inputLabel || place.displayName || place.name || "Selected location");
    }
    setRoute(null);
    setError("");
  };

  const searchPlace = async (target, query) => {
    const clean = query.trim();
    if (!clean) {
      setError(`Enter a ${target === "origin" ? "starting point" : "destination"} address or place first.`);
      return;
    }
    setSearchingPlace(true);
    setSearchTarget(target);
    setResults([]);
    setResultsQuery(clean);
    setError("");
    setNotice("");
    try {
      const found = await searchPlaces(clean);
      if (!found.length) throw new Error("No mapped match found in the Valenzuela search area. Try adding the barangay, street, or a nearby landmark.");
      setResults(found);
    } catch (searchError) {
      setError(searchError.message || "Place search failed. Please try again.");
    } finally {
      setSearchingPlace(false);
    }
  };

  const useMyCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("This browser does not support location access. You can enter an address or pick a point on the map instead.");
      return;
    }
    setLocationLoading(true);
    setError("");
    setNotice("Requesting your device location…");
    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      const fallback = coordinatePlace(latitude, longitude, "My current location");
      setSelectedPlace("origin", fallback);
      setMapPick(fallback);
      setResults([]);
      try {
        const mapped = await reverseGeocode(latitude, longitude);
        setSelectedPlace("origin", { ...mapped, shortName: "My current location", inputLabel: "My current location" });
        setMapPick({ ...mapped, shortName: "My current location" });
        setNotice(`Starting point set to your current location near ${mapped.name}.`);
      } catch {
        setNotice("Your GPS position is set as the starting point. An exact street address was not available from the map data.");
      } finally {
        setLocationLoading(false);
      }
    }, (locationError) => {
      setLocationLoading(false);
      setNotice("");
      setError(getLocationError(locationError));
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  };

  const handleMapPick = async ({ lat, lon }) => {
    const sequence = ++mapPickSequence.current;
    const target = mapTarget;
    const fallback = coordinatePlace(lat, lon);
    setMapPick(fallback);
    setResults([]);
    setSelectedPlace(target, fallback);
    setMapLookupLoading(true);
    setNotice(`Looking up the nearest mapped address for your ${target === "origin" ? "starting point" : "destination"}…`);
    setError("");
    try {
      const mapped = await reverseGeocode(lat, lon);
      if (sequence !== mapPickSequence.current) return;
      setMapPick(mapped);
      setSelectedPlace(target, mapped);
      setNotice(`${target === "origin" ? "Starting point" : "Destination"} set to ${mapped.name}.`);
    } catch {
      if (sequence !== mapPickSequence.current) return;
      setNotice("The map point is selected by coordinates. The nearest street or address could not be found, but routing can still try these coordinates.");
    } finally {
      if (sequence === mapPickSequence.current) setMapLookupLoading(false);
    }
  };

  const selectResult = (target, place) => {
    setResults([]);
    setMapPick(null);
    setSelectedPlace(target, place);
    setNotice(`${target === "origin" ? "Starting point" : "Destination"} set to ${place.name}.`);
  };

  const plan = async () => {
    const expectedOriginText = origin.inputLabel || origin.displayName || origin.name;
    const expectedDestinationText = destination.inputLabel || destination.displayName || destination.name;
    if (originInput.trim() !== expectedOriginText || destinationInput.trim() !== expectedDestinationText) {
      setError("Search for the edited address and choose a mapped result before finding a route.");
      return;
    }
    if (origin.lat === destination.lat && origin.lon === destination.lon) {
      setError("Choose a different destination from your starting point.");
      return;
    }
    setLoading(true);
    setError("");
    setRoute(null);
    const controller = new AbortController();
    try {
      const result = await getDrivingRoute(origin, destination, controller.signal);
      setRoute(result);
    } catch (routeError) {
      setError(routeError.name === "AbortError" ? "" : `${routeError.message} Check your connection and try again.`);
    } finally {
      setLoading(false);
    }
  };

  return <div className="page route-page">
    <div>
      <h2 className="page-title">Plan a route</h2>
      <p className="muted small">Enter an exact address, search for a place, or tap a location directly on the map.</p>
    </div>

    <section className="location-fields card">
      <div className="location-field-block">
        <label className="field" htmlFor="origin-address"><span>Starting point</span>
          <input id="origin-address" value={originInput} onChange={event => { setOriginInput(event.target.value); setRoute(null); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); searchPlace("origin", originInput); } }} placeholder="Enter building, street, or full address" />
        </label>
        <div className="location-field-actions">
          <button className="btn small secondary" type="button" onClick={useMyCurrentLocation} disabled={locationLoading}>{locationLoading ? "Locating…" : "My current location"}</button>
          <button className="btn small" type="button" onClick={() => searchPlace("origin", originInput)} disabled={searchingPlace}>{searchingPlace && searchTarget === "origin" ? "Searching…" : "Search start"}</button>
        </div>
        <div className="selected-place-line"><strong>{origin.shortName || origin.name}</strong><span>{origin.displayName || origin.name}</span></div>
      </div>
      <div className="location-divider" />
      <div className="location-field-block">
        <label className="field" htmlFor="destination-address"><span>Destination</span>
          <input id="destination-address" value={destinationInput} onChange={event => { setDestinationInput(event.target.value); setRoute(null); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); searchPlace("destination", destinationInput); } }} placeholder="Enter building, street, business, or full address" />
        </label>
        <div className="location-field-actions">
          <button className="btn small" type="button" onClick={() => searchPlace("destination", destinationInput)} disabled={searchingPlace}>{searchingPlace && searchTarget === "destination" ? "Searching…" : "Search destination"}</button>
        </div>
        <div className="selected-place-line"><strong>{destination.shortName || destination.name}</strong><span>{destination.displayName || destination.name}</span></div>
      </div>
    </section>

    {results.length > 0 && <section className="place-results">
      <div className="row between"><strong>{results.length} mapped result{results.length === 1 ? "" : "s"}</strong><span className="muted small">Search: {resultsQuery}</span></div>
      {results.map((place, index) => <div key={`${place.id}-${index}`} className="place-result">
        <span className="place-result-name">{place.name}</span>
        <span className="place-result-meta">{place.barangay} · {place.category}</span>
        <span className="place-result-address">{place.displayName}</span>
        <div className="place-result-actions">
          <button type="button" onClick={() => selectResult("origin", place)}>Set as starting point</button>
          <button type="button" onClick={() => selectResult("destination", place)}>Set as destination</button>
        </div>
      </div>)}
    </section>}

    <section className="map-picker-section">
      <div className="map-picker-heading">
        <div><h3>Choose on map</h3><p className="muted small">Zoom in to streets and building blocks, then tap the exact point.</p></div>
      </div>
      <div className="map-target-toggle" role="group" aria-label="Choose which route point to set">
        <button type="button" className={mapTarget === "origin" ? "active" : ""} onClick={() => setMapTarget("origin")}>Set starting point</button>
        <button type="button" className={mapTarget === "destination" ? "active" : ""} onClick={() => setMapTarget("destination")}>Set destination</button>
      </div>
      <div className="map-picker-wrap">
        <GabayMap
          active
          route={route}
          selectable
          onMapPick={handleMapPick}
          selectedMapPoint={mapPick}
          selectedOrigin={origin}
          selectedDestination={destination}
        />
        <div className="map-attribution">© OpenStreetMap contributors</div>
      </div>
      <p className="map-selection-hint">Currently selecting: <strong>{mapTarget === "origin" ? "Starting point" : "Destination"}</strong>. Tap anywhere inside the map.</p>
      {mapLookupLoading && <p className="muted small">Finding the nearest mapped address…</p>}
    </section>

    {notice && <p className="notice-text" role="status">{notice}</p>}

    <section className="quick-dest">
      <span className="muted small">Popular searches</span>
      <div className="chips wrap">{POPULAR_SEARCHES.map(query => <button key={query} className="chip" type="button" onClick={() => { setDestinationInput(query); searchPlace("destination", query); }} disabled={searchingPlace}>{query}</button>)}</div>
    </section>
    <section className="quick-dest">
      <span className="muted small">Browse all 33 barangays</span>
      <div className="chips wrap">{BARANGAYS.map(barangay => <button key={barangay} className="chip" type="button" onClick={() => { setDestinationInput(barangay); searchPlace("destination", barangay); }} disabled={searchingPlace}>{barangay}</button>)}</div>
    </section>
    <section className="quick-dest">
      <span className="muted small">Usual destinations</span>
      <div className="chips wrap">{destinations.map(place => <button key={place.id} className={`chip ${destination.id === place.id ? "on" : ""}`} type="button" onClick={() => selectResult("destination", place)}>{place.shortName}</button>)}</div>
    </section>

    <button className="btn find-route-button" type="button" onClick={plan} disabled={loading}>{loading ? "Finding road route…" : "Find route"}</button>
    {error && <p className="error-text" role="alert">{error}</p>}
    {route && <section className="route-result card">
      <div className="row between"><strong>{route.origin.shortName || route.origin.name} → {route.destination.shortName || route.destination.name}</strong><span className="badge ok">OSM route</span></div>
      <div className="route-metrics"><div><strong>{route.durationMin} min</strong><span>Estimated drive</span></div><div><strong>{route.distanceKm.toFixed(1)} km</strong><span>Road distance</span></div></div>
      <p className="muted small">The line follows mapped drivable roads. Travel time may change with traffic and road conditions.</p>
      <button className="btn" type="button" onClick={() => onStart(route)}>Start navigation</button>
      <p className="src">{route.source}. Map data and routes may contain gaps or outdated roads.</p>
    </section>}
    <p className="src">Place search is manual-submit only and limited to the Valenzuela map area. “My current location” can be outside Valenzuela. When you tap the map, address lookup returns the nearest suitable mapped object—not necessarily the exact building or parcel under your finger. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap attribution</a>.</p>
  </div>;
}
