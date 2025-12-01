<script setup lang="ts">
import { useTaskNotifications } from "~/composables/useTaskNotifications";

const route = useRoute();
const { tasks, isConnected, error } = useTaskNotifications(route.params.employeeId as string);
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

      <!-- Error Message -->
      <div
        v-if="error"
        class="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm"
      >
        {{ error }}
      </div>

      <!-- Tasks List -->
      <div v-if="tasks.length === 0" class="text-center py-12">
        <div class="text-gray-400 text-6xl mb-4">📋</div>
        <p class="text-gray-600 text-lg">No tasks assigned yet</p>
        <p class="text-gray-500 text-sm mt-2">New tasks will appear here automatically</p>
      </div>

      <div v-else class="space-y-4" />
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
