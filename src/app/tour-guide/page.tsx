"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Map,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronLeft,
  Upload,
  Volume2,
  MapPin,
  Navigation,
  Play,
  Pause,
  Settings,
  Clock,
  Image as ImageIcon,
  FileText,
  Check,
  X,
  GripVertical,
  Copy,
  MoreVertical,
  Radio,
  Mic,
  MessageSquare,
  Route,
  Layers,
  Target,
  Loader2,
  AlertCircle,
  RefreshCw,
  Film,
  Music,
  Images,
} from "lucide-react";
import {
  getRobotSystemMaps,
  getRobotMapPlaces,
  getCurrentRobotMap,
  getTourRoutes,
  getGuideRoutes,
  createTourRoute,
  updateTourRoute as updateTourRouteApi,
  deleteTourRoute as deleteTourRouteApi,
  getRobotApiUrl,
  startTourRoute,
  stopTourRoute,
  getTourStatus,
  createGuideRoute,
  updateGuideRoute,
  deleteGuideRoute,
  uploadGuideRouteMedia,
} from "@/lib/robotApi";
import type { RobotSystemMap, MapPlace, TourRouteData, GuideRouteConfig, GuideRouteEntry } from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";

// ─── Types ───────────────────────────────────────────────────────────────────

type RouteStop = {
  id: string;
  name: string;
  mapPosition: string;
  coordinates?: { x: number; y: number };
  prologueText: string;
  crossTalkEnabled: boolean;
  crossTalkText: string;
  broadcastContent: string;
  dwellTime: number;
  order: number;
  // Multimedia fields for native module_guide sync
  mediaType: "tts" | "video" | "image";
  videoUrl: string;
  videoLoop?: boolean;
  musicTrack: string;
  imageList: string[];
};

type TourRoute = TourRouteData;

type RobotMapWithPlaces = RobotSystemMap & {
  places: MapPlace[];
};

function getTransitionWordText(content: unknown[]): string {
  if (!Array.isArray(content)) return "";
  return content
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "text" in item && typeof item.text === "string") {
        return item.text;
      }
      return "";
    })
    .filter(Boolean)
    .join(" ");
}

