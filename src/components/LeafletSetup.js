import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

// Ensure plugins attach cleanly to global L in ESM/Vite builds
if (typeof window !== 'undefined') {
  window.L = L;
}

import 'leaflet.markercluster';
import 'leaflet.heat';

import { STATUS_META } from '../utils/constants';

export function createStatusPinIcon(status) {
  const meta = STATUS_META[status] || STATUS_META.Reported;
  const color = meta.color;
  return L.divIcon({
    className: 'custom-fp-marker',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.35);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

export function createPickerPinIcon() {
  return L.divIcon({
    className: 'custom-picker-marker',
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#059669;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.4);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });
}

export default L;
