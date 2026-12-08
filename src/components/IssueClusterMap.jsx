import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L, { createStatusPinIcon } from './LeafletSetup';
import { BENGALURU_CENTER, STATUS_META } from '../utils/constants';
import { getScoreTier } from '../utils/score';
import { Link, useNavigate } from 'react-router-dom';
import { ScoreBadge } from './ScoreGauge';

function ClusterLayer({ issues = [] }) {
  const map = useMap();
  const navigate = useNavigate();
  const layerRef = useRef(null);

  useEffect(() => {
    if (!map) return;
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }

    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
    });

    issues.forEach((issue) => {
      if (!Number.isFinite(issue.lat) || !Number.isFinite(issue.lng)) return;
      const marker = L.marker([issue.lat, issue.lng], {
        icon: createStatusPinIcon(issue.status),
      });

      const meta = STATUS_META[issue.status] || STATUS_META.Reported;
      const popupHtml = `
        <div style="width:210px;font-family:Inter,sans-serif;">
          <img src="${issue.beforePhotoUrl}" alt="${issue.category}" style="width:100%;height:105px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
            <span style="font-size:11px;font-weight:700;color:#0f172a;">${issue.id}</span>
            <span style="font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:${meta.color}20;color:${meta.color};border:1px solid ${meta.color}40;">${issue.status}</span>
          </div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:2px;">${issue.category}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:8px;">${issue.wardName} · ${issue.address}</div>
          <a href="/issues/${issue.id}" data-issue-link="/issues/${issue.id}" style="display:inline-block;width:100%;text-align:center;background:#059669;color:#fff;font-size:12px;font-weight:600;padding:6px 10px;border-radius:8px;text-decoration:none;">View Issue Details</a>
        </div>
      `;
      marker.bindPopup(popupHtml);
      clusterGroup.addLayer(marker);
    });

    const container = map.getContainer();
    const handlePopupClick = (e) => {
      const link = e.target.closest('a[data-issue-link]');
      if (link) {
        e.preventDefault();
        navigate(link.getAttribute('data-issue-link'));
      }
    };
    container.addEventListener('click', handlePopupClick);

    map.addLayer(clusterGroup);
    layerRef.current = clusterGroup;

    return () => {
      container.removeEventListener('click', handlePopupClick);
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [issues, map, navigate]);

  return null;
}

function HeatLayer({ points = [] }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !points.length || typeof L.heatLayer !== 'function') return;
    const heat = L.heatLayer(points, {
      radius: 26,
      blur: 20,
      maxZoom: 15,
      gradient: { 0.3: '#10b981', 0.65: '#f59e0b', 1.0: '#ef4444' },
    }).addTo(map);
    return () => {
      map.removeLayer(heat);
    };
  }, [points, map]);
  return null;
}

function MapViewportController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

export function IssueClusterMap({
  issues = [],
  center = BENGALURU_CENTER,
  zoom = 12,
  heightClass = 'h-[500px]',
  showHeatmap = false,
}) {
  const heatPoints = issues.map((i) => [
    i.lat,
    i.lng,
    i.severity === 'High' ? 1.0 : i.severity === 'Medium' ? 0.65 : 0.35,
  ]);

  return (
    <div className={`w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}>
      <MapContainer center={center} zoom={zoom} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewportController center={center} zoom={zoom} />
        {showHeatmap ? <HeatLayer points={heatPoints} /> : <ClusterLayer issues={issues} />}
      </MapContainer>
    </div>
  );
}

export function WardColoredMap({ wards = [], heightClass = 'h-[520px]' }) {
  return (
    <div className={`w-full overflow-hidden rounded-xl border border-slate-200 ${heightClass}`}>
      <MapContainer center={BENGALURU_CENTER} zoom={11} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {wards.map((ward) => {
          const tier = getScoreTier(ward.walkabilityScore);
          return (
            <CircleMarker
              key={ward.id}
              center={[ward.centerLat, ward.centerLng]}
              radius={16}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: tier.stroke,
                fillOpacity: 0.85,
              }}
            >
              <Popup>
                <div className="w-48 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Ward #{ward.wardNumber}
                    </span>
                    <ScoreBadge score={ward.walkabilityScore} size="sm" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">{ward.name}</p>
                  <p className="text-xs text-slate-600">
                    Open issues: <strong>{ward.openIssuesCount}</strong> · Avg fix:{' '}
                    <strong>{ward.avgResolutionHours}h</strong>
                  </p>
                  <Link
                    to={`/wards/${ward.id}`}
                    className="block w-full rounded-lg bg-brand-600 py-1.5 text-center text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    View Ward Details
                  </Link>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
