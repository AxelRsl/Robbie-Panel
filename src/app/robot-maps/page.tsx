"use client";

import { useState, useEffect, useRef } from "react";
import { Map, RefreshCw, Folder, Archive, AlertCircle, Wifi, WifiOff, Calendar } from "lucide-react";
import { getRobotSystemMaps, RobotSystemMap, getRobotApiUrl } from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";

export default function RobotMapsPage() {
  const [maps, setMaps] = useState<RobotSystemMap[]>(() => getCached<RobotSystemMap[]>("robot_system_maps") || []);
  const hasData = useRef(!!getCached("robot_system_maps"));
  const [loading, setLoading] = useState(!hasData.current);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(hasData.current);

  const loadMaps = async () => {
    if (!hasData.current) setLoading(true);
    setError(null);
    try {
      const result = await getRobotSystemMaps();
      setConnected(true);
      setMaps(result.maps);
      setCached("robot_system_maps", result.maps);
      hasData.current = true;
    } catch (err) {
      // Only show error if we have no data at all
      if (!hasData.current) {
        setConnected(false);
        setError(err instanceof Error ? err.message : "Error connecting to robot");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaps();
  }, []);

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Map className="text-blue-600" size={24} />
          <h1 className="text-xl font-semibold text-gray-800">Robot Maps</h1>
          <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
            connected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
          }`}>
            {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>
        <button
          onClick={loadMaps}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Connection Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-medium text-red-800">Connection Error</h3>
              <p className="text-xs text-red-600 mt-1">{error}</p>
              <p className="text-xs text-red-500 mt-2">
                Make sure the robot is connected and the Robbie app is running.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12">
          <RefreshCw size={32} className="mx-auto text-blue-600 animate-spin mb-4" />
          <p className="text-gray-500">Loading maps from robot...</p>
        </div>
      )}

      {/* Maps Grid */}
      {!loading && !error && (
        <>
          {maps.length === 0 ? (
            <div className="bg-gray-50 border border-dashed border-gray-300 rounded-lg p-12 text-center">
              <Map size={48} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-600">No Maps Found</h3>
              <p className="text-sm text-gray-400 mt-2">
                Create maps using the robot's "Herramientas de Mapa" app.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {maps.map((map) => (
                <div
                  key={map.id}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Map Preview Image */}
                  <div className="h-48 bg-gradient-to-br from-slate-700 to-slate-900 relative">
                    {map.hasImage && map.imageUrl ? (
                      <img
                        src={`${getRobotApiUrl()}${map.imageUrl}`}
                        alt={map.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Map size={48} className="text-slate-500" />
                      </div>
                    )}
                  </div>

                  {/* Map Info */}
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-800 truncate">
                      {map.name}
                    </h3>

                    {/* Features */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {map.hasZip && (
                        <span className="flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                          <Archive size={12} /> Backup
                        </span>
                      )}
                    </div>

                    {/* Last Modified */}
                    <p className="flex items-center gap-1 text-xs text-gray-400 mt-3">
                      <Calendar size={12} />
                      {new Date(map.lastModified).toLocaleDateString()} {new Date(map.lastModified).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Info Box */}
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Map className="text-blue-600 mt-0.5" size={20} />
              <div>
                <h3 className="text-sm font-medium text-blue-800">About Robot Maps</h3>
                <p className="text-xs text-blue-600 mt-1">
                  Maps are stored locally on the robot in the OrionStar system directories.
                  Use the robot's built-in "Herramientas de Mapa" app to create, edit, and manage maps.
                </p>
                <p className="text-xs text-blue-500 mt-2">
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
