<script setup lang="ts">
import { LMap, LTileLayer, LCircleMarker, LTooltip, LPopup } from "@vue-leaflet/vue-leaflet";
import "leaflet/dist/leaflet.css";

interface StationStatus {
  station: string;
  area: string; 
  lat: number;
  lng: number;
  current_bikes: number;
  total_spaces: number;
  prediction_30min: number;
  status: string;
  updated_at: { value: string };
  displayName?: string; 
}

// Map settings
const mapCenter = ref([25.0330, 121.5654]);
const zoomLevel = ref(13);
const viewMode = ref<"list" | "map">("list"); 

// API
const { data: stations, pending, error } = await useFetch<StationStatus[]>("/api/pred");

// Filter states
const selectedFilter = ref<"all" | "empty_warning" | "normal" | "full_warning">("all");
const selectedArea = ref<string>("All");

// 【修改 1】Helper: 狀態判斷邏輯 (改為百分比)
const getStatusType = (prediction: number, total: number): string => {
  if (total === 0) return "normal"; // 防呆
  const ratio = prediction / total;
  
  if (ratio < 0.2) return "empty_warning"; // 低於 20%
  if (ratio > 0.8) return "full_warning";  // 高於 80%
  return "normal";
};

// 【修改 2】Helper: 標籤顯示
const getStatusLabel = (prediction: number, total: number): string => {
  if (total === 0) return "Normal";
  const ratio = prediction / total;

  if (ratio < 0.2) return "Empty (<20%)";
  if (ratio > 0.8) return "Full (>80%)";
  return "Normal";
};

const getStationName = (s: StationStatus) => s.displayName || s.station.replace(/^YouBike2.0_/, "");

const availableAreas = computed(() => {
  if (!stations.value) return [];
  const areas = new Set(stations.value.map((s) => s.area).filter(Boolean));
  return ["All", ...Array.from(areas).sort()];
});

const filteredStations = computed(() => {
  if (!stations.value) return [];
  let filtered = [...stations.value];

  if (selectedArea.value !== "All") {
    filtered = filtered.filter((s) => s.area === selectedArea.value);
  }

  if (selectedFilter.value !== "all") {
    filtered = filtered.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === selectedFilter.value,
    );
  }
  return filtered;
});

const updateTime = computed(() => {
  if (!stations.value || stations.value.length === 0) return "";
  const ts = stations.value[0]!.updated_at;
  if (!ts) return "";
  return new Date(ts.value || ts).toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
});

const filterCounts = computed(() => {
  if (!stations.value) return { all: 0, empty_warning: 0, normal: 0, full_warning: 0 };
  let areaStations = stations.value;
  if (selectedArea.value !== "All") {
    areaStations = areaStations.filter((s) => s.area === selectedArea.value);
  }
  return {
    all: areaStations.length,
    empty_warning: areaStations.filter((s) => getStatusType(s.prediction_30min, s.total_spaces) === "empty_warning").length,
    normal: areaStations.filter((s) => getStatusType(s.prediction_30min, s.total_spaces) === "normal").length,
    full_warning: areaStations.filter((s) => getStatusType(s.prediction_30min, s.total_spaces) === "full_warning").length,
  };
});

