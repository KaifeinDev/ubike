<script setup lang="ts">
const { data: tasksData, refresh } = await useFetch<any>("/api/tasks-by-status", {
  default: () => ({ unassigned: [], ongoing: [], finished: [], total: 0 }),
});

// Auto refresh every 30 seconds
onMounted(() => {
  const interval = setInterval(() => {
    refresh();
  }, 30000);

  onUnmounted(() => clearInterval(interval));
});

const formatTime = (dateString: string) => {
  return new Date(dateString).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
    <!-- Header -->
    <div class="mb-8">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-4xl font-bold text-gray-900 mb-2">Task Status Board</h1>
          <p class="text-gray-600">
            Today's tasks overview -
            {{
              new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            }}
          </p>
        </div>
        <div class="flex gap-4 items-center">
          <div class="bg-white rounded-lg px-6 py-3 shadow-sm">
            <div class="text-sm text-gray-500">Total Tasks</div>
            <div class="text-3xl font-bold text-gray-900">{{ tasksData?.total || 0 }}</div>
          </div>
          <button
            @click="refresh()"
            class="p-3 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow"
          >
            <svg
              class="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              ></path>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Kanban Board -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Unassigned Column -->
      <div class="flex flex-col">
        <div class="bg-gray-100 rounded-t-lg px-4 py-3 border-b-4 border-gray-400">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-gray-400"></div>
              <h2 class="text-lg font-semibold text-gray-800">Unassigned</h2>
            </div>
            <span class="bg-gray-200 text-gray-700 text-sm font-medium px-3 py-1 rounded-full">
              {{ tasksData?.unassigned?.length || 0 }}
            </span>
          </div>
        </div>
        <div
          class="bg-white rounded-b-lg shadow-sm p-4 flex-1 space-y-3 overflow-y-auto max-h-[calc(100vh-16rem)]"
        >
          <div
            v-for="task in tasksData?.unassigned"
            :key="task.id"
            class="bg-white border-2 border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all cursor-pointer"
          >
            <div class="flex items-start justify-between mb-3">
              <span class="text-xs font-mono text-gray-500">#{{ task.id }}</span>
              <span class="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">{{
                formatTime(task.createdAt)
              }}</span>
            </div>

            <div class="space-y-2">
              <div class="flex items-center gap-2 text-sm">
                <svg
                  class="w-4 h-4 text-green-600 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                </svg>
                <span class="text-gray-700 font-medium truncate">{{ task.from.name }}</span>
              </div>

              <div class="flex items-center justify-center">
                <svg
                  class="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                  ></path>
                </svg>
              </div>

              <div class="flex items-center gap-2 text-sm">
                <svg
                  class="w-4 h-4 text-red-600 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                </svg>
                <span class="text-gray-700 font-medium truncate">{{ task.to.name }}</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-gray-100 text-center">
              <span class="text-xs text-gray-400 italic">Awaiting assignment</span>
            </div>
          </div>

          <div
            v-if="!tasksData?.unassigned?.length"
            class="flex flex-col items-center justify-center py-12 text-gray-400"
          >
            <svg class="w-16 h-16 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              ></path>
            </svg>
            <p class="text-sm">No unassigned tasks</p>
          </div>
        </div>
      </div>

      <!-- Ongoing Column -->
      <div class="flex flex-col">
        <div class="bg-blue-50 rounded-t-lg px-4 py-3 border-b-4 border-blue-500">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
              <h2 class="text-lg font-semibold text-blue-900">Ongoing</h2>
            </div>
            <span class="bg-blue-100 text-blue-700 text-sm font-medium px-3 py-1 rounded-full">
              {{ tasksData?.ongoing?.length || 0 }}
            </span>
          </div>
        </div>
        <div
          class="bg-white rounded-b-lg shadow-sm p-4 flex-1 space-y-3 overflow-y-auto max-h-[calc(100vh-16rem)]"
        >
          <div
            v-for="task in tasksData?.ongoing"
            :key="task.id"
            class="bg-white border-2 border-blue-200 rounded-lg p-4 hover:shadow-md hover:border-blue-300 transition-all cursor-pointer"
          >
            <div class="flex items-start justify-between mb-3">
              <span class="text-xs font-mono text-gray-500">#{{ task.id }}</span>
              <span class="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded">{{
                formatTime(task.createdAt)
              }}</span>
            </div>

            <div class="space-y-2">
              <div class="flex items-center gap-2 text-sm">
                <svg
                  class="w-4 h-4 text-green-600 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                </svg>
                <span class="text-gray-700 font-medium truncate">{{ task.from.name }}</span>
              </div>

              <div class="flex items-center justify-center">
                <svg
                  class="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                  ></path>
                </svg>
              </div>

              <div class="flex items-center gap-2 text-sm">
                <svg
                  class="w-4 h-4 text-red-600 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                </svg>
                <span class="text-gray-700 font-medium truncate">{{ task.to.name }}</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-blue-100 flex items-center gap-2">
              <div
                class="w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-semibold"
              >
                {{ task.assignee?.name?.charAt(0).toUpperCase() }}
              </div>
              <span class="text-sm font-medium text-gray-700">{{ task.assignee?.name }}</span>
            </div>
          </div>

          <div
            v-if="!tasksData?.ongoing?.length"
            class="flex flex-col items-center justify-center py-12 text-gray-400"
          >
            <svg class="w-16 h-16 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <p class="text-sm">No ongoing tasks</p>
          </div>
        </div>
      </div>

      <!-- Finished Column -->
      <div class="flex flex-col">
        <div class="bg-green-50 rounded-t-lg px-4 py-3 border-b-4 border-green-500">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-green-500"></div>
              <h2 class="text-lg font-semibold text-green-900">Finished</h2>
            </div>
            <span class="bg-green-100 text-green-700 text-sm font-medium px-3 py-1 rounded-full">
              {{ tasksData?.finished?.length || 0 }}
            </span>
          </div>
        </div>
        <div
          class="bg-white rounded-b-lg shadow-sm p-4 flex-1 space-y-3 overflow-y-auto max-h-[calc(100vh-16rem)]"
        >
          <div
            v-for="task in tasksData?.finished"
            :key="task.id"
            class="bg-white border-2 border-green-200 rounded-lg p-4 hover:shadow-md hover:border-green-300 transition-all cursor-pointer opacity-90"
          >
            <div class="flex items-start justify-between mb-3">
              <span class="text-xs font-mono text-gray-500">#{{ task.id }}</span>
              <span
                class="text-xs bg-green-50 text-green-600 px-2 py-1 rounded flex items-center gap-1"
              >
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
                {{ formatTime(task.updatedAt) }}
              </span>
            </div>

            <div class="space-y-2 opacity-75">
              <div class="flex items-center gap-2 text-sm">
                <svg
                  class="w-4 h-4 text-green-600 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                </svg>
                <span class="text-gray-700 font-medium truncate line-through">{{
                  task.from.name
                }}</span>
              </div>

              <div class="flex items-center justify-center">
                <svg
                  class="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
              </div>

              <div class="flex items-center gap-2 text-sm">
                <svg
                  class="w-4 h-4 text-red-600 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  ></path>
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  ></path>
                </svg>
                <span class="text-gray-700 font-medium truncate line-through">{{
                  task.to.name
                }}</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-green-100 flex items-center gap-2">
              <div
                class="w-7 h-7 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-semibold"
              >
                {{ task.assignee?.name?.charAt(0).toUpperCase() }}
              </div>
              <span class="text-sm font-medium text-gray-700">{{ task.assignee?.name }}</span>
            </div>
          </div>

          <div
            v-if="!tasksData?.finished?.length"
            class="flex flex-col items-center justify-center py-12 text-gray-400"
          >
            <svg class="w-16 h-16 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <p class="text-sm">No finished tasks</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
