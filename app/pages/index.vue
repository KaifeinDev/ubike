<script setup lang="ts">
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
}

// 呼叫 API
const { data: stations, pending, error } = await useFetch<StationStatus[]>("/api/pred");

// Filter states
const selectedFilter = ref<"all" | "empty_warning" | "normal" | "full_warning">("all");
const selectedArea = ref<string>("All"); // 新增區域篩選狀態

// 2. 自動計算有哪些區域 (從資料中提取不重複的 area)
const availableAreas = computed(() => {
  if (!stations.value) return [];
  // 使用 Set 過濾重複值，然後轉回 Array 並排序
  const areas = new Set(stations.value.map((s) => s.area).filter(Boolean));
  return ["All", ...Array.from(areas).sort()];
});

// Helper: 狀態判斷邏輯
const getStatusType = (prediction: number, total: number): string => {
  if (prediction < 3) return "empty_warning";
  if (prediction > total - 3) return "full_warning";
  return "normal";
};

const getStatusLabel = (prediction: number, total: number): string => {
  if (prediction < 3) return "Empty Warning";
  if (prediction > total - 3) return "Full Warning";
  return "Normal";
};

// Helper: 優化站點名稱顯示 (移除 YouBike2.0_ 前綴)
/*
const formatStationName = (name: string) => {
  return name.replace(/^YouBike2.0_/, "");
};
*/

// 3. 核心篩選邏輯 (同時篩選 區域 + 狀態)
const filteredStations = computed(() => {
  if (!stations.value) return [];

  let filtered = [...stations.value];

  // 第一層：先篩選區域
  if (selectedArea.value !== "All") {
    filtered = filtered.filter((s) => s.area === selectedArea.value);
  }

  // 第二層：再篩選狀態
  if (selectedFilter.value !== "all") {
    filtered = filtered.filter(
      (station) =>
        getStatusType(station.prediction_30min, station.total_spaces) === selectedFilter.value,
    );
  }

  return filtered;
});

// Update Time
const updateTime = computed(() => {
  if (!stations.value || stations.value.length === 0) return "";
  const ts = stations.value[0]!.updated_at;
  if (!ts) return "";
  return new Date(ts.value || ts).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
});

