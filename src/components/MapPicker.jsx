import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { BENGALURU_CENTER } from '../utils/constants';
import { createPickerPinIcon, createStatusPinIcon } from './LeafletSetup';

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.setView([lat, lng], map.getZoom());
    }
  }, [lat, lng, map]);
  return null;
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export default function MapPicker({
  lat = BENGALURU_CENTER[0],
  lng = BENGALURU_CENTER[1],
  onChange,
  interactive = true,
  status,
  heightClass = 'h-64',
  zoom = 15,
}) {
  const markerRef = useRef(null);
  const icon = useMemo(
    () => (interactive ? createPickerPinIcon() : createStatusPinIcon(status || 'Reported')),
    [interactive, status]
  );

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const pos = marker.getLatLng();
          onChange?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        }
      },
    }),
    [onChange]
  );

  return (
    <div className={`w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}>
      <MapContainer
        center={[lat, lng]}
        zoom={zoom}
        className="h-full w-full"
        scrollWheelZoom={interactive}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap lat={lat} lng={lng} />
        {interactive && <ClickHandler onPick={onChange} />}
        <Marker
          position={[lat, lng]}
          draggable={interactive}
          ref={markerRef}
          icon={icon}
          eventHandlers={interactive ? eventHandlers : undefined}
        />
      </MapContainer>
    </div>
  );
}
