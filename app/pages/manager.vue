<script setup lang="ts">
const { data: employees, refresh: refreshEmployees } = await useFetch<any[]>("/api/employee", {
  default: () => [],
});
const { data: unassignedTasks, refresh: refreshTasks } = await useFetch<any[]>(
  "/api/unassigned-tasks",
  { default: () => [] },
);
const {
  data: suggestedTasks,
  refresh: refreshSuggestedTasks,
  pending: loadingSuggestions,
} = await useFetch<any[]>("/api/generate-suggested-tasks", { default: () => [] });

const successMessage = ref("");
const errorMessage = ref("");
const draggedEmployee = ref<any>(null);
const activeTab = ref<"existing" | "suggested">("suggested");
const selectedTask = ref<any>(null);
const showDetailsModal = ref(false);
const showCreateModal = ref(false);
const createForm = ref({ fromId: '', toId: '' });
const stations = ref<any[]>([]);

// Fetch all stations for the create form
const loadStations = async () => {
  try {
    const response = await $fetch<any[]>('/api/status');
    stations.value = response || [];
  } catch (error) {
    console.error('Failed to load stations:', error);
  }
};

onMounted(() => {
  loadStations();
});

// Combine existing and suggested tasks for display
const displayTasks = computed(() => {
  if (activeTab.value === "existing") {
    return unassignedTasks.value || [];
  }
  return suggestedTasks.value || [];
});

// Show task details modal
const showTaskDetails = (task: any) => {
  selectedTask.value = task;
  showDetailsModal.value = true;
};

// Close modals
const closeModals = () => {
  showDetailsModal.value = false;
  showCreateModal.value = false;
  selectedTask.value = null;
};

// Create task manually
const createTaskManually = async () => {
  if (!createForm.value.fromId || !createForm.value.toId) {
    errorMessage.value = "Please select both from and to stations";
    setTimeout(() => (errorMessage.value = ""), 3000);
    return;
  }

  try {
    await $fetch("/api/create-task", {
      method: "POST",
      body: {
        fromId: parseInt(createForm.value.fromId),
        toId: parseInt(createForm.value.toId),
      },
    });

    successMessage.value = "Task created successfully!";
    createForm.value = { fromId: '', toId: '' };
    closeModals();
    await refreshTasks();
    setTimeout(() => (successMessage.value = ""), 3000);
  } catch (err: any) {
    console.error("Error creating task:", err);
    errorMessage.value = err.data?.message || "Failed to create task";
    setTimeout(() => (errorMessage.value = ""), 5000);
  }
};

// Drag handlers for employee
const onDragStart = (employee: any) => {
  draggedEmployee.value = employee;
};

const onDragEnd = () => {
  draggedEmployee.value = null;
};

// Drop handlers for task card
const onDragOver = (event: DragEvent) => {
  event.preventDefault();
};