function mapGuideRouteToTourRoute(route: GuideRouteEntry): TourRoute {
  const config = route.data;
  const startPoint = config.tour_config?.start_point;
  const mapExplanation = startPoint?.map_explanation;
  const lineIntro = startPoint?.line_intro;
  const points = config.tour_config?.points || [];

  return {
    id: `route_${config.tour_id}`,
    name: lineIntro?.name || `Route ${config.tour_id}`,
    alias: lineIntro?.similar_name?.[0] || "",
    description: lineIntro?.content || "",
    imageUrl: "",
    estimatedTime: config.duration || 5,
    mapId: mapExplanation?.map_id || "",
    mapName: mapExplanation?.map_name || "",
    stops: points.map((point, index) => {
      const primaryBroadcast = point.broadcast?.[0];
      const primaryText = primaryBroadcast?.text?.[0];
      const mediaType =
        primaryBroadcast?.type === "video"
          ? "video"
          : primaryBroadcast?.type === "pic"
            ? "image"
            : "tts";

      return {
        id: `${config.tour_id}_stop_${index + 1}`,
        name: primaryBroadcast?.title || point.point_name || `Stop ${index + 1}`,
        mapPosition: point.point_name || mapExplanation?.point_list?.[index] || `Point ${index + 1}`,
        prologueText: getTransitionWordText(point.transition_word?.content || []),
        crossTalkEnabled: !!point.cross_talk?.enabled,
        crossTalkText: "",
        broadcastContent: primaryText?.tts_text || "",
        dwellTime: point.wait_in_place?.wait_time || 0,
        order: index,
        mediaType,
        videoUrl: mediaType === "video" ? primaryBroadcast?.action || "" : "",
        musicTrack: primaryText?.tts_track || "",
        imageList: mediaType === "image" ? primaryBroadcast?.pic?.pic_list || [] : [],
      };
    }),
    soundSettings: {
      backgroundMusic: points.some((point) => !!point.broadcast?.[0]?.text?.[0]?.tts_track),
      musicVolume: 50,
      voiceVolume: Math.max(0, Math.min(100, (config.sound?.tutorialsVolume || 8) * 10)),
    },
    explanationMode: "auto",
    published: true,
    updatedAt:
      typeof config.timestamp === "number"
        ? config.timestamp
        : Date.parse(String(config.timestamp)) || Date.now(),
  };
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function TourGuidePage() {
  const [routes, setRoutes] = useState<TourRoute[]>(() => getCached<TourRoute[]>("tour_routes") || []);
  const [maps, setMaps] = useState<RobotMapWithPlaces[]>(() => getCached<RobotMapWithPlaces[]>("tour_maps") || []);
  const hasCachedData = useRef(!!(getCached("tour_routes") && getCached("tour_maps")));
  const [loading, setLoading] = useState(!hasCachedData.current);
  const [error, setError] = useState<string | null>(null);

  const [view, setView] = useState<"list" | "create" | "edit">("list");
  const [currentRoute, setCurrentRoute] = useState<TourRoute | null>(null);
  const [wizardStep, setWizardStep] = useState(1);
  const [currentMapId, setCurrentMapId] = useState<string | null>(null);
  const [tourStatus, setTourStatus] = useState<{
    running: boolean;
    routeId: string | null;
    routeName: string | null;
    currentStop: number;
    totalStops: number;
    currentStopName?: string;
  } | null>(null);

  const refreshTourStatus = useCallback(async () => {
    try {
      const status = await getTourStatus();
      setTourStatus(status);
    } catch {
      setTourStatus(null);
    }
  }, []);

  const handleStartTour = async (routeId: string) => {
    try {
      await startTourRoute(routeId);
    } catch (e: any) {
      // If it's a timeout, the robot likely received the command — check status instead of showing error
      const isTimeout = String(e?.message || "").includes("timeout");
      if (!isTimeout) {
        alert("Error starting tour: " + (e.message || "Unknown"));
      }
    }
    // Always check status — the robot may have started even if we timed out
    refreshTourStatus();
  };

  const handleStopTour = async () => {
    try {
      await stopTourRoute();
    } catch (e: any) {
      const isTimeout = String(e?.message || "").includes("timeout");
      if (!isTimeout) {
        alert("Error stopping tour: " + (e.message || "Unknown"));
      }
    }
    setTourStatus(null);
    refreshTourStatus();
  };

  const loadData = useCallback(async () => {
    // Only show full loading spinner when there's no cached data
    if (!hasCachedData.current) {
      setLoading(true);
    }
    setError(null);
    try {
      // Load routes, maps, current map, and native guide routes in parallel.
      // If custom tour-routes is empty, bootstrap from native AgentOS guide-routes.
      const [routesData, guideRoutesData, mapsData, currentMap] = await Promise.all([
        getTourRoutes().catch(() => null),
        getGuideRoutes().catch(() => null),
        getRobotSystemMaps().catch(() => null),
        getCurrentRobotMap().catch(() => ({ mapId: null, mapName: null })),
      ]);
      if (currentMap.mapId) {
        setCurrentMapId(currentMap.mapId);
      }
      refreshTourStatus();

      let effectiveRoutes = routesData;
      if (routesData !== null && routesData.length === 0 && guideRoutesData?.routes?.length) {
        const nativeRoutes = guideRoutesData.routes.map(mapGuideRouteToTourRoute);
        const importResults = await Promise.allSettled(
          nativeRoutes.map((route) => createTourRoute(route))
        );
        const importedAny = importResults.some((result) => result.status === "fulfilled");
        effectiveRoutes = importedAny
          ? await getTourRoutes().catch(() => nativeRoutes)
          : nativeRoutes;
      }

      // Only update state if we got real data (not null from catch)
      if (effectiveRoutes !== null) {
        // Deduplicate routes by id (prevents React key warnings)
        const seenIds = new Set<string>();
        const uniqueRoutes = effectiveRoutes.filter((r) => {
          if (seenIds.has(r.id)) return false;
          seenIds.add(r.id);
          return true;
        });
        setRoutes(uniqueRoutes);
        setCached("tour_routes", uniqueRoutes);
      }

      if (mapsData !== null) {
        // Load places for each map
        const mapsWithPlaces: RobotMapWithPlaces[] = await Promise.all(
          mapsData.maps.map(async (m) => {
            try {
              const placesData = await getRobotMapPlaces(m.id);
              return { ...m, places: placesData.places.filter((p) => p.status === 0) };
            } catch {
              return { ...m, places: [] };
            }
          })
        );
        setMaps(mapsWithPlaces);
        setCached("tour_maps", mapsWithPlaces);
      }

      if (routesData !== null || mapsData !== null) {
        hasCachedData.current = true;
      }
    } catch (e: any) {
      // Only show error if we have no cached data to fall back on
      if (!hasCachedData.current) {
        setError(e.message || "Failed to connect to robot");
      }
    } finally {
      setLoading(false);
    }
  }, [refreshTourStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll tour status while a tour is running
  useEffect(() => {
    if (!tourStatus?.running) return;
    const interval = setInterval(refreshTourStatus, 5000);
    return () => clearInterval(interval);
  }, [tourStatus?.running, refreshTourStatus]);

  // Filter routes that belong to the current robot map (or have no map assigned)
  const filteredRoutes = currentMapId
    ? routes.filter((r) => !r.mapId || r.mapId === currentMapId || r.mapName === currentMapId)
    : routes;
  const publishedRoutes = filteredRoutes.filter((r) => r.published);
  const unpublishedRoutes = filteredRoutes.filter((r) => !r.published);

  const handleCreateNew = () => {
    setCurrentRoute({
      id: `route_${Date.now()}`,
      name: "",
      alias: "",
      description: "",
      imageUrl: "",
      estimatedTime: 10,
      mapId: "",
      mapName: "",
      stops: [],
      soundSettings: {
        backgroundMusic: false,
        musicVolume: 50,
        voiceVolume: 80,
      },
      explanationMode: "auto",
      published: false,
    });
    setWizardStep(1);
    setView("create");
  };

  const handleEdit = (route: TourRoute) => {
    setCurrentRoute({ ...route });
    setWizardStep(1);
    setView("edit");
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this route? This will also delete all uploaded media files (videos, music, images) from the robot.")) {
      await deleteTourRouteApi(id);
      // Also delete the native module_guide folder to clean up media files
      const tourIdNumeric = id.replace(/\D/g, "") || "";
      if (tourIdNumeric) {
        try {
          await deleteGuideRoute(tourIdNumeric);
        } catch {
          // Native guide route may not exist yet, that's fine
        }
      }
      loadData();
    }
  };

  const handleTogglePublish = async (route: TourRoute) => {
    await updateTourRouteApi(route.id, { published: !route.published });
    loadData();
  };

  const handleSaveRoute = async () => {
    if (!currentRoute) return;
    try {
      // 1. Save to our custom tour-routes system
      if (view === "edit") {
        await updateTourRouteApi(currentRoute.id, currentRoute);
      } else {
        await createTourRoute(currentRoute);
      }

      // 2. Also sync to native module_guide (OrionBase) for XiaoBao compatibility
      try {
        await syncToNativeGuide(currentRoute);
      } catch (guideErr) {
        console.warn("Could not sync to native guide (non-fatal):", guideErr);
      }

      setView("list");
      setCurrentRoute(null);
      loadData();
    } catch (e: any) {
      alert("Error saving route: " + (e.message || "Unknown error"));
    }
  };

  /** Converts our TourRoute format to native module_guide JSON and writes it to the robot */
  const syncToNativeGuide = async (route: TourRoute) => {
    const tourId = route.id.replace(/\D/g, "") || String(Date.now());
    const selectedMap = maps.find((m) => m.id === route.mapId);

    const guideConfig: GuideRouteConfig = {
      tour_id: tourId,
      duration: route.estimatedTime || 5,
      timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
      version: "1.0",
      tour_config: {
        start_point: {
          line_intro: {
            name: route.name,
            similar_name: route.alias ? [route.alias] : [],
            is_hot: false,
            content: route.description || route.name,
            cover: "",
            lang: "es_MX",
          },
          prologue: [{ enabled: false }],
          route_config: {
            start_expostor_point: "first",
            lead_tips_enabled: true,
            give_way_prompt: "Con permiso, nos dirigimos a la siguiente ubicación.",
          },
          map_explanation: {
            map_id: route.mapId || "",
            map_name: route.mapName || "",
            point_list: route.stops.map((s) => s.mapPosition),
          },
        },
        points: route.stops.map((stop) => {
          const imgs = stop.imageList || [];
          return {
            point_name: stop.mapPosition,
            mapName: route.mapName || "",
            cross_talk: { enabled: stop.crossTalkEnabled, broadcast: [] as unknown[] },
            broadcast: [
              {
                sn: 1,
                type: (stop.mediaType || "tts") === "video" ? "video" : (stop.mediaType || "tts") === "image" ? "pic" : "letter",
                title: stop.name,
                text: [
                  {
                    tts_text: stop.broadcastContent || "",
                    tts_url: "",
                    tts_track: stop.musicTrack || "",
                    action: (stop.mediaType || "tts") === "video" ? "play_video" : (stop.mediaType || "tts") === "image" ? "play_pic" : "play_tts",
                  },
                ],
                action: stop.videoUrl || "",
                standby: "",
                autoplay: true,
                finish: true,
                isFinish: false,
                need_question: false,
                question: [] as unknown[],
                pic: {
                  need_loop: true,
                  cover: imgs.length > 0 ? imgs[0] : "module_public/module_guide/mini_tob_bg_smile.png",
                  pic_list: imgs.length > 0 ? imgs : ["module_public/module_guide/mini_tob_bg_smile.png"],
                },
              },
            ],
            free_ask: { enabled: false, question: [] as unknown[], finish: "new_add" },
            transition_word: { enabled: !!stop.prologueText, wait_time: 0, content: stop.prologueText ? [{ text: stop.prologueText }] as unknown[] : [] as unknown[], finish: false },
            wait_in_place: { wait_time: stop.dwellTime, wait_time_m: Math.floor(stop.dwellTime / 60), wait_time_s: stop.dwellTime % 60, enabled: stop.dwellTime > 0, content: [] as unknown[] },
          };
        }),
        end_point: {
          thanks_word: [],
          return_point: {
            point_name: selectedMap?.places?.[0]?.name || route.stops[0]?.mapPosition || "",
            tts_text: "",
            tts_url: "",
            tts_track: "",
          },
        },
      },
      sound: {
        speed: 6,
        soundType: "es-mx-wavenet-a",
        soundVal: "MX-Female",
        tutorialsVolume: Math.round((route.soundSettings.voiceVolume / 100) * 10),
      },
    };

    try {
      await updateGuideRoute(tourId, guideConfig);
    } catch {
      await createGuideRoute(guideConfig);
    }
    console.log("Synced to native module_guide:", tourId);
  };

  // ─── Loading / Error ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-pink-600 mr-3" size={24} />
        <span className="text-slate-500">Loading tour routes and maps from robot...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <AlertCircle className="mx-auto text-red-500 mb-3" size={32} />
          <h3 className="text-lg font-medium text-red-800 dark:text-red-300">Connection Error</h3>
          <p className="text-sm text-red-600 mt-1">{error}</p>
          <p className="text-xs text-red-500 mt-2">Robot URL: {getRobotApiUrl()}</p>
          <button
            onClick={loadData}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700 inline-flex items-center gap-2"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  // ─── List View ─────────────────────────────────────────────────────────────

  if (view === "list") {
    return (
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Route className="text-pink-600" size={24} />
            <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">AOS Tour Guide</h1>
            <span className="text-sm text-slate-500 dark:text-slate-400">{filteredRoutes.length} routes</span>
            {currentMapId && (
              <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/30">
                <Map size={10} /> Map: {currentMapId}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-3 py-2 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-md text-sm hover:bg-slate-200 dark:hover:bg-slate-600"
            >
              <RefreshCw size={14} />
            </button>
            <button
              onClick={handleCreateNew}
              className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
            >
              <Plus size={16} /> Create Route
            </button>
          </div>
        </div>

        {/* Tour Running Banner */}
        {tourStatus?.running && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                <div>
                  <p className="text-sm font-semibold text-green-800 dark:text-green-200">
                    Tour en ejecución: {tourStatus.routeName}
                  </p>
                  <p className="text-xs text-green-600 dark:text-green-400">
                    Parada {tourStatus.currentStop + 1} de {tourStatus.totalStops}
                    {tourStatus.currentStopName && ` — ${tourStatus.currentStopName}`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleStopTour}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
              >
                <Pause size={14} /> Detener Tour
              </button>
            </div>
          </div>
        )}

        {/* Published Routes */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Eye size={18} className="text-green-600" />
            <h2 className="text-lg font-medium text-slate-700 dark:text-slate-200">Published Single-Layer Routes</h2>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
              {publishedRoutes.length}
            </span>
          </div>
          {publishedRoutes.length === 0 ? (
            <div className="glass-panel border-dashed rounded-lg p-8 text-center text-slate-500 dark:text-slate-400">
              No published routes yet. Create and publish a route to see it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {publishedRoutes.map((route) => (
                <RouteCard
                  key={route.id}
                  route={route}
                  robotApiUrl={getRobotApiUrl()}
                  isRunning={tourStatus?.running === true && tourStatus?.routeId === route.id}
                  onEdit={() => handleEdit(route)}
                  onDelete={() => handleDelete(route.id)}
                  onTogglePublish={() => handleTogglePublish(route)}
                  onStartTour={() => handleStartTour(route.id)}
                  onStopTour={handleStopTour}
                />
              ))}
            </div>
          )}
        </div>

        {/* Unpublished Routes */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Pencil size={18} className="text-slate-400" />
            <h2 className="text-lg font-medium text-slate-700 dark:text-slate-200">Unpublished Routes</h2>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              {unpublishedRoutes.length}
            </span>
          </div>
          {unpublishedRoutes.length === 0 ? (
            <div className="glass-panel border-dashed rounded-lg p-8 text-center text-slate-500 dark:text-slate-400">
              No draft routes. Click &quot;Create Route&quot; to get started.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {unpublishedRoutes.map((route) => (
                <RouteCard
                  key={route.id}
                  route={route}
                  robotApiUrl={getRobotApiUrl()}
                  isRunning={tourStatus?.running === true && tourStatus?.routeId === route.id}
                  onEdit={() => handleEdit(route)}
                  onDelete={() => handleDelete(route.id)}
                  onTogglePublish={() => handleTogglePublish(route)}
                  onStartTour={() => handleStartTour(route.id)}
                  onStopTour={handleStopTour}
                />
              ))}
            </div>
          )}
        </div>

        {/* Map Integration Note */}
        <div className="mt-8 bg-pink-50 dark:bg-pink-900/20 border border-pink-200 dark:border-pink-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Layers className="text-pink-600 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-medium text-pink-800 dark:text-pink-300">Robot Map Integration</h3>
              <p className="text-xs text-pink-600 mt-1">
                Maps and positions are read directly from the robot&apos;s &quot;Herramientas de Mapa&quot; app.
                Create and save maps on your robot first. Positions appear automatically when creating routes.
              </p>
              <p className="text-xs text-pink-500 mt-2">
                Available maps: {maps.length > 0 ? maps.map((m) => `${m.name} (${m.places.length} points)`).join(", ") : "None — make sure robot is connected"}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Create/Edit View (Wizard) ─────────────────────────────────────────────

  return (
    <div className="max-w-5xl">
      {/* Wizard Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setView("list");
              setCurrentRoute(null);
            }}
            className="text-slate-500 hover:text-slate-700"
          >
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
            {view === "create" ? "Create New Route" : `Edit: ${currentRoute?.name || "Route"}`}
          </h1>
        </div>
      </div>

      {/* Wizard Steps Indicator */}
      <div className="flex items-center gap-4 mb-8">
        {[
          { step: 1, title: "Route Introduction", icon: FileText },
          { step: 2, title: "Map & Explanation Points", icon: Map },
          { step: 3, title: "Edit Route Content", icon: MessageSquare },
        ].map(({ step, title, icon: Icon }) => (
          <div
            key={step}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer transition-colors ${
              wizardStep === step
                ? "bg-pink-600 text-white"
                : wizardStep > step
                ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
            }`}
            onClick={() => setWizardStep(step)}
          >
            <Icon size={18} />
            <span className="text-sm font-medium">
              Step {step}: {title}
            </span>
            {wizardStep > step && <Check size={16} />}
          </div>
        ))}
      </div>

      {/* Wizard Content */}
      <div className="glass-panel rounded-xl p-6">
        {wizardStep === 1 && currentRoute && (
          <Step1RouteIntroduction route={currentRoute} setRoute={setCurrentRoute} />
        )}
        {wizardStep === 2 && currentRoute && (
          <Step2MapExplanationPoints
            route={currentRoute}
            setRoute={setCurrentRoute}
            maps={maps}
          />
        )}
        {wizardStep === 3 && currentRoute && (
          <Step3EditRouteContent route={currentRoute} setRoute={setCurrentRoute} routeId={currentRoute.id} />
        )}
      </div>

      {/* Wizard Navigation */}
      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setWizardStep(Math.max(1, wizardStep - 1))}
          disabled={wizardStep === 1}
          className="flex items-center gap-1 px-4 py-2 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={16} /> Previous
        </button>
        <div className="flex items-center gap-2">
          {wizardStep < 3 ? (
            <button
              onClick={() => setWizardStep(Math.min(3, wizardStep + 1))}
              className="flex items-center gap-1 px-4 py-2 bg-pink-600 text-white rounded-md hover:bg-pink-700"
            >
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSaveRoute}
              className="flex items-center gap-1 px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              <Check size={16} /> Save Route
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Route Card Component ────────────────────────────────────────────────────

function RouteCard({
  route,
  robotApiUrl,
  isRunning,
  onEdit,
  onDelete,
  onTogglePublish,
  onStartTour,
  onStopTour,
}: {
  route: TourRoute;
  robotApiUrl: string;
  isRunning?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
  onStartTour?: () => void;
  onStopTour?: () => void;
}) {
  const mapImageUrl = route.mapId ? `${robotApiUrl}/api/robot-maps/${route.mapId}/image` : null;

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Image / Map preview */}
      <div className="h-32 bg-gradient-to-br from-pink-100 to-pink-200 dark:from-pink-900/30 dark:to-pink-800/30 relative">
        {mapImageUrl ? (
          <img src={mapImageUrl} alt={route.name} className="w-full h-full object-cover opacity-30" />
        ) : null}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin size={32} className="mx-auto text-pink-500 mb-1" />
            <span className="text-xs font-medium text-pink-700 dark:text-pink-300">
              {route.stops?.length || 0} stops
            </span>
          </div>
        </div>
        <div className="absolute top-2 left-2">
          <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">Single-Layer</span>
        </div>
        <div className="absolute top-2 right-2">
          <span
            className={`text-xs px-2 py-0.5 rounded ${
              route.published ? "bg-green-500 text-white" : "bg-slate-500 text-white"
            }`}
          >
            {route.published ? "Published" : "Draft"}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 truncate">{route.name || "Untitled Route"}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{route.mapName || "No map selected"}</p>

        <div className="flex items-center gap-4 mt-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <Clock size={12} /> {route.estimatedTime} min
          </span>
          <span className="flex items-center gap-1">
            <MapPin size={12} /> {route.stops?.length || 0} stops
          </span>
          <span className="flex items-center gap-1">
            <Map size={12} /> {route.mapName || "—"}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
          {isRunning ? (
            <button
              onClick={onStopTour}
              className="flex items-center gap-1 px-3 py-1.5 text-xs text-white bg-red-600 rounded hover:bg-red-700"
            >
              <Pause size={12} /> Stop
            </button>
          ) : (
            <button
              onClick={onStartTour}
              className="flex items-center gap-1 px-3 py-1.5 text-xs text-white bg-green-600 rounded hover:bg-green-700"
            >
              <Play size={12} /> Start
            </button>
          )}
          <button
            onClick={onEdit}
            className="flex items-center gap-1 px-3 py-1.5 text-xs text-pink-600 bg-pink-50 rounded hover:bg-pink-100"
          >
            <Pencil size={12} /> Edit
          </button>
          <button
            onClick={onTogglePublish}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded ${
              route.published
                ? "text-orange-600 bg-orange-50 hover:bg-orange-100"
                : "text-green-600 bg-green-50 hover:bg-green-100"
            }`}
          >
            {route.published ? <EyeOff size={12} /> : <Eye size={12} />}
            {route.published ? "Unpublish" : "Publish"}
          </button>
          <button
            onClick={onDelete}
            className="flex items-center gap-1 px-3 py-1.5 text-xs text-red-600 bg-red-50 rounded hover:bg-red-100 ml-auto"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Step 1: Route Introduction ──────────────────────────────────────────────

function Step1RouteIntroduction({
  route,
  setRoute,
}: {
  route: TourRoute;
  setRoute: (r: TourRoute) => void;
}) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2">
        <FileText size={20} className="text-pink-600 dark:text-pink-400" />
        Route Introduction
      </h2>

      <div className="grid grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Route Name *</label>
            <input
              type="text"
              value={route.name}
              onChange={(e) => setRoute({ ...route, name: e.target.value })}
              placeholder="e.g. GNC Store Tour"
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Route Alias</label>
            <input
              type="text"
              value={route.alias}
              onChange={(e) => setRoute({ ...route, alias: e.target.value })}
              placeholder="e.g. Main Store Tour"
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
              Estimated Time (minutes)
            </label>
            <input
              type="number"
              value={route.estimatedTime}
              onChange={(e) => setRoute({ ...route, estimatedTime: parseInt(e.target.value) || 0 })}
              min={1}
              max={120}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Introduction Text</label>
            <textarea
              value={route.description}
              onChange={(e) => setRoute({ ...route, description: e.target.value })}
              rows={4}
              placeholder="Describe what this tour is about..."
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Route Image</label>
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-6 text-center hover:border-pink-400 transition-colors cursor-pointer">
              {route.imageUrl ? (
                <div className="relative">
                  <img
                    src={route.imageUrl}
                    alt="Route"
                    className="max-h-40 mx-auto rounded-lg"
                  />
                  <button
                    onClick={() => setRoute({ ...route, imageUrl: "" })}
                    className="absolute top-0 right-0 p-1 bg-red-500 text-white rounded-full"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <>
                  <Upload size={40} className="mx-auto text-slate-400 mb-2" />
                  <p className="text-sm text-slate-500">Click to upload or drag and drop</p>
                  <p className="text-xs text-slate-400 mt-1">PNG, JPG up to 5MB</p>
                </>
              )}
            </div>
            <input
              type="text"
              value={route.imageUrl}
              onChange={(e) => setRoute({ ...route, imageUrl: e.target.value })}
              placeholder="Or paste image URL..."
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md mt-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Sound Settings */}
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
              <Volume2 size={16} /> Sound Settings
            </h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={route.soundSettings.backgroundMusic}
                  onChange={(e) =>
                    setRoute({
                      ...route,
                      soundSettings: { ...route.soundSettings, backgroundMusic: e.target.checked },
                    })
                  }
                  className="rounded"
                />
                <span className="text-sm text-slate-600 dark:text-slate-300">Enable background music</span>
              </label>
              <div>
                <label className="text-xs text-slate-500">Voice Volume: {route.soundSettings.voiceVolume}%</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={route.soundSettings.voiceVolume}
                  onChange={(e) =>
                    setRoute({
                      ...route,
                      soundSettings: { ...route.soundSettings, voiceVolume: parseInt(e.target.value) },
                    })
                  }
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step 2: Map & Explanation Points ────────────────────────────────────────

function Step2MapExplanationPoints({
  route,
  setRoute,
  maps,
}: {
  route: TourRoute;
  setRoute: (r: TourRoute) => void;
  maps: RobotMapWithPlaces[];
}) {
  const selectedMap = maps.find((m) => m.id === route.mapId);

  const handleSelectMap = (mapId: string) => {
    const map = maps.find((m) => m.id === mapId);
    setRoute({
      ...route,
      mapId,
      mapName: map?.name || "",
      stops: [],
    });
  };

  const handleAddPosition = (place: MapPlace) => {
    const newStop: RouteStop = {
      id: `stop_${Date.now()}`,
      name: place.name,
      mapPosition: place.name,
      coordinates: { x: place.x, y: place.y },
      prologueText: "",
      crossTalkEnabled: false,
      crossTalkText: "",
      broadcastContent: `Bienvenido a ${place.name}`,
      dwellTime: 10,
      order: route.stops.length,
      mediaType: "tts",
      videoUrl: "",
      musicTrack: "",
      imageList: [],
    };
    setRoute({ ...route, stops: [...route.stops, newStop] });
  };

  const handleRemoveStop = (stopId: string) => {
    setRoute({
      ...route,
      stops: route.stops.filter((s) => s.id !== stopId),
    });
  };

  const handleGenerateRoute = () => {
    if (!selectedMap) return;
    const newStops: RouteStop[] = selectedMap.places.map((place: MapPlace, idx: number) => ({
      id: `stop_${Date.now()}_${idx}`,
      name: place.name,
      mapPosition: place.name,
      coordinates: { x: place.x, y: place.y },
      prologueText: "",
      crossTalkEnabled: false,
      crossTalkText: "",
      broadcastContent: `Bienvenido a ${place.name}`,
      dwellTime: 10,
      order: idx,
      mediaType: "tts" as const,
      videoUrl: "",
      musicTrack: "",
      imageList: [],
    }));
    setRoute({ ...route, stops: newStops });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2">
        <Map size={20} className="text-pink-600 dark:text-pink-400" />
        Map & Explanation Points
      </h2>

      <div className="grid grid-cols-2 gap-6">
        {/* Left: Map Selection */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Select Map *</label>
            {maps.length === 0 ? (
              <div className="p-4 border border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-center">
                <Layers size={24} className="mx-auto text-slate-400 mb-2" />
                <p className="text-sm text-slate-500">No maps found on robot</p>
                <p className="text-xs text-slate-400 mt-1">Create maps using the robot&apos;s map tool first</p>
              </div>
            ) : (
              <div className="space-y-2">
                {maps.map((map) => (
                  <div
                    key={map.id}
                    onClick={() => handleSelectMap(map.id)}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      route.mapId === map.id
                        ? "border-pink-500 bg-pink-50 dark:bg-pink-900/20"
                        : "border-slate-200 dark:border-slate-600 hover:border-pink-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {map.hasImage ? (
                        <img
                          src={`${getRobotApiUrl()}/api/robot-maps/${map.id}/image`}
                          alt={map.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-pink-100 dark:bg-pink-900/30 rounded-lg flex items-center justify-center">
                          <Layers size={24} className="text-pink-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-slate-800 dark:text-slate-100">{map.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{map.places.length} positions available</p>
                      </div>
                      {route.mapId === map.id && <Check size={20} className="text-pink-600" />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Explanation Mode */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Explanation Mode</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "auto", label: "Auto", icon: Play, desc: "Robot explains automatically" },
                { value: "manual", label: "Manual", icon: Mic, desc: "Triggered by voice command" },
                { value: "sensor", label: "Sensor", icon: Radio, desc: "Triggered by proximity" },
              ].map(({ value, label, icon: Icon, desc }) => (
                <div
                  key={value}
                  onClick={() => setRoute({ ...route, explanationMode: value as any })}
                  className={`p-3 border rounded-lg cursor-pointer text-center transition-all ${
                    route.explanationMode === value
                      ? "border-pink-500 bg-pink-50 dark:bg-pink-900/20"
                      : "border-slate-200 dark:border-slate-600 hover:border-pink-300"
                  }`}
                >
                  <Icon size={20} className="mx-auto mb-1 text-pink-600" />
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Available Positions & Route */}
        <div className="space-y-4">
          {selectedMap && (
            <>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Positions on &quot;{selectedMap.name}&quot;
                </label>
                <button
                  onClick={handleGenerateRoute}
                  className="text-xs text-pink-600 hover:underline flex items-center gap-1"
                >
                  <Navigation size={12} /> Add All Points
                </button>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3 max-h-48 overflow-y-auto">
                {selectedMap.places.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No positions saved on this map</p>
                ) : (
                  selectedMap.places.map((place: MapPlace) => {
                    const isAdded = route.stops.some((s) => s.mapPosition === place.name);
                    return (
                      <div
                        key={place.id}
                        className={`flex items-center justify-between p-2 rounded mb-1 ${
                          isAdded ? "bg-green-50 dark:bg-green-900/20" : "hover:bg-slate-100 dark:hover:bg-slate-600"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Target size={14} className={isAdded ? "text-green-500" : "text-slate-400"} />
                          <span className="text-sm text-slate-700 dark:text-slate-200">{place.name}</span>
                          <span className="text-xs text-slate-400">
                            ({place.x.toFixed(1)}, {place.y.toFixed(1)})
                          </span>
                        </div>
                        {isAdded ? (
                          <Check size={14} className="text-green-600" />
                        ) : (
                          <button
                            onClick={() => handleAddPosition(place)}
                            className="text-xs px-2 py-1 text-pink-600 bg-pink-50 rounded hover:bg-pink-100"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* Route Preview */}
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2 block">
              Route Stops ({route.stops.length})
            </label>
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 min-h-32">
              {route.stops.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  {selectedMap ? "Select positions from the map to build your route" : "Select a map first"}
                </p>
              ) : (
                <div className="space-y-2">
                  {route.stops.map((stop, idx) => (
                    <div
                      key={stop.id}
                      className="flex items-center gap-2 p-2 bg-pink-50 dark:bg-pink-900/20 rounded-lg"
                    >
                      <div className="w-6 h-6 rounded-full bg-pink-600 text-white text-xs flex items-center justify-center font-bold">
                        {idx + 1}
                      </div>
                      <span className="text-sm flex-1 text-slate-700 dark:text-slate-200">{stop.name}</span>
                      <button
                        onClick={() => handleRemoveStop(stop.id)}
                        className="text-red-400 hover:text-red-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step 3: Edit Route Content ──────────────────────────────────────────────

function Step3EditRouteContent({
  route,
  setRoute,
  routeId,
}: {
  route: TourRoute;
  setRoute: (r: TourRoute) => void;
  routeId: string;
}) {
  const [selectedStop, setSelectedStop] = useState<string | null>(
    route.stops.length > 0 ? route.stops[0].id : null
  );
  const [uploading, setUploading] = useState<string | null>(null); // "video" | "image" | "music" | null
  const [uploadProgress, setUploadProgress] = useState(0);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);

  const currentStop = route.stops.find((s) => s.id === selectedStop);

  const handleUpdateStop = (updates: Partial<RouteStop>) => {
    if (!selectedStop) return;
    setRoute({
      ...route,
      stops: route.stops.map((s) =>
        s.id === selectedStop ? { ...s, ...updates } : s
      ),
    });
  };

  const tourIdNumeric = routeId.replace(/\D/g, "") || String(Date.now());

  const handleFileUpload = async (file: File, type: "video" | "image" | "music") => {
    setUploading(type);
    setUploadProgress(0);
    try {
      const result = await uploadGuideRouteMedia(tourIdNumeric, file, (pct) => {
        setUploadProgress(pct);
      });
      const filePath = result.filename;
      if (type === "video") {
        handleUpdateStop({ videoUrl: filePath });
      } else if (type === "music") {
        handleUpdateStop({ musicTrack: filePath });
      } else if (type === "image") {
        const currentImages = route.stops.find((s) => s.id === selectedStop)?.imageList || [];
        handleUpdateStop({ imageList: [...currentImages, filePath] });
      }
    } catch (e: any) {
      alert(`Error uploading ${type}: ${e.message || "Unknown error"}`);
    } finally {
      setUploading(null);
      setUploadProgress(0);
    }
  };

  if (route.stops.length === 0) {
    return (
      <div className="text-center py-12">
        <MapPin size={48} className="mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300">No Stops Added</h3>
        <p className="text-sm text-slate-400 mt-2">
          Go back to Step 2 and add positions to your route
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2">
        <MessageSquare size={20} className="text-pink-600 dark:text-pink-400" />
        Edit Route Content
      </h2>

      <div className="grid grid-cols-3 gap-6">
        {/* Left: Stop List */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Route Stops</label>
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-2 space-y-1">
            {route.stops.map((stop, idx) => (
              <div
                key={stop.id}
                onClick={() => setSelectedStop(stop.id)}
                className={`flex items-center gap-2 p-3 rounded-lg cursor-pointer transition-all ${
                  selectedStop === stop.id
                    ? "bg-pink-600 text-white"
                    : "bg-white dark:bg-slate-800 hover:bg-pink-50 dark:hover:bg-pink-900/20"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    selectedStop === stop.id ? "bg-white text-pink-600" : "bg-pink-100 text-pink-600"
                  }`}
                >
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{stop.name}</p>
                  <p
                    className={`text-xs truncate ${
                      selectedStop === stop.id ? "text-pink-100" : "text-slate-500"
                    }`}
                  >
                    {stop.broadcastContent || "No content"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Stop Content Editor */}
        <div className="col-span-2 space-y-4">
          {currentStop && (
            <>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
                <MapPin size={18} className="text-pink-600 dark:text-pink-400" />
                <h3 className="font-medium text-slate-800 dark:text-slate-100">{currentStop.name}</h3>
                <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                  {currentStop.mapPosition}
                </span>
              </div>

              {/* Prologue */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Prologue Text (said before arriving)
                </label>
                <textarea
                  value={currentStop.prologueText}
                  onChange={(e) => handleUpdateStop({ prologueText: e.target.value })}
                  rows={2}
                  placeholder="e.g. We're heading to the protein section..."
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* Broadcast Content */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Broadcast Content (main explanation) *
                </label>
                <textarea
                  value={currentStop.broadcastContent}
                  onChange={(e) => handleUpdateStop({ broadcastContent: e.target.value })}
                  rows={4}
                  placeholder="e.g. Welcome to our protein section. Here you'll find..."
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* ★ Media Type Selector */}
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                  <Film size={16} className="text-purple-600" /> Media Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "tts" as const, label: "TTS Only", icon: Volume2, desc: "Robot speaks text" },
                    { value: "video" as const, label: "Video", icon: Film, desc: "Play video on screen" },
                    { value: "image" as const, label: "Images", icon: Images, desc: "Slideshow on screen" },
                  ].map(({ value, label, icon: Icon, desc }) => (
                    <div
                      key={value}
                      onClick={() => handleUpdateStop({ mediaType: value })}
                      className={`p-3 border rounded-lg cursor-pointer text-center transition-all ${
                        (currentStop.mediaType || "tts") === value
                          ? "border-purple-500 bg-purple-50 dark:bg-purple-900/30 ring-2 ring-purple-300"
                          : "border-slate-200 dark:border-slate-600 hover:border-purple-300 bg-white dark:bg-slate-800"
                      }`}
                    >
                      <Icon size={20} className="mx-auto mb-1 text-purple-600" />
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                    </div>
                  ))}
                </div>

                {/* Video — only show when media type is video */}
                {(currentStop.mediaType || "tts") === "video" && (
                  <div className="mt-3 space-y-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <Film size={12} /> Video
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={currentStop.videoUrl || ""}
                        onChange={(e) => handleUpdateStop({ videoUrl: e.target.value })}
                        placeholder="Video filename or path"
                        className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                      />
                      <button
                        onClick={() => videoInputRef.current?.click()}
                        disabled={uploading === "video"}
                        className="flex items-center gap-1.5 px-3 py-2 bg-purple-600 text-white rounded-md text-sm hover:bg-purple-700 disabled:opacity-50 whitespace-nowrap"
                      >
                        {uploading === "video" ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        {uploading === "video" ? `${uploadProgress}%` : "Upload Video"}
                      </button>
                    </div>
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, "video");
                        e.target.value = "";
                      }}
                    />
                    {currentStop.videoUrl && (
                      <p className="text-xs text-green-600 flex items-center gap-1"><Check size={12} /> {currentStop.videoUrl}</p>
                    )}
                    {/* Loop checkbox */}
                    <label className="flex items-center gap-2 mt-3">
                      <input
                        type="checkbox"
                        checked={currentStop.videoLoop !== false} // default to true if undefined
                        onChange={(e) => handleUpdateStop({ videoLoop: e.target.checked })}
                        className="rounded text-purple-600"
                      />
                      <span className="text-xs text-slate-600 dark:text-slate-300">Loop video playback</span>
                    </label>
                  </div>
                )}

                {/* Image List — only show when media type is image */}
                {(currentStop.mediaType || "tts") === "image" && (
                  <div className="mt-3 space-y-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <Images size={12} /> Images
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => imageInputRef.current?.click()}
                        disabled={uploading === "image"}
                        className="flex items-center gap-1.5 px-3 py-2 bg-purple-600 text-white rounded-md text-sm hover:bg-purple-700 disabled:opacity-50"
                      >
                        {uploading === "image" ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        {uploading === "image" ? `${uploadProgress}%` : "Upload Image"}
                      </button>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleFileUpload(f, "image");
                          e.target.value = "";
                        }}
                      />
                    </div>
                    {(currentStop.imageList || []).length > 0 && (
                      <div className="space-y-1">
                        {(currentStop.imageList || []).map((img, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-2">
                            <Images size={12} className="text-purple-500 shrink-0" />
                            <span className="flex-1 truncate text-slate-600 dark:text-slate-300 font-mono">{img}</span>
                            <button
                              onClick={() => handleUpdateStop({ imageList: (currentStop.imageList || []).filter((_, i) => i !== idx) })}
                              className="text-red-400 hover:text-red-600 shrink-0"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <textarea
                      value={(currentStop.imageList || []).join("\n")}
                      onChange={(e) =>
                        handleUpdateStop({
                          imageList: e.target.value.split("\n").filter((url) => url.trim()),
                        })
                      }
                      rows={2}
                      placeholder="Or paste image paths manually (one per line)"
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-xs bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-mono"
                    />
                  </div>
                )}
              </div>

              {/* ★ Background Music */}
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-2">
                  <Music size={16} className="text-pink-600" /> Background Music Track
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={currentStop.musicTrack || ""}
                    onChange={(e) => handleUpdateStop({ musicTrack: e.target.value })}
                    placeholder="Music filename or path"
                    className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                  />
                  <button
                    onClick={() => musicInputRef.current?.click()}
                    disabled={uploading === "music"}
                    className="flex items-center gap-1.5 px-3 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {uploading === "music" ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    {uploading === "music" ? `${uploadProgress}%` : "Upload Music"}
                  </button>
                </div>
                <input
                  ref={musicInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "music");
                    e.target.value = "";
                  }}
                />
                {currentStop.musicTrack && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><Check size={12} /> {currentStop.musicTrack}</p>
                )}
                <p className="text-xs text-slate-400 mt-1">Music plays behind the TTS narration at this stop</p>
              </div>

              {/* Cross Talk */}
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
                <label className="flex items-center gap-2 mb-3">
                  <input
                    type="checkbox"
                    checked={currentStop.crossTalkEnabled}
                    onChange={(e) => handleUpdateStop({ crossTalkEnabled: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Enable Cross Talk (Q&A interaction)</span>
                </label>
                {currentStop.crossTalkEnabled && (
                  <textarea
                    value={currentStop.crossTalkText}
                    onChange={(e) => handleUpdateStop({ crossTalkText: e.target.value })}
                    rows={2}
                    placeholder="e.g. Do you have any questions about our products?"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                  />
                )}
              </div>

              {/* Dwell Time */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Dwell Time (seconds): {currentStop.dwellTime}s
                </label>
                <input
                  type="range"
                  min={5}
                  max={600}
                  value={currentStop.dwellTime}
                  onChange={(e) => handleUpdateStop({ dwellTime: parseInt(e.target.value) })}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-slate-400">
                  <span>5s</span>
                  <span>5m</span>
                  <span>10m</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