// 【修改 3】地圖顏色 Helper (連動百分比邏輯)
const getMarkerColor = (s: StationStatus) => {
  const type = getStatusType(s.prediction_30min, s.total_spaces);
  if (type === 'empty_warning') return '#ef4444'; // Red
  if (type === 'full_warning') return '#f97316';  // Orange
  return '#22c55e'; // Green
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
    <div class="max-w-7xl mx-auto">
      
      <div class="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">Ubike 30-Min Prediction</h1>
          <div v-if="updateTime" class="flex items-center gap-2 text-sm text-gray-600 mt-1">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span>Last updated: {{ updateTime }}</span>
          </div>
        </div>

        <div class="bg-white p-1 rounded-lg border border-gray-300 flex shadow-sm">
          <button 
            @click="viewMode = 'list'"
            :class="['px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2', viewMode === 'list' ? 'bg-gray-100 text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700']"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
            List
          </button>
          <button 
            @click="viewMode = 'map'"
            :class="['px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2', viewMode === 'map' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700']"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path></svg>
            Map
          </button>
        </div>
      </div>

      <div v-if="pending" class="text-center py-10">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p class="text-xl text-gray-500">Loading prediction data from BigQuery...</p>
      </div>

      <div v-else-if="error" class="bg-red-50 p-4 rounded-lg mb-6">
        <p class="text-red-700 font-medium">Failed to load data: {{ error.message }}</p>
      </div>

      <div v-else>
        <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6">
          <div class="flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div class="flex items-center gap-2 w-full sm:w-auto">
              <label class="text-sm font-medium text-gray-700 whitespace-nowrap">Filter by Area:</label>
              <select v-model="selectedArea" class="block w-full sm:w-48 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md border">
                <option v-for="area in availableAreas" :key="area" :value="area">{{ area }}</option>
              </select>
            </div>

            <div class="flex gap-2 flex-wrap justify-center">
              <button @click="selectedFilter = 'all'" :class="['px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2', selectedFilter === 'all' ? 'bg-gray-800 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200']">
                All <span class="bg-white/20 px-1.5 py-0.5 rounded text-xs">{{ filterCounts.all }}</span>
              </button>
              <button @click="selectedFilter = 'empty_warning'" :class="['px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2', selectedFilter === 'empty_warning' ? 'bg-red-600 text-white shadow-md' : 'bg-red-50 text-red-700 hover:bg-red-100']">
                Empty (&lt;20%) <span :class="selectedFilter === 'empty_warning' ? 'bg-white/20 text-white' : 'bg-red-200 text-red-800'" class="px-1.5 py-0.5 rounded text-xs">{{ filterCounts.empty_warning }}</span>
              </button>
              <button @click="selectedFilter = 'normal'" :class="['px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2', selectedFilter === 'normal' ? 'bg-green-600 text-white shadow-md' : 'bg-green-50 text-green-700 hover:bg-green-100']">
                Normal <span :class="selectedFilter === 'normal' ? 'bg-white/20 text-white' : 'bg-green-200 text-green-800'" class="px-1.5 py-0.5 rounded text-xs">{{ filterCounts.normal }}</span>
              </button>
              <button @click="selectedFilter = 'full_warning'" :class="['px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2', selectedFilter === 'full_warning' ? 'bg-orange-600 text-white shadow-md' : 'bg-orange-50 text-orange-700 hover:bg-orange-100']">
                Full (>80%) <span :class="selectedFilter === 'full_warning' ? 'bg-white/20 text-white' : 'bg-orange-200 text-orange-800'" class="px-1.5 py-0.5 rounded text-xs">{{ filterCounts.full_warning }}</span>
              </button>
            </div>
          </div>
        </div>

        <div v-if="viewMode === 'list'" class="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Station Name</th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Area</th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current / Total</th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Predict (30m)</th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                <tr v-for="station in filteredStations" :key="station.station" class="hover:bg-gray-50 transition-colors">
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{{ getStationName(station) }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ station.area }}</td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <div class="flex items-center gap-2">
                      <span class="font-bold" :class="{'text-red-600': station.current_bikes < 3, 'text-gray-900': station.current_bikes >= 3}">{{ station.current_bikes }}</span>
                      <span class="text-gray-400">/</span>
                      <span class="text-gray-600">{{ station.total_spaces }}</span>
                    </div>
                    <div class="w-20 h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                      <div class="h-full rounded-full transition-all duration-500" 
                           :class="(station.current_bikes / station.total_spaces) < 0.2 ? 'bg-red-500' : ((station.current_bikes / station.total_spaces) > 0.8 ? 'bg-orange-500' : 'bg-blue-500')" 
                           :style="`width: ${(station.current_bikes / station.total_spaces) * 100}%`"></div>
                    </div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span 
                      class="px-3 py-1 rounded-full font-bold" 
                      :class="{
                        'bg-red-100 text-red-800': getStatusType(station.prediction_30min, station.total_spaces) === 'empty_warning',
                        'bg-orange-100 text-orange-800': getStatusType(station.prediction_30min, station.total_spaces) === 'full_warning',
                        'bg-blue-50 text-blue-800': getStatusType(station.prediction_30min, station.total_spaces) === 'normal'
                      }">
                      {{ station.prediction_30min }}
                    </span>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span class="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border" 
                          :class="{
                            'bg-red-50 text-red-700 border-red-200': getStatusType(station.prediction_30min, station.total_spaces) === 'empty_warning', 
                            'bg-orange-50 text-orange-700 border-orange-200': getStatusType(station.prediction_30min, station.total_spaces) === 'full_warning', 
                            'bg-green-50 text-green-700 border-green-200': getStatusType(station.prediction_30min, station.total_spaces) === 'normal'
                          }">
                      {{ getStatusLabel(station.prediction_30min, station.total_spaces) }}
                    </span>
                  </td>
                </tr>
                <tr v-if="filteredStations.length === 0">
                  <td colspan="5" class="px-6 py-12 text-center text-gray-500">
                    <p class="text-lg font-medium">No stations match the selected filter</p>
                    <p class="text-sm mt-1">Try changing the area or status filter</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-else class="h-[600px] bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200 relative">
          <ClientOnly>
            <l-map 
              ref="map" 
              v-model:zoom="zoomLevel" 
              v-model:center="mapCenter"
              :use-global-leaflet="false"
              class="h-full w-full"
            >
              <l-tile-layer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                layer-type="base"
                name="OpenStreetMap"
              ></l-tile-layer>

              <l-circle-marker
                v-for="station in filteredStations"
                :key="station.station"
                :lat-lng="[station.lat, station.lng]"
                :radius="8"
                :color="getMarkerColor(station)"
                :fill-color="getMarkerColor(station)"
                :fill-opacity="0.8"
                :stroke="false"
              >
                <l-popup>
                  <div class="p-2 min-w-[200px]">
                    <h3 class="font-bold text-lg mb-1">{{ getStationName(station) }}</h3>
                    <p class="text-xs text-gray-500 mb-3">{{ station.area }}</p>
                    
                    <div class="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <p class="text-xs text-gray-500">Current</p>
                        <p class="font-bold text-lg">{{ station.current_bikes }} <span class="text-xs text-gray-400 font-normal">/ {{ station.total_spaces }}</span></p>
                      </div>
                      <div>
                        <p class="text-xs text-gray-500">Predict (30m)</p>
                        <p class="font-bold text-lg" 
                           :class="{
                             'text-red-600': getStatusType(station.prediction_30min, station.total_spaces) === 'empty_warning', 
                             'text-orange-600': getStatusType(station.prediction_30min, station.total_spaces) === 'full_warning'
                           }">
                          {{ station.prediction_30min }}
                        </p>
                      </div>
                    </div>

                    <div class="text-center py-1 px-2 rounded text-xs font-bold uppercase tracking-wider" 
                      :class="{
                        'bg-red-100 text-red-800': getStatusType(station.prediction_30min, station.total_spaces) === 'empty_warning',
                        'bg-orange-100 text-orange-800': getStatusType(station.prediction_30min, station.total_spaces) === 'full_warning',
                        'bg-green-100 text-green-800': getStatusType(station.prediction_30min, station.total_spaces) === 'normal'
                      }">
                      {{ getStatusLabel(station.prediction_30min, station.total_spaces) }}
                    </div>
                  </div>
                </l-popup>

                <l-tooltip>
                  <b>{{ getStationName(station) }}</b><br>
                  Bikes: {{ station.current_bikes }} (Pred: {{ station.prediction_30min }})
                </l-tooltip>
              </l-circle-marker>
            </l-map>
          </ClientOnly>

          <div class="absolute bottom-6 right-6 bg-white/90 backdrop-blur-sm p-4 rounded-lg shadow-lg z-[1000] text-xs space-y-2 border border-gray-200">
            <div class="font-bold text-gray-700 mb-2 border-b pb-1">Prediction Status</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-green-500"></span> Normal</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-orange-500"></span> Full Warning (> 80%)</div>
            <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-red-500"></span> Empty Warning (< 20%)</div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>
