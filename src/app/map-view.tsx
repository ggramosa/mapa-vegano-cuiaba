"use client";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import { AttributionControl, MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import { LEVELS, type Level, type Place } from "@/lib/places";

/** Centro de Cuiabá (Praça Alencastro). */
const CENTER: [number, number] = [-15.5989, -56.0949];

const iconCache = new Map<string, L.DivIcon>();
/** Marcador quadrado com o número do lugar na lista e o símbolo do nível. */
function pinIcon(level: Level, n: number | undefined, active: boolean) {
  const key = `${level}-${n}-${active}`;
  if (!iconCache.has(key)) {
    iconCache.set(key, L.divIcon({
      className: "",
      html: `<div class="pin${active ? " active" : ""}"><span class="mark ${level}"></span>${n ?? "·"}</div>`,
      iconSize: [40, 22],
      iconAnchor: [20, 28],
      tooltipAnchor: [22, -17],
    }));
  }
  return iconCache.get(key)!;
}

function FlyTo({ place }: { place: Place | null }) {
  const map = useMap();
  useEffect(() => {
    if (place?.lat != null && place.lng != null) {
      map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
    }
  }, [place, map]);
  return null;
}

/** Ajusta o zoom para mostrar os lugares filtrados, quando o filtro muda e nada está selecionado. */
function FitBounds({ places, skip }: { places: Place[]; skip: boolean }) {
  const map = useMap();
  const key = places.map((p) => p.id).join(",");
  useEffect(() => {
    if (skip) return;
    const pts = places.filter((p) => p.lat != null).map((p) => [p.lat!, p.lng!] as [number, number]);
    if (pts.length === 0) return;
    if (pts.length === 1) map.flyTo(pts[0], 15, { duration: 0.5 });
    else map.flyToBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 15, duration: 0.5 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

/** Recalcula o tamanho quando o mapa volta a aparecer no celular. */
function Resize({ visible }: { visible: boolean }) {
  const map = useMap();
  useEffect(() => { if (visible) setTimeout(() => map.invalidateSize(), 0); }, [visible, map]);
  return null;
}

type Props = {
  places: Place[];
  numbers: Map<number, number>;
  selected: Place | null;
  hovered: number | null;
  visible: boolean;
  onSelect: (p: Place) => void;
};

export default function MapView({ places, numbers, selected, hovered, visible, onSelect }: Props) {
  const pinned = useMemo(() => places.filter((p) => p.lat != null && p.lng != null), [places]);
  const deliveryOnly = places.length - pinned.length;

  return (
    <>
      <MapContainer center={CENTER} zoom={13} zoomControl scrollWheelZoom attributionControl={false} style={{ height: "100%" }}>
        <AttributionControl prefix='<a href="https://leafletjs.com">Leaflet</a>' />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        {pinned.map((p) => (
          <Marker
            key={p.id}
            position={[p.lat!, p.lng!]}
            icon={pinIcon(p.level, numbers.get(p.id), selected?.id === p.id || hovered === p.id)}
            zIndexOffset={selected?.id === p.id ? 1000 : 0}
            eventHandlers={{ click: () => onSelect(p) }}
            keyboard
            title={p.name}
          >
            <Tooltip className="pin-tip" direction="right">{p.name}</Tooltip>
          </Marker>
        ))}
        <FlyTo place={selected} />
        <FitBounds places={pinned} skip={!!selected} />
        <Resize visible={visible} />
      </MapContainer>
      <div className="legend" aria-label="Legenda">
        {(Object.keys(LEVELS) as Level[]).map((k) => (
          <div key={k}><span className={`mark ${k}`} />{LEVELS[k].label}</div>
        ))}
      </div>
      {deliveryOnly > 0 && (
        <div className="delivery-note">
          {deliveryOnly === 1 ? "1 lugar só faz entrega" : `${deliveryOnly} lugares só fazem entrega`}: veja na lista.
        </div>
      )}
    </>
  );
}
