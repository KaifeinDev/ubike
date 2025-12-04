<script setup lang="ts">
// 1. 改用 useFetch 確保 SSR 和客戶端切換正常 (給予空陣列預設值以免 undefined)
const { data: employees } = await useFetch<any[]>("/api/employee", { default: () => [] });
const { data: unassignedTasks } = await useFetch<any[]>("/api/unassigned-tasks", { default: () => [] });

// 定義表單結構
const form = ref<{ assignedTo: number; task: any | null }>({
  assignedTo: -1, // -1 代表未選擇
  task: null,
});

const isSubmitting = ref(false);
const successMessage = ref("");
const errorMessage = ref("");

const assignTask = async () => {
  // 【關鍵修正 1】: 檢查條件改成 assignedTo (不能是-1) 和 task (不能是 null)
  // 原本的 !form.value.title 會導致錯誤，因為現在沒有 title 這個欄位了
  if (form.value.assignedTo === -1 || !form.value.task) {
    errorMessage.value = "Please fill in all required fields";
    return;
  }

  isSubmitting.value = true;
  errorMessage.value = "";
  successMessage.value = "";

  try {
    const response = await $fetch("/api/assign", {
      method: "POST",
      body: {
        // 轉型成數字 (雖然 v-model 綁定初始值為數字通常沒問題，但轉型比較保險)
        assignedTo: Number(form.value.assignedTo),
        
        // 【關鍵修正 2】: 不要再傳 mockUbikeTask 了，直接傳使用者選到的 task
        task: form.value.task 
      },
    });

    successMessage.value = `Task assigned successfully!`;

    // 【關鍵修正 3】: 重置表單要回到正確的初始狀態
    form.value = {
      assignedTo: -1,
      task: null,
    };

    setTimeout(() => (successMessage.value = ""), 5000);
  } catch (err: any) {
    errorMessage.value = err.data?.message || "Failed to assign task";
    console.error(err);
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
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Assign to Employee *
            </label>
            <select
              v-model="form.assignedTo"
              required
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option :value="-1">Select an employee</option>
              <option v-for="emp in employees" :key="emp.id" :value="emp.id">
                {{ emp.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Select task to assign *
            </label>
            <select
              v-model="form.task"
              required
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option :value="null">Select a task</option>
              <option v-for="task in unassignedTasks" :key="task.id" :value="task">
                {{ task.from.name }} ➝ {{ task.to.name }} (ID: {{ task.id }})
              </option>
            </select>
          </div>

          <div
            v-if="successMessage"
            class="p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm"
          >
            {{ successMessage }}
          </div>

          <div
            v-if="errorMessage"
            class="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm"
          >
            {{ errorMessage }}
          </div>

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
