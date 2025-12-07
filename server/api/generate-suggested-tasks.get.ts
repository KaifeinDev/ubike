import { getBigQueryClient } from "~~/server/utils/bigquery";
import getStationByName from "../db/queries/station/getStationByName";

interface StationPrediction {
  station: string;
  lat: number;
  lng: number;
  current_bikes: number;
  total_spaces: number;
  prediction_30min: number;
  status: string;
  updated_at: { value: string };
}

interface SuggestedTask {
  from: any;
  to: any;
  bikesToMove: number;
  distance: number;
  priority: number;
}

// Cache storage
let cachedTasks: SuggestedTask[] | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL = 60 * 1000; // 1 minute in milliseconds

// Calculate distance between two points using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Check if cache is valid
function isCacheValid(): boolean {
  const now = Date.now();
  return cachedTasks !== null && (now - cacheTimestamp) < CACHE_TTL;
}

export default defineEventHandler(async (event) => {
  try {
    // Check if we have valid cached data
    if (isCacheValid()) {
      console.log("Returning cached suggested tasks");
      return cachedTasks;
    }

    console.log("Generating new suggested tasks...");

    // Fetch predictions from BigQuery
    const bq = getBigQueryClient();
    const query = `
      SELECT 
        station,
        lat,
        lng,
        current_bikes,
        total_spaces,
        prediction_30min,
        status,
        updated_at
      FROM \`datasciencefinal-479211.ubike_data.latest_dashboard_cache\`
      LIMIT 100
    `;

    const [rows] = await bq.query(query) as [StationPrediction[]];

    // Filter empty and full warning stations
    const emptyStations = rows.filter(s => s.prediction_30min < 3);
    const fullStations = rows.filter(s => s.prediction_30min > s.total_spaces - 3);

    if (emptyStations.length === 0 || fullStations.length === 0) {
      // Cache empty result too
      cachedTasks = [];
      cacheTimestamp = Date.now();
      return [];
    }

    // Generate suggested tasks
    const suggestedTasks: SuggestedTask[] = [];

    for (const emptyStation of emptyStations) {
      // Find the closest full station
      let closestStation = null;
      let minDistance = Infinity;

      for (const fullStation of fullStations) {
        const distance = calculateDistance(
          emptyStation.lat,
          emptyStation.lng,
          fullStation.lat,
          fullStation.lng
        );

        if (distance < minDistance) {
          minDistance = distance;
          closestStation = fullStation;
        }
      }

      if (closestStation) {
        // Calculate bikes to move
        const emptyDeficit = 3 - emptyStation.prediction_30min; // How many bikes needed
        const fullSurplus = closestStation.prediction_30min - (closestStation.total_spaces - 3); // How many bikes excess
        const bikesToMove = Math.min(Math.ceil(emptyDeficit), Math.floor(fullSurplus), 5); // Max 5 bikes per task

        if (bikesToMove > 0) {
          // Fetch station data from database
          const fromStationDb = await getStationByName(closestStation.station);
          const toStationDb = await getStationByName(emptyStation.station);

          if (fromStationDb && toStationDb) {
            // Calculate priority (higher for closer stations and more urgent needs)
            const urgency = emptyDeficit / 3; // 0 to 1
            const proximity = 1 / (1 + minDistance); // Higher for closer stations
            const priority = urgency * 0.6 + proximity * 0.4;

            suggestedTasks.push({
              from: fromStationDb,
              to: toStationDb,
              bikesToMove,
              distance: Math.round(minDistance * 100) / 100, // Round to 2 decimals
              priority: Math.round(priority * 100) / 100,
            });
          }
        }
      }
    }

    // Sort by priority (highest first)
    suggestedTasks.sort((a, b) => b.priority - a.priority);

    // Update cache
    cachedTasks = suggestedTasks;
    cacheTimestamp = Date.now();
    console.log(`Cached ${suggestedTasks.length} suggested tasks`);

    return suggestedTasks;
  } catch (error) {
    console.error("Error generating suggested tasks:", error);
    
    // If we have cached data, return it even if expired (stale-while-revalidate pattern)
    if (cachedTasks !== null) {
      console.log("Returning stale cached data due to error");
      return cachedTasks;
    }
    
    throw createError({
      statusCode: 500,
      message: "Failed to generate suggested tasks",
    });
  }
});
