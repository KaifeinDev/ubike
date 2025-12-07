// server/api/auto-assign.post.ts
import { getPubSubClient } from '../config/pubsub';
// 1. 匯入 Repository：負責寫入任務
import batchCreateAndAssign from '../db/queries/task/batchCreateAndAssign';
// 2. 匯入 Repository：負責讀取員工 (這支檔案你之前有給我看過)
import getAllAvailableEmployees from '../db/queries/employee/getAllAvailableEmployees';

export default defineEventHandler(async (event) => {
  try {
    // 1. 取得「有空」的員工 (呼叫 Repository，而不是直接連 DB)
    const availableEmployees = await getAllAvailableEmployees();

    if (!availableEmployees || availableEmployees.length === 0) {
      return { success: false, message: "目前沒有閒置的人力", assignedCount: 0 };
    }

    // 2. 取得「AI 建議任務」
    // 透過 server-side fetch 呼叫你現有的 API 取得建議列表
    const suggestions = await $fetch<any[]>('/api/generate-suggested-tasks');

    if (!suggestions || suggestions.length === 0) {
      return { success: true, message: "目前系統判斷無需調度", assignedCount: 0 };
    }

    // 3. 在記憶體中排序 (因為 AI 建議通常已經排好了，這裡再保險排一次)
    const sortedSuggestions = suggestions.sort((a, b) => b.priority - a.priority);

    // 4. 進行配對 (Greedy Match)
    const assignments = [];
    const matchCount = Math.min(sortedSuggestions.length, availableEmployees.length);

    for (let i = 0; i < matchCount; i++) {
      const task = sortedSuggestions[i];
      const employee = availableEmployees[i];

      assignments.push({
        fromId: task.from.id,
        toId: task.to.id,
        employeeId: employee.id
      });
    }

    // 5. 呼叫 Repository 執行批次寫入
    const createdTasks = await batchCreateAndAssign(assignments);

    // 6. 發送 Pub/Sub 通知 (Side Effects)
    const config = useRuntimeConfig();
    const pubSubClient = getPubSubClient();

    if (pubSubClient) {
      Promise.allSettled(createdTasks.map(async (result) => {
        try {
          const payload = { 
            id: result.taskId,
            from: { id: result.fromId },
            to: { id: result.toId },
            assigneeId: result.employeeId, 
            status: "assigned" 
          };
          
          await pubSubClient.topic(config.pubsubTopic).publishMessage({
            json: payload,
            attributes: {
              userId: result.employeeId.toString(),
              type: "task-assigned",
            },
          });
        } catch (e) {
          console.error(`PubSub failed for task ${result.taskId}`, e);
        }
      }));
    }

    return {
      success: true,
      message: `成功將 ${assignments.length} 筆高優先級任務指派給員工！`,
      assignedCount: assignments.length,
      details: createdTasks
    };

  } catch (error: any) {
    console.error("Auto-assign error:", error);
    throw createError({ 
      statusCode: 500, 
      message: error.message || "自動分派失敗" 
    });
  }
});
