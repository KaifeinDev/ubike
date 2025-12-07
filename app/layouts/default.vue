<script setup lang="ts">
// 1. 取得員工列表
const employees = ref<any[]>([]); // 存放員工列表

// 控制側邊欄收合
const isCollapsed = ref(false);

// 控制底部員工選單是否開啟
const showEmployeeMenu = ref(false);

const currentEmployee = useState('currentUser', () => null);

onMounted(async () => {
  try {
    // 【關鍵】加上 ?all=true，呼叫後端取得「所有」員工 (包含忙碌中)
    const data = await $fetch('/api/employee?all=true');
    employees.value = data;

    // 如果抓到了人，且目前沒有選人，就預設選第一個
    if (data && data.length > 0 && !currentEmployee.value) {
      currentEmployee.value = data[0];
    }
  } catch (e) {
    console.error(" Sidebar: 抓取員工失敗", e);
  }
});

// 切換員工函式
const switchEmployee = (emp: any) => {
  currentEmployee.value = emp;
  showEmployeeMenu.value = false; // 關閉選單
  
  // 如果你希望切換身分後，自動跳轉到該員工的個人頁面，請把下面這行註解打開：
  navigateTo(`/employee/${emp.id}`);
};
</script>

<template>
  <div class="flex h-screen bg-gray-100">
    
    <aside 
      class="bg-gray-900 text-white flex flex-col shadow-xl z-10 transition-all duration-300 ease-in-out flex-shrink-0"
      :class="isCollapsed ? 'w-20' : 'w-64'"
    >
      
      <div class="h-16 flex items-center justify-between px-4 border-b border-gray-800">
        <span 
          v-show="!isCollapsed" 
          class="text-xl font-bold tracking-wider text-blue-400 whitespace-nowrap overflow-hidden transition-all duration-300"
        >
          Ubike Admin
        </span>

        <button 
          @click="isCollapsed = !isCollapsed"
          class="p-2 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors focus:outline-none"
          title="Toggle Sidebar"
        >
          <svg v-if="!isCollapsed" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"></path></svg>
          <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path></svg>
        </button>
      </div>

      <nav class="flex-1 py-6 px-3 space-y-2 overflow-y-auto overflow-x-hidden">
        
        <NuxtLink 
          to="/" 
          class="flex items-center px-4 py-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-gray-800 hover:text-white group relative"
          active-class="bg-blue-600 text-white shadow-md hover:bg-blue-700"
        >
          <svg class="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
          <span class="font-medium ml-3 whitespace-nowrap transition-opacity duration-300" :class="isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'">Home</span>
          <div v-if="isCollapsed" class="absolute left-16 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none whitespace-nowrap shadow-lg border border-gray-700">Home</div>
        </NuxtLink>

        <NuxtLink 
          to="/status" 
          class="flex items-center px-4 py-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-gray-800 hover:text-white group relative"
          active-class="bg-blue-600 text-white shadow-md hover:bg-blue-700"
        >
          <svg class="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
          <span class="font-medium ml-3 whitespace-nowrap transition-opacity duration-300" :class="isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'">即時儀表板</span>
          <div v-if="isCollapsed" class="absolute left-16 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none whitespace-nowrap shadow-lg border border-gray-700">即時儀表板</div>
        </NuxtLink>

        <NuxtLink 
          to="/manager" 
          class="flex items-center px-4 py-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-gray-800 hover:text-white group relative"
          active-class="bg-blue-600 text-white shadow-md hover:bg-blue-700"
        >
          <svg class="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
          <span class="font-medium ml-3 whitespace-nowrap transition-opacity duration-300" :class="isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'">人員調度</span>
          <div v-if="isCollapsed" class="absolute left-16 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none whitespace-nowrap shadow-lg border border-gray-700">人員調度</div>
        </NuxtLink>

        <NuxtLink 
          v-if="currentEmployee"
          :to="`/employee/${currentEmployee.id}`" 
          class="flex items-center px-4 py-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-gray-800 hover:text-white group relative"
          active-class="bg-blue-600 text-white shadow-md hover:bg-blue-700"
        >
          <svg class="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg>
          <span class="font-medium ml-3 whitespace-nowrap transition-opacity duration-300" :class="isCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'">我的任務</span>
          <div v-if="isCollapsed" class="absolute left-16 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none whitespace-nowrap shadow-lg border border-gray-700">我的任務</div>
        </NuxtLink>

      </nav>

      <div class="relative border-t border-gray-800">
        
        <div v-if="showEmployeeMenu" class="absolute bottom-full left-0 w-full bg-gray-800 border-t border-gray-700 shadow-2xl z-20 max-h-64 overflow-y-auto">
          <div class="p-2">
            <p class="px-2 py-1 text-xs text-gray-500 uppercase font-semibold">Switch User</p>
            <button
              v-for="emp in employees"
              :key="emp.id"
              @click="switchEmployee(emp)"
              class="w-full text-left px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white flex items-center gap-2"
              :class="{'bg-gray-700 text-white': currentEmployee?.id === emp.id}"
            >
              <div class="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center text-xs">
                {{ emp.name.charAt(0) }}
              </div>
              {{ emp.name }}
            </button>
          </div>
        </div>

        <button 
          @click="showEmployeeMenu = !showEmployeeMenu"
          class="w-full p-4 flex items-center gap-3 hover:bg-gray-800 transition-colors focus:outline-none"
          :class="{'justify-center': isCollapsed}"
          title="Switch User"
        >
          <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex flex-shrink-0 items-center justify-center text-sm font-bold shadow-lg">
            {{ currentEmployee ? currentEmployee.name.charAt(0) : '?' }}
          </div>
          <div :class="isCollapsed ? 'hidden' : 'block text-left'">
            <p class="text-sm font-medium whitespace-nowrap">
              {{ currentEmployee ? currentEmployee.name : 'Select User' }}
            </p>
            <p class="text-xs text-gray-400 whitespace-nowrap flex items-center gap-1">
              Employee #{{ currentEmployee ? currentEmployee.id : '-' }}
              <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            </p>
          </div>
        </button>
      </div>

    </aside>

    <main class="flex-1 overflow-y-auto relative transition-all duration-300">
      <slot />
    </main>
  </div>
</template>
