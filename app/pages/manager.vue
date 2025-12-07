<script setup lang="ts">
// 1. Employee
const { data: employees, refresh: refreshEmployees } = await useFetch<any[]>("/api/employee", {
  default: () => [],
});

// 2. Unassigned Tasks
const { data: unassignedTasks, refresh: refreshTasks } = await useFetch<any[]>(
  "/api/unassigned-tasks",
  { default: () => [] },
);

// 3. AI Suggestions
const {
  data: suggestedTasks,
  refresh: refreshSuggestedTasks,
  pending: loadingSuggestions,
} = await useFetch<any[]>("/api/generate-suggested-tasks", { 
  default: () => [],
  lazy: true, 
  server: false 
});

const successMessage = ref("");
const errorMessage = ref("");
const draggedEmployee = ref<any>(null);
const activeTab = ref<"existing" | "suggested">("suggested");
const selectedTask = ref<any>(null);
const showDetailsModal = ref(false);
const showCreateModal = ref(false);
const createForm = ref({ fromId: '', toId: '' });
const stations = ref<any[]>([]);

// Fetch stations
const loadStations = async () => {
  try {
    const response = await $fetch<any[]>('/api/pred?withDepot=true');
    // API 現在會回傳包含總站的完整列表，且 ID 都是正確的
    stations.value = (response || []).map(s => ({
      ...s,
      name: s.displayName || s.station || 'Unknown'
    }));
  } catch (error) { /* ... */ }
};
onMounted(() => {
  loadStations();
});

// Helper: 狀態判斷
const isStationEmpty = (s: any) => s.current_bikes < 3;
const isStationFull = (s: any) => s.current_bikes > s.total_spaces - 3;

// 邏輯：只要不是 Empty 就可以當作起點 (要有車才能調)
const sortedFromStations = computed(() => {
  return stations.value
    .filter(s => s.isDepot || (!isStationEmpty(s) && s.current_bikes > 0))
    .sort((a, b) => {
      // 如果是總站，直接排最前面
      if (a.isDepot) return -1;
      if (b.isDepot) return 1;

      // 一般邏輯：車多的排前面 (降冪)
      return b.current_bikes - a.current_bikes;
    });
});

// 邏輯：只要不是 Full 就可以當作終點 (要有位子才能還)
const sortedToStations = computed(() => {
  return stations.value
    .filter(s => s.isDepot || (!isStationFull(s) && s.current_bikes < s.total_spaces))
    .sort((a, b) => {
      // 如果是總站，直接排最前面
      if (a.isDepot) return -1;
      if (b.isDepot) return 1;

      // 一般邏輯：車少的排前面 (升冪)
      return a.current_bikes - b.current_bikes;
    });
});

// Combine tasks
const displayTasks = computed(() => {
  if (activeTab.value === "existing") {
    return unassignedTasks.value || [];
  }
  return suggestedTasks.value || [];
});

// Modals control
const showTaskDetails = (task: any) => {
  selectedTask.value = task;
  showDetailsModal.value = true;
};

const closeModals = () => {
  showDetailsModal.value = false;
  showCreateModal.value = false;
  selectedTask.value = null;
  createForm.value = { fromId: '', toId: '' };
};

// Create Task Logic
const createTaskManually = async () => {
    if (createForm.value.fromId === "" || createForm.value.toId === "") {
    errorMessage.value = "Please select both from and to stations";
    // ...
    return;
  }

  if (Number(createForm.value.fromId) === Number(createForm.value.toId)) {
    errorMessage.value = "Source and Destination cannot be the same station!";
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
    closeModals();
    await refreshTasks();
    activeTab.value = 'existing'; 
    setTimeout(() => (successMessage.value = ""), 3000);
  } catch (err: any) {
    console.error("Error creating task:", err);
    errorMessage.value = err.data?.message || "Failed to create task";
    setTimeout(() => (errorMessage.value = ""), 5000);
  }
};

// Drag & Drop
const onDragStart = (employee: any) => { draggedEmployee.value = employee; };
const onDragEnd = () => { draggedEmployee.value = null; };
const onDragOver = (event: DragEvent) => { event.preventDefault(); };

