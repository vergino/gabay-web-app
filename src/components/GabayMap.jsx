import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { destinations } from "../data/network.js";

function MapEffects({ active, route, selectedMapPoint, selectedOrigin, selectedDestination }) {
  const map = useMap();
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => {
      map.invalidateSize();
      if (route?.coordinates?.length) map.fitBounds(route.coordinates, { padding: [42, 42], maxZoom: 17 });
      else if (selectedMapPoint) map.setView([selectedMapPoint.lat, selectedMapPoint.lon], 18, { animate: true });
      else if (selectedOrigin && selectedDestination) {
        map.fitBounds([[selectedOrigin.lat, selectedOrigin.lon], [selectedDestination.lat, selectedDestination.lon]], { padding: [32, 32], maxZoom: 16 });
      } else if (selectedDestination) map.setView([selectedDestination.lat, selectedDestination.lon], 16, { animate: true });
      else if (selectedOrigin) map.setView([selectedOrigin.lat, selectedOrigin.lon], 16, { animate: true });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [active, map, route, selectedMapPoint, selectedOrigin, selectedDestination]);
  return null;
}

function MapClickHandler({ onMapPick }) {
  useMapEvents({
    click(event) {
      onMapPick?.({ lat: event.latlng.lat, lon: event.latlng.lng });
    },
  });
  return null;
}

export default function GabayMap({
  active = true,
  route = null,
  onStopSelect,
  selectable = false,
  onMapPick,
  selectedMapPoint = null,
  selectedOrigin = null,
  selectedDestination = null,
}) {
  const center = route?.coordinates?.length ? route.coordinates[0] : [14.6855, 120.977];
  return (
    <MapContainer center={center} zoom={14} className="map" scrollWheelZoom>
      <MapEffects active={active} route={route} selectedMapPoint={selectedMapPoint} selectedOrigin={selectedOrigin} selectedDestination={selectedDestination} />
      {selectable && <MapClickHandler onMapPick={onMapPick} />}
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap contributors"
        maxZoom={19}
      />
      {route?.coordinates?.length > 1 && <Polyline positions={route.coordinates} pathOptions={{ color: "#1677ff", weight: 7, opacity: .92, lineCap: "round", lineJoin: "round" }} />}
      {!route && destinations.map((place) => (
        <CircleMarker
          key={place.id}
          center={[place.lat, place.lon]}
          radius={6}
          pathOptions={{ color: "#fff", weight: 2, fillOpacity: 1, fillColor: "#16845b" }}
          eventHandlers={onStopSelect ? { click: () => onStopSelect(place) } : undefined}
        >
          <Tooltip direction="top" offset={[0, -6]}>{place.name}</Tooltip>
        </CircleMarker>
      ))}
      {!route && selectedOrigin && <CircleMarker center={[selectedOrigin.lat, selectedOrigin.lon]} radius={8} pathOptions={{ color: "#fff", weight: 2, fillColor: "#16845b", fillOpacity: 1 }}><Tooltip>Start: {selectedOrigin.name}</Tooltip></CircleMarker>}
      {!route && selectedDestination && <CircleMarker center={[selectedDestination.lat, selectedDestination.lon]} radius={8} pathOptions={{ color: "#fff", weight: 2, fillColor: "#d32f2f", fillOpacity: 1 }}><Tooltip>Destination: {selectedDestination.name}</Tooltip></CircleMarker>}
      {route?.origin && <CircleMarker center={[route.origin.lat, route.origin.lon]} radius={8} pathOptions={{ color: "#fff", weight: 2, fillColor: "#16845b", fillOpacity: 1 }}><Tooltip>Start: {route.origin.name}</Tooltip></CircleMarker>}
      {route?.destination && <CircleMarker center={[route.destination.lat, route.destination.lon]} radius={9} pathOptions={{ color: "#fff", weight: 2, fillColor: "#d32f2f", fillOpacity: 1 }}><Tooltip>Destination: {route.destination.name}</Tooltip></CircleMarker>}
      {selectedMapPoint && <CircleMarker center={[selectedMapPoint.lat, selectedMapPoint.lon]} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#f59e0b", fillOpacity: 1 }}>
        <Popup>
          <div className="map-pick-popup">
            <strong>{selectedMapPoint.shortName || selectedMapPoint.name}</strong>
            <span>{selectedMapPoint.displayName}</span>
            <small>{Number(selectedMapPoint.lat).toFixed(6)}, {Number(selectedMapPoint.lon).toFixed(6)}</small>
          </div>
        </Popup>
      </CircleMarker>}
    </MapContainer>
  );
}