const onDrop = async (event: DragEvent, task: any) => {
  event.preventDefault();

  if (!draggedEmployee.value) return;

  const employeeName = draggedEmployee.value.name;

  try {
    let response;

    // Check if this is a suggested task (no id) or existing task (has id)
    if (task.id) {
      // Existing task - just assign it
      response = await $fetch("/api/assign", {
        method: "POST",
        body: {
          assignedTo: draggedEmployee.value.id,
          task: task,
        },
      });
    } else {
      // Suggested task - create and assign
      response = await $fetch("/api/create-and-assign-task", {
        method: "POST",
        body: {
          assignedTo: draggedEmployee.value.id,
          fromId: task.from.id,
          toId: task.to.id,
        },
      });
    }

    console.log("Assignment response:", response);

    successMessage.value = `Task assigned to ${employeeName} successfully!`;

    // Refresh all lists
    await refreshTasks();
    await refreshEmployees();
    await refreshSuggestedTasks();

    setTimeout(() => (successMessage.value = ""), 3000);
  } catch (err: any) {
    console.error("Assignment error:", err);
    errorMessage.value = err.data?.message || "Failed to assign task";
    setTimeout(() => (errorMessage.value = ""), 5000);
  } finally {
    draggedEmployee.value = null;
  }
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-6">
    <h1 class="text-3xl font-bold text-gray-900 mb-6">Manager Dashboard - Task Assignment</h1>

    <!-- Success/Error Messages -->
    <div
      v-if="successMessage"
      class="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800"
    >
      {{ successMessage }}
    </div>
    <div
      v-if="errorMessage"
      class="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800"
    >
      {{ errorMessage }}
    </div>

    <!-- Kanban Board -->
    <div class="flex gap-6 h-[calc(100vh-6rem)]">
      <!-- Left Panel: Employees -->
      <div class="w-80 bg-white rounded-lg shadow-md p-4 flex flex-col">
        <h2 class="text-xl font-semibold mb-4 text-gray-800">Available Employees</h2>
        <p class="text-sm text-gray-500 mb-4">Drag employees to tasks to assign them</p>

        <div class="flex-1 overflow-y-auto space-y-2">
          <div
            v-for="employee in employees"
            :key="employee.id"
            draggable="true"
            @dragstart="onDragStart(employee)"
            @dragend="onDragEnd"
            class="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg cursor-move hover:bg-blue-100 hover:border-blue-400 transition-all"
          >
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold"
              >
                {{ employee.name.charAt(0).toUpperCase() }}
              </div>
              <div>
                <div class="font-medium text-gray-900">{{ employee.name }}</div>
                <div class="text-xs text-gray-500">ID: {{ employee.id }}</div>
              </div>
            </div>
          </div>

          <div v-if="!employees || employees.length === 0" class="text-center text-gray-400 py-8">
            No employees available
          </div>
        </div>
      </div>

      <!-- Right Panel: Tasks -->
      <div class="flex-1 bg-white rounded-lg shadow-md p-4 flex flex-col">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-semibold text-gray-800">Task Assignment</h2>
          <div class="flex gap-2">
            <button
              @click="activeTab = 'suggested'"
              :class="[
                'px-4 py-2 rounded-lg font-medium text-sm transition-all',
                activeTab === 'suggested'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              ]"
            >
              AI Suggested
              <span v-if="suggestedTasks" class="ml-2 px-2 py-0.5 rounded-full text-xs bg-white/20">
                {{ suggestedTasks.length }}
              </span>
            </button>
            <button
              @click="activeTab = 'existing'"
              :class="[
                'px-4 py-2 rounded-lg font-medium text-sm transition-all',
                activeTab === 'existing'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              ]"
            >
              Existing Tasks
              <span
                v-if="unassignedTasks"
                class="ml-2 px-2 py-0.5 rounded-full text-xs bg-white/20"
              >
                {{ unassignedTasks.length }}
              </span>
            </button>
            <button
              v-if="activeTab === 'existing'"
              @click="showCreateModal = true"
              class="px-4 py-2 rounded-lg font-medium text-sm transition-all bg-green-600 text-white hover:bg-green-700 shadow-md flex items-center gap-2"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
              Create Task
            </button>
          </div>
        </div>
        <p class="text-sm text-gray-500 mb-4">Drop an employee on a task card to assign</p>

        <div
          v-if="loadingSuggestions && activeTab === 'suggested'"
          class="flex-1 flex items-center justify-center"
        >
          <div class="text-center">
            <div
              class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"
            ></div>
            <p class="text-gray-500">Analyzing stations and generating optimal tasks...</p>
          </div>
        </div>

        <div v-else class="flex-1 overflow-y-auto">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <!-- Suggested Tasks -->
            <div
              v-for="(task, index) in displayTasks"
              :key="task.id || `suggested-${index}`"
              @dragover="onDragOver"
              @drop="onDrop($event, task)"
              :class="[
                'p-4 rounded-lg hover:shadow-lg transition-all border-2',
                activeTab === 'suggested'
                  ? 'bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-200 hover:border-purple-400'
                  : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200 hover:border-orange-400',
              ]"
            >
              <div class="flex items-start justify-between mb-3">
                <div
                  :class="[
                    'text-sm font-semibold',
                    activeTab === 'suggested' ? 'text-purple-700' : 'text-orange-700',
                  ]"
                >
                  <span v-if="task.id">Task #{{ task.id }}</span>
                  <span v-else>Suggested Task</span>
                </div>
                <div class="flex items-center gap-2">
                  <div
                    :class="[
                      'text-xs px-2 py-1 rounded-full',
                      activeTab === 'suggested'
                        ? 'bg-purple-200 text-purple-800'
                        : 'bg-orange-200 text-orange-800',
                    ]"
                  >
                    <span v-if="task.id">Unassigned</span>
                    <span v-else>Priority: {{ task.priority }}</span>
                  </div>
                  <button
                    @click.stop="showTaskDetails(task)"
                    class="p-1 hover:bg-gray-200 rounded transition-colors"
                    title="View details"
                  >
                    <svg class="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  </button>
                </div>
              </div>

              <!-- Suggested task extra info -->
              <div v-if="!task.id && task.bikesToMove" class="mb-3 flex items-center gap-3 text-xs">
                <span class="flex items-center gap-1 text-gray-600">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    ></path>
                  </svg>
                  {{ task.distance }} km
                </span>
                <span class="flex items-center gap-1 text-purple-600 font-semibold">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    ></path>
                  </svg>
                  Move {{ task.bikesToMove }} bikes
                </span>
              </div>

              <div class="space-y-2">
                <div class="flex items-center gap-2">
                  <svg
                    class="w-4 h-4 text-green-600"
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
                  <span class="text-sm font-medium text-gray-700 truncate">{{
                    task.from.name
                  }}</span>
                </div>

                <div class="flex items-center justify-center">
                  <svg
                    class="w-5 h-5 text-gray-400"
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

                <div class="flex items-center gap-2">
                  <svg
                    class="w-4 h-4 text-red-600"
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
                  <span class="text-sm font-medium text-gray-700 truncate">{{ task.to.name }}</span>
                </div>
              </div>

              <div
                :class="[
                  'mt-3 pt-3 border-t text-xs text-gray-500 text-center',
                  activeTab === 'suggested' ? 'border-purple-200' : 'border-orange-200',
                ]"
              >
                Drop employee here to assign
              </div>
            </div>
          </div>

          <div
            v-if="!displayTasks || displayTasks.length === 0"
            class="text-center text-gray-400 py-16"
          >
            <svg
              class="w-16 h-16 mx-auto mb-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              ></path>
            </svg>
            <p class="text-lg">
              <span v-if="activeTab === 'suggested'">No suggested tasks available</span>
              <span v-else>No unassigned tasks</span>
            </p>
            <p v-if="activeTab === 'suggested'" class="text-sm mt-2">
              All stations are in optimal condition
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Task Details Modal -->
    <div
      v-if="showDetailsModal && selectedTask"
      @click="closeModals"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <div
        @click.stop
        class="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 class="text-xl font-bold text-gray-900">
            <span v-if="selectedTask.id">Task #{{ selectedTask.id }}</span>
            <span v-else>Suggested Task Details</span>
          </h3>
          <button
            @click="closeModals"
            class="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="p-6 space-y-6">
          <!-- Priority & Distance Info (for suggested tasks) -->
          <div v-if="!selectedTask.id" class="flex gap-4">
            <div class="flex-1 bg-purple-50 rounded-lg p-4">
              <div class="text-sm text-purple-600 font-medium mb-1">Priority Score</div>
              <div class="text-2xl font-bold text-purple-700">{{ selectedTask.priority }}</div>
            </div>
            <div class="flex-1 bg-blue-50 rounded-lg p-4">
              <div class="text-sm text-blue-600 font-medium mb-1">Distance</div>
              <div class="text-2xl font-bold text-blue-700">{{ selectedTask.distance }} km</div>
            </div>
            <div class="flex-1 bg-indigo-50 rounded-lg p-4">
              <div class="text-sm text-indigo-600 font-medium mb-1">Bikes to Move</div>
              <div class="text-2xl font-bold text-indigo-700">{{ selectedTask.bikesToMove }}</div>
            </div>
          </div>

          <!-- From Station -->
          <div class="border border-gray-200 rounded-lg p-4">
            <div class="flex items-center gap-2 mb-3">
              <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
              <h4 class="font-semibold text-gray-900">From Station</h4>
            </div>
            <div class="space-y-2 ml-7">
              <div>
                <span class="text-sm text-gray-500">Name:</span>
                <span class="ml-2 font-medium text-gray-900">{{ selectedTask.from.name }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Address:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.from.address }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Area:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.from.area }}</span>
              </div>
              <div class="flex items-center gap-4 mt-3">
                <div class="flex items-center gap-2">
                  <span class="text-sm text-gray-500">Total Capacity:</span>
                  <span class="text-lg font-semibold text-gray-900">{{ selectedTask.from.id }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Arrow -->
          <div class="flex justify-center">
            <svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
            </svg>
          </div>

          <!-- To Station -->
          <div class="border border-gray-200 rounded-lg p-4">
            <div class="flex items-center gap-2 mb-3">
              <svg class="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
              <h4 class="font-semibold text-gray-900">To Station</h4>
            </div>
            <div class="space-y-2 ml-7">
              <div>
                <span class="text-sm text-gray-500">Name:</span>
                <span class="ml-2 font-medium text-gray-900">{{ selectedTask.to.name }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Address:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.to.address }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Area:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.to.area }}</span>
              </div>
              <div class="flex items-center gap-4 mt-3">
                <div class="flex items-center gap-2">
                  <span class="text-sm text-gray-500">Total Capacity:</span>
                  <span class="text-lg font-semibold text-gray-900">{{ selectedTask.to.id }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Task Modal -->
    <div
      v-if="showCreateModal"
      @click="closeModals"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <div
        @click.stop
        class="bg-white rounded-xl shadow-2xl max-w-lg w-full"
      >
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 class="text-xl font-bold text-gray-900">Create New Task</h3>
          <button
            @click="closeModals"
            class="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="p-6">
          <form @submit.prevent="createTaskManually" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                From Station *
              </label>
              <select
                v-model="createForm.fromId"
                required
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Select a station</option>
                <option v-for="station in stations" :key="station.id" :value="station.id">
                  {{ station.name }} - {{ station.area }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                To Station *
              </label>
              <select
                v-model="createForm.toId"
                required
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Select a station</option>
                <option v-for="station in stations" :key="station.id" :value="station.id">
                  {{ station.name }} - {{ station.area }}
                </option>
              </select>
            </div>

            <div class="flex gap-3 pt-4">
              <button
                type="button"
                @click="closeModals"
                class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
              >
                Create Task
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Task Details Modal -->
    <div
      v-if="showDetailsModal && selectedTask"
      @click="closeModals"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <div
        @click.stop
        class="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 class="text-xl font-bold text-gray-900">
            <span v-if="selectedTask.id">Task #{{ selectedTask.id }}</span>
            <span v-else>Suggested Task Details</span>
          </h3>
          <button
            @click="closeModals"
            class="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="p-6 space-y-6">
          <!-- Priority & Distance Info (for suggested tasks) -->
          <div v-if="!selectedTask.id" class="flex gap-4">
            <div class="flex-1 bg-purple-50 rounded-lg p-4">
              <div class="text-sm text-purple-600 font-medium mb-1">Priority Score</div>
              <div class="text-2xl font-bold text-purple-700">{{ selectedTask.priority }}</div>
            </div>
            <div class="flex-1 bg-blue-50 rounded-lg p-4">
              <div class="text-sm text-blue-600 font-medium mb-1">Distance</div>
              <div class="text-2xl font-bold text-blue-700">{{ selectedTask.distance }} km</div>
            </div>
            <div class="flex-1 bg-indigo-50 rounded-lg p-4">
              <div class="text-sm text-indigo-600 font-medium mb-1">Bikes to Move</div>
              <div class="text-2xl font-bold text-indigo-700">{{ selectedTask.bikesToMove }}</div>
            </div>
          </div>

          <!-- From Station -->
          <div class="border border-gray-200 rounded-lg p-4">
            <div class="flex items-center gap-2 mb-3">
              <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
              <h4 class="font-semibold text-gray-900">From Station</h4>
            </div>
            <div class="space-y-2 ml-7">
              <div>
                <span class="text-sm text-gray-500">Name:</span>
                <span class="ml-2 font-medium text-gray-900">{{ selectedTask.from.name }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Address:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.from.address }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Area:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.from.area }}</span>
              </div>
            </div>
          </div>

          <!-- Arrow -->
          <div class="flex justify-center">
            <svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
            </svg>
          </div>

          <!-- To Station -->
          <div class="border border-gray-200 rounded-lg p-4">
            <div class="flex items-center gap-2 mb-3">
              <svg class="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
              </svg>
              <h4 class="font-semibold text-gray-900">To Station</h4>
            </div>
            <div class="space-y-2 ml-7">
              <div>
                <span class="text-sm text-gray-500">Name:</span>
                <span class="ml-2 font-medium text-gray-900">{{ selectedTask.to.name }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Address:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.to.address }}</span>
              </div>
              <div>
                <span class="text-sm text-gray-500">Area:</span>
                <span class="ml-2 text-gray-900">{{ selectedTask.to.area }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Task Modal -->
    <div
      v-if="showCreateModal"
      @click="closeModals"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <div
        @click.stop
        class="bg-white rounded-xl shadow-2xl max-w-lg w-full"
      >
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 class="text-xl font-bold text-gray-900">Create New Task</h3>
          <button
            @click="closeModals"
            class="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="p-6">
          <form @submit.prevent="createTaskManually" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                From Station *
              </label>
              <select
                v-model="createForm.fromId"
                required
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Select a station</option>
                <option v-for="station in stations" :key="station.id" :value="station.id">
                  {{ station.name }} - {{ station.area }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">
                To Station *
              </label>
              <select
                v-model="createForm.toId"
                required
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Select a station</option>
                <option v-for="station in stations" :key="station.id" :value="station.id">
                  {{ station.name }} - {{ station.area }}
                </option>
              </select>
            </div>

            <div class="flex gap-3 pt-4">
              <button
                type="button"
                @click="closeModals"
                class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
              >
                Create Task
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