const onDrop = async (event: DragEvent, task: any) => {
  event.preventDefault();
  if (!draggedEmployee.value) return;
  const employeeName = draggedEmployee.value.name;

  try {
    let response;
    if (task.id) {
      response = await $fetch("/api/assign", {
        method: "POST",
        body: { assignedTo: draggedEmployee.value.id, task: task },
      });
    } else {
      response = await $fetch("/api/create-and-assign-task", {
        method: "POST",
        body: { assignedTo: draggedEmployee.value.id, fromId: task.from.id, toId: task.to.id },
      });
    }
    successMessage.value = `Task assigned to ${employeeName} successfully!`;
    await refreshTasks();
    await refreshEmployees();
    await refreshSuggestedTasks();
    setTimeout(() => (successMessage.value = ""), 3000);
  } catch (err: any) {
    errorMessage.value = err.data?.message || "Failed to assign task";
    setTimeout(() => (errorMessage.value = ""), 5000);
  } finally {
    draggedEmployee.value = null;
  }
};

// Helper: Label Display
const getStationLabel = (station: any) => {
  if (station.isDepot) return `🏢 ${station.name} (Unlimited)`;

  const ratio = station.current_bikes / station.total_spaces;
  let statusIcon = '';
  
  if (station.current_bikes < 3) statusIcon = '🔴';
  else if (station.current_bikes > station.total_spaces - 3) statusIcon = '🟠';
  else statusIcon = '🟢';
  
  return `${statusIcon} ${station.name} (${station.current_bikes}/${station.total_spaces})`;
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-6">
    <div class="flex justify-between items-center mb-6">
      <h1 class="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
      <button
        @click="showCreateModal = true"
        class="px-4 py-2 rounded-lg font-medium text-sm transition-all bg-green-600 text-white hover:bg-green-700 shadow-md flex items-center gap-2"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
        </svg>
        Create Task manually
      </button>
    </div>

    <div v-if="successMessage" class="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 flex items-center gap-2">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
      {{ successMessage }}
    </div>
    <div v-if="errorMessage" class="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-center gap-2">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
      {{ errorMessage }}
    </div>

    <div class="flex gap-6 h-[calc(100vh-8rem)]">
      <div class="w-80 bg-white rounded-lg shadow-md p-4 flex flex-col">
        <h2 class="text-xl font-semibold mb-4 text-gray-800">Available Employees</h2>
        <div class="flex-1 overflow-y-auto space-y-2">
           <div v-for="employee in employees" :key="employee.id" draggable="true" @dragstart="onDragStart(employee)" @dragend="onDragEnd" class="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg cursor-move hover:bg-blue-100 hover:border-blue-400 transition-all">
             <div class="flex items-center gap-3">
               <div class="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">{{ employee.name.charAt(0).toUpperCase() }}</div>
               <div><div class="font-medium text-gray-900">{{ employee.name }}</div><div class="text-xs text-gray-500">ID: {{ employee.id }}</div></div>
             </div>
           </div>
           <div v-if="!employees || employees.length === 0" class="text-center text-gray-400 py-8">No employees available</div>
        </div>
      </div>

      <div class="flex-1 bg-white rounded-lg shadow-md p-4 flex flex-col">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-semibold text-gray-800">Task Assignment</h2>
          <div class="flex gap-2">
            <button @click="activeTab = 'suggested'" :class="['px-4 py-2 rounded-lg font-medium text-sm transition-all', activeTab === 'suggested' ? 'bg-purple-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200']">
              AI Suggested <span v-if="loadingSuggestions" class="ml-2 inline-block animate-spin">⟳</span><span v-else-if="suggestedTasks" class="ml-2 px-2 py-0.5 rounded-full text-xs bg-white/20">{{ suggestedTasks.length }}</span>
            </button>
            <button @click="activeTab = 'existing'" :class="['px-4 py-2 rounded-lg font-medium text-sm transition-all', activeTab === 'existing' ? 'bg-orange-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200']">
              Existing Tasks <span v-if="unassignedTasks" class="ml-2 px-2 py-0.5 rounded-full text-xs bg-white/20">{{ unassignedTasks.length }}</span>
            </button>
          </div>
        </div>
        
        <div class="flex-1 overflow-y-auto">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div
              v-for="(task, index) in displayTasks"
              :key="task.id || `suggested-${index}`"
              @dragover="onDragOver"
              @drop="onDrop($event, task)"
              :class="[
                'p-4 rounded-lg hover:shadow-lg transition-all border-2 relative',
                activeTab === 'suggested'
                  ? 'bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-200 hover:border-purple-400'
                  : 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200 hover:border-orange-400',
              ]"
            >
               <div class="flex justify-between items-start mb-3">
                 <div>
                    <div :class="['font-bold text-sm', activeTab === 'suggested' ? 'text-purple-700' : 'text-orange-700']">
                        {{ task.id ? `Task #${task.id}` : 'Suggested Task' }}
                    </div>
                    <div v-if="!task.id && task.distance" class="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path></svg>
                        {{ task.distance }} km
                    </div>
                 </div>
                 <div class="flex flex-col items-end gap-1">
                     <span :class="['text-xs px-2 py-0.5 rounded-full font-medium', activeTab === 'suggested' ? 'bg-purple-200 text-purple-800' : 'bg-orange-200 text-orange-800']">
                         {{ task.id ? 'Unassigned' : `Priority: ${task.priority}` }}
                     </span>
                     <button @click.stop="showTaskDetails(task)" class="text-gray-400 hover:text-gray-600"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></button>
                 </div>
               </div>

               <div class="space-y-2 text-sm bg-white/50 p-2 rounded border border-black/5">
                 <div class="flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                    <span class="text-gray-500 text-xs w-8">From</span>
                    <strong class="text-gray-800 truncate">{{ task.from.name }}</strong>
                 </div>
                 <div class="flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    <span class="text-gray-500 text-xs w-8">To</span>
                    <strong class="text-gray-800 truncate">{{ task.to.name }}</strong>
                 </div>
               </div>

               <div v-if="!task.id && task.bikesToMove" class="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-purple-700 bg-purple-100 py-1 rounded">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                  Move {{ task.bikesToMove }} bikes
               </div>

               <div class="mt-3 text-center text-xs text-gray-400 border-t border-gray-200 pt-2 border-dashed">
                 Drop employee here to assign
               </div>
            </div>
            
            <div v-if="displayTasks.length === 0" class="text-center text-gray-400 py-10 col-span-full">
                <p>No tasks available</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="showCreateModal"
      @click="closeModals"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <div @click.stop class="bg-white rounded-xl shadow-2xl max-w-lg w-full">
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 class="text-xl font-bold text-gray-900">Create New Task</h3>
          <button @click="closeModals" class="p-2 hover:bg-gray-100 rounded-full transition-colors">✕</button>
        </div>

        <div class="p-6">
          <div class="bg-blue-50 p-3 rounded-lg text-sm text-blue-700 mb-4 border border-blue-100">
             <strong>Tip:</strong> Move bikes from <span class="font-bold text-orange-600">Full/Normal</span> to <span class="font-bold text-green-600">Empty/Normal</span>.
          </div>

          <form @submit.prevent="createTaskManually" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">From Station *</label>
              <select v-model="createForm.fromId" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500">
                <option value="">Select source...</option>
                <option v-for="station in sortedFromStations" :key="station.id" :value="station.id">
                  {{ getStationLabel(station) }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">To Station *</label>
              <select v-model="createForm.toId" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500">
                <option value="">Select destination...</option>
                <option v-for="station in sortedToStations" :key="station.id" :value="station.id">
                  {{ getStationLabel(station) }}
                </option>
              </select>
            </div>
            
            <div v-if="createForm.fromId && createForm.toId && Number(createForm.fromId) === Number(createForm.toId)" class="text-red-500 text-sm font-medium">
              ⚠️ Cannot move bikes to the same station.
            </div>

            <div class="flex gap-3 pt-4">
              <button type="button" @click="closeModals" class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50">Cancel</button>
              <button type="submit" :disabled="!createForm.fromId === '' || !createForm.toId === '' || Number(createForm.fromId) === Number(createForm.toId)" class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-400">Create Task</button>
            </div>
          </form>
        </div>
      </div>
    </div>
    
    <div v-if="showDetailsModal && selectedTask" @click="closeModals" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div @click.stop class="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
             <div class="p-6">
                <h3 class="text-xl font-bold mb-4">Task Details</h3>
                <div class="space-y-4">
                     <div><strong>From:</strong> {{ selectedTask.from.name }}</div>
                     <div><strong>To:</strong> {{ selectedTask.to.name }}</div>
                     <div v-if="!selectedTask.id"><strong>Priority:</strong> {{ selectedTask.priority }}</div>
                     <div v-if="!selectedTask.id"><strong>Bikes to Move:</strong> {{ selectedTask.bikesToMove }}</div>
                </div>
                <button @click="closeModals" class="mt-6 w-full py-2 bg-gray-100 rounded hover:bg-gray-200">Close</button>
             </div>
        </div>
    </div>
  </div>
</template>
