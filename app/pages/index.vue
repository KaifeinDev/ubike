
<script setup lang="ts">
// 定義資料型別
interface StationStatus {
  station: string;
  lat: number;
  lng: number;
  current_bikes: number;
  total_spaces: number;
  prediction_30min: number;
  status: string;
  updated_at: { value: string };
}

// 呼叫剛剛寫好的 API (/api/pred)
const { data: stations, pending, error } = await useFetch<StationStatus[]>("/api/pred");

// Filter state
const selectedFilter = ref<"all" | "empty_warning" | "normal" | "full_warning">("all");

// Get status type based on prediction
const getStatusType = (prediction: number, total: number): string => {
  if (prediction < 3) return "empty_warning";
  if (prediction > total - 3) return "full_warning";
  return "normal";
};

// Get status label based on prediction
const getStatusLabel = (prediction: number, total: number): string => {
  if (prediction < 3) return "Empty Warning";
  if (prediction > total - 3) return "Full Warning";
  return "Normal";
};

// Computed sorted and filtered stations
const filteredStations = computed(() => {
  if (!stations.value) return [];

  let filtered = [...stations.value];

  // Filter by status
  if (selectedFilter.value !== "all") {
    filtered = filtered.filter(
      (station) =>
        getStatusType(station.prediction_30min, station.total_spaces) === selectedFilter.value,
    );
  }

  return filtered;
});

// Get update time from first station (all should be same)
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

// Filter counts
const filterCounts = computed(() => {
  if (!stations.value) return { all: 0, empty_warning: 0, normal: 0, full_warning: 0 };

  return {
    all: stations.value.length,
    empty_warning: stations.value.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === "empty_warning",
    ).length,
    normal: stations.value.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === "normal",
    ).length,
    full_warning: stations.value.filter(
      (s) => getStatusType(s.prediction_30min, s.total_spaces) === "full_warning",
    ).length,
  };
});
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="mb-6">
        <div class="flex justify-between items-center mb-2">
          <h1 class="text-3xl font-bold text-gray-900">Ubike 30-Min Prediction</h1>
          <NuxtLink to="/" class="text-blue-600 hover:text-blue-800 font-medium"
            >← Back to Home</NuxtLink
          >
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
        <!-- Filter Buttons -->
        <div class="mb-6 flex gap-3 flex-wrap">
          <button
            @click="selectedFilter = 'all'"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-all',
              selectedFilter === 'all'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300',
            ]"
          >
            All Stations
            <span
              class="ml-2 px-2 py-0.5 rounded-full text-xs"
              :class="selectedFilter === 'all' ? 'bg-blue-500' : 'bg-gray-200'"
            >
              {{ filterCounts.all }}
            </span>
          </button>

          <button
            @click="selectedFilter = 'empty_warning'"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-all',
              selectedFilter === 'empty_warning'
                ? 'bg-red-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300',
            ]"
          >
            Empty Warning
            <span
              class="ml-2 px-2 py-0.5 rounded-full text-xs"
              :class="selectedFilter === 'empty_warning' ? 'bg-red-500' : 'bg-gray-200'"
            >
              {{ filterCounts.empty_warning }}
            </span>
          </button>

          <button
            @click="selectedFilter = 'normal'"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-all',
              selectedFilter === 'normal'
                ? 'bg-green-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300',
            ]"
          >
            Normal
            <span
              class="ml-2 px-2 py-0.5 rounded-full text-xs"
              :class="selectedFilter === 'normal' ? 'bg-green-500' : 'bg-gray-200'"
            >
              {{ filterCounts.normal }}
            </span>
          </button>

          <button
            @click="selectedFilter = 'full_warning'"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-all',
              selectedFilter === 'full_warning'
                ? 'bg-orange-600 text-white shadow-md'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300',
            ]"
          >
            Full Warning
            <span
              class="ml-2 px-2 py-0.5 rounded-full text-xs"
              :class="selectedFilter === 'full_warning' ? 'bg-orange-500' : 'bg-gray-200'"
            >
              {{ filterCounts.full_warning }}
            </span>
          </button>
        </div>

        <!-- Stations Table -->
        <div class="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Station Name
                  </th>
                  <th
                    scope="col"
                    class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Current / Total
                  </th>
                  <th
                    scope="col"
                    class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Predict in 30 min
                  </th>
                  <th
                    scope="col"
                    class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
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
                    {{ station.station }}
                  </td>

                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      class="font-semibold"
                      :class="{
                        'text-red-600': station.current_bikes < 3,
                        'text-orange-600': station.current_bikes > station.total_spaces - 3,
                        'text-gray-900':
                          station.current_bikes >= 3 &&
                          station.current_bikes <= station.total_spaces - 3,
                      }"
                    >
                      {{ station.current_bikes }}
                    </span>
                    <span class="text-gray-400 mx-1">/</span>
                    <span class="text-gray-600">{{ station.total_spaces }}</span>
                  </td>

                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      class="px-3 py-1 rounded-full font-semibold"
                      :class="{
                        'bg-red-100 text-red-800': station.prediction_30min < 3,
                        'bg-orange-100 text-orange-800':
                          station.prediction_30min > station.total_spaces - 3,
                        'bg-green-100 text-green-800':
                          station.prediction_30min >= 3 &&
                          station.prediction_30min <= station.total_spaces - 3,
                      }"
                    >
                      {{ station.prediction_30min }} bikes
                    </span>
                  </td>

                  <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      class="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full"
                      :class="{
                        'bg-red-100 text-red-800':
                          getStatusType(station.prediction_30min, station.total_spaces) ===
                          'empty_warning',
                        'bg-orange-100 text-orange-800':
                          getStatusType(station.prediction_30min, station.total_spaces) ===
                          'full_warning',
                        'bg-green-100 text-green-800':
                          getStatusType(station.prediction_30min, station.total_spaces) ===
                          'normal',
                      }"
                    >
                      {{ getStatusLabel(station.prediction_30min, station.total_spaces) }}
                    </span>
                  </td>
                </tr>

                <tr v-if="filteredStations.length === 0">
                  <td colspan="4" class="px-6 py-12 text-center text-gray-500">
                    <svg
                      class="w-16 h-16 mx-auto mb-3 text-gray-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                      ></path>
                    </svg>
                    <p class="text-lg">No stations match the selected filter</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Legend -->
        <div class="mt-6 bg-white rounded-lg border border-gray-200 p-4">
          <h3 class="text-sm font-semibold text-gray-700 mb-3">Status Legend</h3>
          <div class="flex gap-6 flex-wrap text-sm">
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-red-100 text-red-800 font-semibold text-xs"
                >Empty Warning</span
              >
              <span class="text-gray-600">Less than 3 bikes predicted</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 rounded-full bg-green-100 text-green-800 font-semibold text-xs"
                >Normal</span
              >
              <span class="text-gray-600">Adequate bikes available</span>
            </div>
            <div class="flex items-center gap-2">
              <span
                class="px-3 py-1 rounded-full bg-orange-100 text-orange-800 font-semibold text-xs"
                >Full Warning</span
              >
              <span class="text-gray-600">Less than 3 spaces predicted</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
