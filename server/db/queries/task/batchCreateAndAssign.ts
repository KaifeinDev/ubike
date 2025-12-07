// server/db/queries/task/batchCreateAndAssign.ts
import prisma from "../..";

// 定義輸入的結構
interface AssignmentPlan {
  fromId: number;
  toId: number;
  employeeId: number;
}

export default async function batchCreateAndAssign(assignments: AssignmentPlan[]) {
  // 使用 Transaction 確保這批分派「要嘛全成功，要嘛全失敗」
  // 並且確保員工狀態同步更新
  return await prisma.$transaction(async (tx) => {
    const results = [];

    for (const plan of assignments) {
      // 1. 建立任務 (Create Task)
      const newTask = await tx.task.create({
        data: {
          fromId: plan.fromId,
          toId: plan.toId,
          assigneeId: plan.employeeId, // 直接指派
          // created_at 會自動產生
          // finished 預設是 false
        }
      });

      // 2. 將員工標記為忙碌 (Mark Employee Unavailable)
      await tx.employee.update({
        where: { id: plan.employeeId },
        data: { available: false }
      });

      results.push({
        taskId: newTask.id,
        employeeId: plan.employeeId,
        fromId: plan.fromId,
        toId: plan.toId
      });
    }

    return results;
  });
}
