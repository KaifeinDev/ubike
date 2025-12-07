import getEmployeeFinishedTasksToday from "../db/queries/task/getEmployeeFinishedTasksToday";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const employeeId = parseInt(body.id, 10);

  if (Number.isNaN(employeeId) || employeeId <= 0) {
    throw createError({
      statusCode: 400,
      message: "Invalid employee ID",
    });
  }

  return await getEmployeeFinishedTasksToday(employeeId);
});
