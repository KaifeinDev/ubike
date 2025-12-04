import { getPubSubClient } from '../config/pubsub'
import type { Task } from '#shared/types/task'
import updateTaskAssignee from '../db/queries/task/updateTaskAssignee'
import { isTask } from '../utils/validation'
import markEmployeeUnavailable from '../db/queries/employee/markEmployeeUnavailable'

export default defineEventHandler(async (event) => {
// 1. 讀取與驗證資料
  const body = await readBody(event);
  
  // 解構取得 task 和 assigneeId
  const { assigneeId, task } = validateBody(body);

  // 2. 更新資料庫
  try {
    console.log(`正在指派任務 ${task.id} 給員工 ${assigneeId}...`);
    
    // 傳入符合原本 updateTaskAssignee 預期的格式
    await updateTaskAssignee({ assigneeId, task });
    await markEmployeeUnavailable(assigneeId);
    
    console.log("資料庫更新成功！");
  } catch (error) {
    console.error("Error updating task assignee in DB:", error);
    // 如果資料庫失敗，就拋出錯誤，不要繼續往下跑 Pub/Sub
    throw createError({
      statusCode: 500,
      message: "Database update failed",
    });
  }

  // 3. 發送 Pub/Sub (解除註解並修正變數)
  const config = useRuntimeConfig();
  const pubSubClient = getPubSubClient();

  if (!pubSubClient) {
      console.error("PubSub Client 未初始化，請檢查 .env 設定");
      return { success: true, message: "DB updated but PubSub skipped (Client missing)" };
  }

  try {
    // 構造要發送的完整物件 (把 assigneeId 塞進去)
    const payload = {
        ...task,
        assignee: { id: assigneeId }
    };

    const messageId = await pubSubClient.topic(config.pubsubTopic).publishMessage({
      json: payload,
      attributes: {
        userId: assigneeId.toString(), // 修正變數名稱
        type: "task-assigned",
      },
    });

    console.log(`✅ Message ${messageId} published for user ${assigneeId}`);

    return {
      success: true,
      task: payload,
      messageId,
    };
  } catch (error) {
    console.error("Error publishing to Pub/Sub:", error);
    throw createError({
      statusCode: 500,
      message: "Failed to publish task",
    });
  }
});

const validateBody = (body: any): { assigneeId: number; task: Task } => {
  // Basic presence checks
  if (!body || typeof body !== 'object') {
    throw createError({
      statusCode: 400,
      message: 'Request body must be an object',
    })
  }

  const assignedTo = parseInt(body.assignedTo)
  const task = body.task

  if (typeof assignedTo !== 'number') {
    throw createError({
      statusCode: 400,
      message: 'Missing or invalid `assignedTo` (employee id) field',
    })
  }

  if (!task || typeof task !== 'object') {
    throw createError({
      statusCode: 400,
      message: 'Missing or invalid `task` object',
    })
  }

  if (!isTask(task)) {
    throw createError({
      statusCode: 400,
      message:
        '`task` is missing required fields or has invalid field types. Expected { id:number, from:Station, to:Station, assignee?:Employee }',
    })
  }

  const resultTask: Task = {
    id: task.id,
    from: task.from,
    to: task.to,
  } as Task

  return { assigneeId: assignedTo, task: resultTask }
}
