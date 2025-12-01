import { Employee } from "~~/shared/types/employee";
import { Task } from "~~/shared/types/task";
import db from "..";
import { taskTable } from "../schema";
import { eq } from "drizzle-orm";

export const updateTaskAssignee = async (task: Task) => {
  db.update(taskTable).set({ assignee: task.assignee.id }).where(eq(taskTable.id, task.id));
};
