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
const { data: stations, pending, error } = await useFetch<StationStatus[]>('/api/pred');

// 時間格式化小工具
const formatDate = (ts: any) => {
  if (!ts) return '';
  // 處理 BigQuery timestamp 可能回傳字串或物件的情況
  return new Date(ts.value || ts).toLocaleString('zh-TW');
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
    <div class="max-w-7xl mx-auto">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-3xl font-bold text-gray-900">Ubike 未來 30 分鐘車況預測</h1>
        <NuxtLink to="/" class="text-blue-600 hover:text-blue-800">回首頁</NuxtLink>
      </div>

      <div v-if="pending" class="text-center py-10">
        <p class="text-xl text-gray-500">正在從 BigQuery 載入最新預測數據...</p>
      </div>

      <div v-else-if="error" class="bg-red-50 p-4 rounded-lg mb-6">
        <p class="text-red-700">讀取失敗：{{ error.message }}</p>
        <p class="text-sm text-red-500 mt-1">請確認 Service Account 是否有 BigQuery 權限</p>
      </div>

      <div v-else class="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">站點名稱</th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">目前車輛 / 總車位</th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">30分鐘預測</th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">狀態</th>
                <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">更新時間</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="station in stations" :key="station.station" class="hover:bg-gray-50 transition-colors">
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {{ station.station }}
                </td>
                
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <span :class="{'text-red-600 font-bold': station.current_bikes < 3}">
                    {{ station.current_bikes }}
                  </span>
                  <span class="text-gray-400 mx-1">/</span>
                  {{ station.total_spaces }}
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm">
                  <span 
                    class="px-2 py-1 rounded-full font-medium"
                    :class="station.prediction_30min < 3 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'"
                  >
                    {{ station.prediction_30min }} 輛
                  </span>
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm">
                  <span 
                    class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full"
                    :class="station.status === '正常' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'"
                  >
                    {{ station.status || 'Unknown' }}
                  </span>
                </td>
                
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ formatDate(station.updated_at) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
