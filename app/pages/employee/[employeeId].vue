<script setup lang="ts">
definePageMeta({
  // 只針對這個頁面：告訴 Nuxt 只要網址變了，就視為不同頁面
  key: (route) => route.fullPath
});
import { useTaskNotifications } from "~/composables/useTaskNotifications";

const route = useRoute();
const { data: currentTask, refresh: refreshCurrentTask } = await useFetch("/api/current-task", {
  method: "POST",
  body: { id: route.params.employeeId },
});
const { data: finishedTasks, refresh: refreshFinishedTasks } = await useFetch<any[]>("/api/employee-finished-tasks", {
  method: "POST",
  body: { id: route.params.employeeId },
  default: () => [],
});
const { tasks, isConnected, error } = useTaskNotifications(route.params.employeeId as string);

const finishingTaskId = ref<number | null>(null);
const successMessage = ref("");
const errorMessage = ref("");

const markTaskFinished = async (taskId: number) => {
  finishingTaskId.value = taskId;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    await $fetch("/api/mark-task-finished", {
      method: "POST",
      body: { taskId },
    });

    successMessage.value = "Task marked as finished!";
    
    // Remove the finished task from displayTasks
    displayTasks.value = displayTasks.value.filter((t: any) => t.id !== taskId);
    
    // Refresh current task and finished tasks
    await refreshCurrentTask();
    await refreshFinishedTasks();

    setTimeout(() => (successMessage.value = ""), 3000);
  } catch (err: any) {
    console.error("Error marking task finished:", err);
    errorMessage.value = err.data?.message || "Failed to mark task as finished";
    setTimeout(() => (errorMessage.value = ""), 5000);
  } finally {
    finishingTaskId.value = null;
  }
};

// The array actually rendered in the UI. We keep control so we can:
// - show `currentTask` at the top by default (if present)
// - insert newly received tasks at the top when pub/sub adds them
const displayTasks = ref<any[]>([]);

// Helper to remove duplicate ids while preserving order
function uniqueById(arr: any[]) {
  const seen = new Set();
  const out: any[] = [];
  for (const t of arr) {
    if (!t) continue;
    const id = t.id ?? JSON.stringify(t);
    if (!seen.has(id)) {
      seen.add(id);
      out.push(t);
    }
  }
  return out;
}

// Initialize displayTasks from currentTask + existing tasks
function initDisplayTasks() {
  const list: any[] = [];
  if (currentTask && currentTask.value) {
    list.push(currentTask.value);
  }
  if (tasks && tasks.value && tasks.value.length) {
    const currId = currentTask && currentTask.value ? currentTask.value.id : undefined;
    for (const t of tasks.value) {
      if (t && t.id !== currId) list.push(t);
    }
  }
  // sort newest first by createdAt to keep newest on top, then dedupe
  list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  displayTasks.value = uniqueById(list);
}

initDisplayTasks();

// Track previous ids to detect newly added tasks from pub/sub
let previousIds = new Set((tasks.value || []).map((t: any) => t.id));

// When tasks changes (pub/sub), find newly added tasks and unshift them so newest incoming tasks appear at the top
watch(
  tasks,
  (newVal = []) => {
    const newIds = new Set(newVal.map((t: any) => t.id));
    // detect added items (preserve the order from newVal but ensure newest-first position)
    const added = (newVal || []).filter((t: any) => !previousIds.has(t.id));
    if (added.length) {
      // sort added newest-first by createdAt, then insert each at the top in that order
      added.sort(
        (a: any, b: any) =>
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
      );
      for (const t of added) {
        // avoid duplicates
        if (!displayTasks.value.find((x: any) => x.id === t.id)) {
          displayTasks.value.unshift(t);
        }
      }
    }
    previousIds = newIds;
  },
  { deep: true },
);

