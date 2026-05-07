"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Map,
  RefreshCw,
  Archive,
  AlertCircle,
  Wifi,
  WifiOff,
  Calendar,
  MapPin,
  ChevronDown,
  ChevronUp,
  Navigation,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  getRobotSystemMaps,
  getRobotMapPlaces,
  getCurrentRobotMap,
  RobotSystemMap,
  MapPlace,
  getRobotApiUrl,
} from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";

type PlacesState = Record<string, { places: MapPlace[]; loading: boolean; error: string | null }>;

export default function RobotMapsPage() {
  const [maps, setMaps] = useState<RobotSystemMap[]>(
    () => getCached<RobotSystemMap[]>("robot_system_maps") || []
  );
  const hasData = useRef(!!getCached("robot_system_maps"));
  const [loading, setLoading] = useState(!hasData.current);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(hasData.current);
  const [expandedMap, setExpandedMap] = useState<string | null>(null);
  const [placesState, setPlacesState] = useState<PlacesState>({});
  const [currentMapId, setCurrentMapId] = useState<string | null>(null);

  const loadMaps = async () => {
    if (!hasData.current) setLoading(true);
    setError(null);
    try {
      const [result, currentMap] = await Promise.all([
        getRobotSystemMaps(),
        getCurrentRobotMap().catch(() => ({ mapId: null, mapName: null })),
      ]);
      setConnected(true);
      setMaps(result.maps);
      setCached("robot_system_maps", result.maps);
      if (currentMap.mapId) {
        setCurrentMapId(currentMap.mapId);
      }
      hasData.current = true;
    } catch (err) {
      if (!hasData.current) {
        setConnected(false);
        setError(err instanceof Error ? err.message : "Error connecting to robot");
      }
    } finally {
      setLoading(false);
    }
  };

  const loadPlaces = useCallback(async (mapId: string) => {
    setPlacesState((prev) => ({
      ...prev,
      [mapId]: { places: prev[mapId]?.places || [], loading: true, error: null },
    }));
    try {
      const result = await getRobotMapPlaces(mapId);
      setPlacesState((prev) => ({
        ...prev,
        [mapId]: { places: result.places, loading: false, error: null },
      }));
      setCached(`robot_places_${mapId}`, result.places);
    } catch (err) {
      setPlacesState((prev) => ({
        ...prev,
        [mapId]: {
          places: getCached<MapPlace[]>(`robot_places_${mapId}`) || [],
          loading: false,
          error: err instanceof Error ? err.message : "Error loading places",
        },
      }));
    }
  }, []);

  const toggleMapExpand = (mapId: string) => {
    if (expandedMap === mapId) {
      setExpandedMap(null);
    } else {
      setExpandedMap(mapId);
      if (!placesState[mapId]?.places.length && !placesState[mapId]?.loading) {
        loadPlaces(mapId);
      }
    }
  };

  useEffect(() => {
    loadMaps();
  }, []);

  const getStatusLabel = (status: number) => {
    switch (status) {
      case 0:
        return { text: "Accessible", color: "text-green-600", bg: "bg-green-50 dark:bg-green-900/30", icon: CheckCircle2 };
      case 1:
        return { text: "Forbidden", color: "text-red-600", bg: "bg-red-50 dark:bg-red-900/30", icon: XCircle };
      case 2:
        return { text: "Outside Map", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", icon: AlertCircle };
      default:
        return { text: "Unknown", color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-800", icon: AlertCircle };
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Map className="text-[#e91e63] dark:text-pink-400" size={24} />
          <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">
            Robot Maps & Navigation Points
          </h1>
          <span
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
              connected
                ? "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400"
                : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400"
            }`}
          >
            {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>
        <button
          onClick={loadMaps}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#e91e63] text-white rounded-md text-sm hover:bg-pink-700 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Connection Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 dark:text-red-400 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-medium text-red-800 dark:text-red-300">
                Connection Error
              </h3>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{error}</p>
              <p className="text-xs text-red-500 dark:text-red-500 mt-2">
                Make sure the robot is connected and the Robbie app is running.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12">
          <RefreshCw size={32} className="mx-auto text-pink-600 animate-spin mb-4" />
          <p className="text-slate-500 dark:text-slate-400">Loading maps from robot...</p>
        </div>
      )}

      {/* Maps List */}
      {!loading && !error && (
        <>
          {maps.length === 0 ? (
            <div className="glass-panel border-dashed rounded-lg p-12 text-center">
              <Map size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300">
                No Maps Found
              </h3>
              <p className="text-sm text-slate-400 dark:text-slate-500 mt-2">
                Create maps using the robot&apos;s &quot;Herramientas de Mapa&quot; app.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {maps.map((map) => {
                const isExpanded = expandedMap === map.id;
                const mapPlaces = placesState[map.id];
                const places = mapPlaces?.places || [];
                const accessiblePlaces = places.filter((p) => p.status === 0);

                return (
                  <div
                    key={map.id}
                    className="glass-panel rounded-xl overflow-hidden transition-all duration-300"
                  >
                    {/* Map Header */}
                    <div className="flex items-center gap-4 p-4">
                      {/* Map Preview Thumbnail */}
                      <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-slate-700 to-slate-900 flex-shrink-0 overflow-hidden">
                        {map.hasImage && map.imageUrl ? (
                          <img
                            src={`${getRobotApiUrl()}${map.imageUrl}`}
                            alt={map.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Map size={28} className="text-slate-500" />
                          </div>
                        )}
                      </div>

                      {/* Map Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-800 dark:text-slate-100 truncate text-lg">
                            {map.name}
                          </h3>
                          {currentMapId && (map.id === currentMapId || map.name === currentMapId) && (
                            <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-500 text-white font-medium animate-pulse">
                              <Navigation size={10} /> Active
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <Calendar size={12} />
                            {new Date(map.lastModified).toLocaleDateString()}{" "}
                            {new Date(map.lastModified).toLocaleTimeString()}
                          </span>
                          {map.hasZip && (
                            <span className="flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded">
                              <Archive size={12} /> Backup
                            </span>
                          )}
                          {isExpanded && accessiblePlaces.length > 0 && (
                            <span className="flex items-center gap-1 text-xs bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded">
                              <Navigation size={12} /> {accessiblePlaces.length} navigable
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Expand Button */}
                      <button
                        onClick={() => toggleMapExpand(map.id)}
                        className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        <MapPin size={16} />
                        Places
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {/* Places Panel (expandable) */}
                    {isExpanded && (
                      <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                        {mapPlaces?.loading ? (
                          <div className="p-6 text-center">
                            <RefreshCw size={20} className="mx-auto text-pink-600 animate-spin mb-2" />
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Loading places from robot&apos;s local database...
                            </p>
                          </div>
                        ) : mapPlaces?.error ? (
                          <div className="p-4">
                            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm">
                              <AlertCircle size={16} />
                              {mapPlaces.error}
                            </div>
                            <button
                              onClick={() => loadPlaces(map.id)}
                              className="mt-2 text-xs text-pink-600 hover:text-pink-700 underline"
                            >
                              Retry
                            </button>
                          </div>
                        ) : places.length === 0 ? (
                          <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-sm">
                            <MapPin size={24} className="mx-auto mb-2 opacity-40" />
                            No navigation points defined in this map.
                            <br />
                            <span className="text-xs">
                              Use the robot&apos;s map tool to set points (&quot;Establecer punto&quot;).
                            </span>
                          </div>
                        ) : (
                          <div className="p-4">
                            <div className="flex items-center justify-between mb-3">
                              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                {places.length} point{places.length !== 1 ? "s" : ""} in this map
                                {" · "}
                                <span className="text-green-600 dark:text-green-400">
                                  {accessiblePlaces.length} navigable
                                </span>
                              </p>
                              <button
                                onClick={() => loadPlaces(map.id)}
                                className="text-xs text-pink-600 hover:text-pink-700 flex items-center gap-1"
                              >
                                <RefreshCw size={12} /> Refresh
                              </button>
                            </div>

                            {/* Places Table */}
                            <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                              <table className="w-full text-sm">
                                <thead className="bg-white/60 dark:bg-slate-700/60">
                                  <tr className="text-left text-slate-600 dark:text-slate-300">
                                    <th className="px-3 py-2 font-medium">Name</th>
                                    <th className="px-3 py-2 font-medium">Coordinates</th>
                                    <th className="px-3 py-2 font-medium">Status</th>
                                    <th className="px-3 py-2 font-medium text-right">Last Updated</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                  {places.map((place) => {
                                    const statusInfo = getStatusLabel(place.status);
                                    const StatusIcon = statusInfo.icon;
                                    return (
                                      <tr
                                        key={place.id || place.name}
                                        className="bg-white/40 dark:bg-slate-800/40 hover:bg-white/70 dark:hover:bg-slate-700/50 transition-colors"
                                      >
                                        <td className="px-3 py-2">
                                          <div className="flex items-center gap-2">
                                            <MapPin size={14} className="text-pink-500 flex-shrink-0" />
                                            <span className="font-medium text-slate-800 dark:text-slate-100">
                                              {place.name}
                                            </span>
                                          </div>
                                        </td>
                                        <td className="px-3 py-2 text-slate-500 dark:text-slate-400 font-mono text-xs">
                                          x:{place.x.toFixed(2)} y:{place.y.toFixed(2)} θ:
                                          {place.theta.toFixed(1)}°
                                        </td>
                                        <td className="px-3 py-2">
                                          <span
                                            className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded ${statusInfo.bg} ${statusInfo.color}`}
                                          >
                                            <StatusIcon size={12} />
                                            {statusInfo.text}
                                          </span>
                                        </td>
                                        <td className="px-3 py-2 text-right text-xs text-slate-400 dark:text-slate-500">
                                          {place.time
                                            ? new Date(place.time).toLocaleString()
                                            : "-"}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Info Box */}
          <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Navigation className="text-blue-600 dark:text-blue-400 mt-0.5" size={20} />
              <div>
                <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300">
                  Navigation Points from Robot&apos;s Local Database
                </h3>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                  These points are read directly from the robot&apos;s OrionStar LevelDB map database.
                  Click &quot;Places&quot; on any map to see its navigation points. Only points with
                  &quot;Accessible&quot; status can be used as destinations in tours and navigation commands.
                </p>
                <p className="text-xs text-blue-500 dark:text-blue-500 mt-2">
                  Maps found: {maps.length}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
