import db from "../index";
import { TaskDAO } from "../dao/task";

const getAllTasks = async (): Promise<TaskDAO[]> => {
  return db.query.taskTable.findMany({
    with: {
      assignee: true,
      from: true,
      to: true,
    },
  });
};
