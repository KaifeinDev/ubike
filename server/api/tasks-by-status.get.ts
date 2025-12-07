import getTodayAllTasks from "../db/queries/task/getTodayAllTasks";

export default defineEventHandler(async (_) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allTasks = await getTodayAllTasks(today);

  const unassigned = allTasks.filter((task) => task.assignee === null);
  const ongoing = allTasks.filter((task) => task.assignee !== null && !task.finished);
  const finished = allTasks.filter((task) => task.finished);

  return {
    unassigned,
    ongoing,
    finished,
    total: allTasks.length,
  };
});