// 4. 更新計數器 (讓按鈕上的數字會跟著區域變動)
// 例如：當我選 "大安區" 時，"Empty Warning" 的數字應該只顯示大安區的數量
const filterCounts = computed(() => {
  if (!stations.value) return { all: 0, empty_warning: 0, normal: 0, full_warning: 0 };

  // 先取得「當前選定區域」的所有站點
  let areaStations = stations.value;
  if (selectedArea.value !== "All") {
    areaStations = areaStations.filter((s) => s.area === selectedArea.value);
  }

  return {
    all: areaStations.length,
    empty_warning: areaStations.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === "empty_warning",
    ).length,
    normal: areaStations.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === "normal",
    ).length,
    full_warning: areaStations.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === "full_warning",
    ).length,
  };
});
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
    <div class="max-w-7xl mx-auto">
      <div class="mb-6">
        <div class="flex justify-between items-center mb-2">
          <h1 class="text-3xl font-bold text-gray-900">Ubike 30-Min Prediction</h1>
          <!-- <NuxtLink to="/" class="text-blue-600 hover:text-blue-800 font-medium" -->
          <!--   >← Back to Home</NuxtLink -->
          <!-- > -->
        </div>
        <div v-if="updateTime" class="flex items-center gap-2 text-sm text-gray-600">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            ></path>
          </svg>
          <span>Last updated: {{ updateTime }}</span>
        </div>
      </div>

      <div v-if="pending" class="text-center py-10">
        <div
          class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"
        ></div>
        <p class="text-xl text-gray-500">Loading prediction data from BigQuery...</p>
      </div>

      <div v-else-if="error" class="bg-red-50 p-4 rounded-lg mb-6">
        <p class="text-red-700 font-medium">Failed to load data: {{ error.message }}</p>
        <p class="text-sm text-red-500 mt-1">
          Please check if the Service Account has BigQuery permissions
        </p>
      </div>

      <div v-else>
        <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6">
          <div class="flex flex-col sm:flex-row gap-4 justify-between items-center">
            
            <div class="flex items-center gap-2 w-full sm:w-auto">
              <label class="text-sm font-medium text-gray-700 whitespace-nowrap">Filter by Area:</label>
              <select
                v-model="selectedArea"
                class="block w-full sm:w-48 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md border"
              >
                <option v-for="area in availableAreas" :key="area" :value="area">
                  {{ area }}
                </option>
              </select>
            </div>

            <div class="flex gap-2 flex-wrap justify-center">
              <button
                @click="selectedFilter = 'all'"
                :class="[
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                  selectedFilter === 'all'
                    ? 'bg-gray-800 text-white shadow-md'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                ]"
              >
                All
                <span class="bg-white/20 px-1.5 py-0.5 rounded text-xs">{{ filterCounts.all }}</span>
              </button>

              <button
                @click="selectedFilter = 'empty_warning'"
                :class="[
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                  selectedFilter === 'empty_warning'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'bg-red-50 text-red-700 hover:bg-red-100',
                ]"
              >
                Empty
                <span :class="selectedFilter === 'empty_warning' ? 'bg-white/20 text-white' : 'bg-red-200 text-red-800'" class="px-1.5 py-0.5 rounded text-xs">{{ filterCounts.empty_warning }}</span>
              </button>

              <button
                @click="selectedFilter = 'normal'"
                :class="[
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                  selectedFilter === 'normal'
                    ? 'bg-green-600 text-white shadow-md'
                    : 'bg-green-50 text-green-700 hover:bg-green-100',
                ]"
              >
                Normal
                <span :class="selectedFilter === 'normal' ? 'bg-white/20 text-white' : 'bg-green-200 text-green-800'" class="px-1.5 py-0.5 rounded text-xs">{{ filterCounts.normal }}</span>
              </button>

              <button
                @click="selectedFilter = 'full_warning'"
                :class="[
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                  selectedFilter === 'full_warning'
                    ? 'bg-orange-600 text-white shadow-md'
                    : 'bg-orange-50 text-orange-700 hover:bg-orange-100',
                ]"
              >
                Full
                <span :class="selectedFilter === 'full_warning' ? 'bg-white/20 text-white' : 'bg-orange-200 text-orange-800'" class="px-1.5 py-0.5 rounded text-xs">{{ filterCounts.full_warning }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Station Name
                  </th>
                   <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Area
                  </th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Current / Total
                  </th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Predict (30m)
                  </th>
                  <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                <tr
                  v-for="station in filteredStations"
                  :key="station.station"
                  class="hover:bg-gray-50 transition-colors"
                >
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <!-- {{ formatStationName(station.station) }} -->
                    {{ station.station }}
                  </td>
                  
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {{ station.area }}
                  </td>

                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <div class="flex items-center gap-2">
                      <span
                        class="font-bold"
                        :class="{
                          'text-red-600': station.current_bikes < 3,
                          'text-gray-900': station.current_bikes >= 3
                        }"
                      >
                        {{ station.current_bikes }}
                      </span>
                      <span class="text-gray-400">/</span>
                      <span class="text-gray-600">{{ station.total_spaces }}</span>
                    </div>
                    <div class="w-20 h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                      <div 
                        class="h-full rounded-full transition-all duration-500"
                        :class="station.current_bikes < 3 ? 'bg-red-500' : 'bg-blue-500'"
                        :style="`width: ${(station.current_bikes / station.total_spaces) * 100}%`"
                      ></div>
                    </div>
                  </td>

                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      class="px-3 py-1 rounded-full font-bold"
                      :class="{
                        'bg-red-100 text-red-800': station.prediction_30min < 3,
                        'bg-orange-100 text-orange-800': station.prediction_30min > station.total_spaces - 3,
                        'bg-blue-50 text-blue-800': station.prediction_30min >= 3 && station.prediction_30min <= station.total_spaces - 3,
                      }"
                    >
                      {{ station.prediction_30min }}
                    </span>
                  </td>

                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      class="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border"
                      :class="{
                        'bg-red-50 text-red-700 border-red-200': getStatusType(station.prediction_30min, station.total_spaces) === 'empty_warning',
                        'bg-orange-50 text-orange-700 border-orange-200': getStatusType(station.prediction_30min, station.total_spaces) === 'full_warning',
                        'bg-green-50 text-green-700 border-green-200': getStatusType(station.prediction_30min, station.total_spaces) === 'normal',
                      }"
                    >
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
      </div>
    </div>
  </div>
</template>
