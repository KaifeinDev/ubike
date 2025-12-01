<script setup lang="ts">
const employees = await $fetch<{ id: string; name: string }[]>("/api/employee");

const form = ref({
  assignedTo: "",
  task: "",
});

const isSubmitting = ref(false);
const successMessage = ref("");
const errorMessage = ref("");

const assignTask = async () => {
  if (!form.value.assignedTo || !form.value.task) {
    errorMessage.value = "Please fill in all required fields";
    return;
  }

  isSubmitting.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    const response = await $fetch("/api/assign", {
      method: "POST",
      body: form.value,
    });

    successMessage.value = `Task assigned successfully! (ID: ${response.messageId})`;

    // Reset form
    form.value = {
      assignedTo: "",
      task: "",
    };

    setTimeout(() => (successMessage.value = ""), 5000);
  } catch (err: any) {
    errorMessage.value = err.data?.message || "Failed to assign task";
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen bg-gray-50 py-12 px-4">
    <div class="max-w-2xl mx-auto">
      <h1 class="text-3xl font-bold text-gray-900 mb-8">Manager Dashboard</h1>

      <div class="bg-white rounded-lg shadow-md p-6">
        <h2 class="text-xl font-semibold mb-6">Assign New Task</h2>

        <form class="space-y-4" @submit.prevent="assignTask">
          <!-- Employee Selection -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Assign to Employee *
            </label>
            <select
              v-model="form.assignedTo"
              required
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select an employee</option>
              <option v-for="emp in employees" :key="emp.id" :value="emp.id">
                {{ emp.name }}
              </option>
            </select>
          </div>

          <!-- Task Title -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2"> Task Title * </label>
            <input
              v-model="form.title"
              type="text"
              required
              placeholder="e.g., Complete quarterly report"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
          </div>

          <!-- Description -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2"> Description </label>
            <textarea
              v-model="form.description"
              rows="3"
              placeholder="Additional details..."
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <!-- Priority -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2"> Priority </label>
            <div class="flex gap-4">
              <label class="flex items-center">
                <input v-model="form.priority" type="radio" value="low" class="mr-2" >
                <span class="text-sm">Low</span>
              </label>
              <label class="flex items-center">
                <input v-model="form.priority" type="radio" value="medium" class="mr-2" >
                <span class="text-sm">Medium</span>
              </label>
              <label class="flex items-center">
                <input v-model="form.priority" type="radio" value="high" class="mr-2" >
                <span class="text-sm">High</span>
              </label>
            </div>
          </div>

          <!-- Success Message -->
          <div
            v-if="successMessage"
            class="p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm"
          >
            {{ successMessage }}
          </div>

          <!-- Error Message -->
          <div
            v-if="errorMessage"
            class="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm"
          >
            {{ errorMessage }}
          </div>

          <!-- Submit Button -->
          <button
            type="submit"
            :disabled="isSubmitting"
            class="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {{ isSubmitting ? "Assigning..." : "Assign Task" }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