// If currentTask appears/changes later, ensure it is placed at the top
watch(
  currentTask,
  (val) => {
    if (val) {
      // 'val' is the current task value when watching the ref; remove any existing entry and add to the top
      displayTasks.value = displayTasks.value.filter((t: any) => t.id !== val.id);
      displayTasks.value.unshift(val);
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="min-h-screen bg-gray-50 py-12 px-4">
    <div class="max-w-4xl mx-auto">
      <div class="flex items-center justify-between mb-8">
        <h1 class="text-3xl font-bold text-gray-900">My Tasks</h1>

        <!-- Connection Status -->
        <div class="flex items-center gap-2">
          <div :class="['w-3 h-3 rounded-full', isConnected ? 'bg-green-500' : 'bg-red-500']" />
          <span class="text-sm text-gray-600">
            {{ isConnected ? "Connected" : "Disconnected" }}
          </span>
        </div>
      </div>

      <!-- Success Message -->
      <div
        v-if="successMessage"
        class="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm"
      >
        {{ successMessage }}
      </div>

      <!-- Error Message -->
      <div
        v-if="errorMessage"
        class="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm"
      >
        {{ errorMessage }}
      </div>

      <div
        v-if="error"
        class="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm"
      >
        {{ error }}
      </div>

      <!-- Tasks List -->
      <div v-if="displayTasks.length === 0" class="text-center py-12">
        <div class="text-gray-400 text-6xl mb-4">📋</div>
        <p class="text-gray-600 text-lg">No tasks assigned yet</p>
        <p class="text-gray-500 text-sm mt-2">New tasks will appear here automatically</p>
      </div>

      <div v-else class="space-y-4">
        <transition-group name="list" tag="div">
          <div
            v-for="task in displayTasks"
            :key="task.id"
            class="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500"
          >
            <div class="flex items-center justify-between mb-4">
              <div class="flex items-center gap-2">
                <h2 class="text-xl font-semibold">Task ID: {{ task.id }}</h2>
                <span
                  v-if="currentTask && currentTask.id === task.id"
                  class="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full"
                >
                  Current
                </span>
              </div>
              <button
                @click="markTaskFinished(task.id)"
                :disabled="finishingTaskId === task.id"
                class="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                <svg 
                  v-if="finishingTaskId === task.id"
                  class="animate-spin h-4 w-4 text-white" 
                  xmlns="http://www.w3.org/2000/svg" 
                  fill="none" 
                  viewBox="0 0 24 24"
                >
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <svg 
                  v-else
                  class="w-4 h-4" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                {{ finishingTaskId === task.id ? "Finishing..." : "Mark as Finished" }}
              </button>
            </div>

            <div class="space-y-2 mb-4">
              <div class="flex items-start gap-2">
                <strong class="text-gray-600 min-w-[60px]">From:</strong>
                <div>
                  <p class="text-gray-900 font-medium">{{ task.from.name }}</p>
                  <p class="text-gray-500 text-sm">{{ task.from.area }} • ID: {{ task.from.id }}</p>
                </div>
              </div>
              
              <div class="flex items-center justify-center py-2">
                <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
                </svg>
              </div>
              
              <div class="flex items-start gap-2">
                <strong class="text-gray-600 min-w-[60px]">To:</strong>
                <div>
                  <p class="text-gray-900 font-medium">{{ task.to.name }}</p>
                  <p class="text-gray-500 text-sm">{{ task.to.area }} • ID: {{ task.to.id }}</p>
                </div>
              </div>
            </div>

            <div class="pt-3 border-t border-gray-200">
              <p class="text-gray-600 text-sm">
                <span class="font-medium">Assigned at:</span> {{ new Date(task.createdAt).toLocaleString() }}
              </p>
            </div>
          </div>
        </transition-group>
      </div>

      <!-- Finished Tasks Section -->
      <div v-if="finishedTasks && finishedTasks.length > 0" class="mt-12">
        <div class="flex items-center gap-3 mb-6">
          <h2 class="text-2xl font-bold text-gray-900">Completed Today</h2>
          <span class="bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full">
            {{ finishedTasks.length }}
          </span>
        </div>

        <div class="space-y-4">
          <transition-group name="list" tag="div">
            <div
              v-for="task in finishedTasks"
              :key="`finished-${task.id}`"
              class="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500 opacity-75"
            >
              <div class="flex items-center justify-between mb-4">
                <div class="flex items-center gap-2">
                  <h2 class="text-xl font-semibold text-gray-700">Task ID: {{ task.id }}</h2>
                  <span class="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full flex items-center gap-1">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                    Completed
                  </span>
                </div>
                <span class="text-sm text-gray-500">
                  {{ new Date(task.updatedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) }}
                </span>
              </div>

              <div class="space-y-2 mb-4">
                <div class="flex items-start gap-2">
                  <strong class="text-gray-600 min-w-[60px]">From:</strong>
                  <div>
                    <p class="text-gray-700 font-medium line-through">{{ task.from.name }}</p>
                    <p class="text-gray-500 text-sm">{{ task.from.area }} • ID: {{ task.from.id }}</p>
                  </div>
                </div>
                
                <div class="flex items-center justify-center py-2">
                  <svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                </div>
                
                <div class="flex items-start gap-2">
                  <strong class="text-gray-600 min-w-[60px]">To:</strong>
                  <div>
                    <p class="text-gray-700 font-medium line-through">{{ task.to.name }}</p>
                    <p class="text-gray-500 text-sm">{{ task.to.area }} • ID: {{ task.to.id }}</p>
                  </div>
                </div>
              </div>

              <div class="pt-3 border-t border-gray-200 flex items-center justify-between">
                <p class="text-gray-600 text-sm">
                  <span class="font-medium">Assigned at:</span> {{ new Date(task.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) }}
                </p>
                <p class="text-green-600 text-sm font-medium">
                  Duration: {{ Math.round((new Date(task.updatedAt).getTime() - new Date(task.createdAt).getTime()) / 60000) }} min
                </p>
              </div>
            </div>
          </transition-group>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.list-enter-active {
  animation: slideIn 0.5s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
