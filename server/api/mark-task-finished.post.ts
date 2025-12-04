import markEmployeeAvailable from "../db/queries/employee/markEmployeeAvailable";
import markTaskFinished from "../db/queries/task/markTaskFinished";

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { taskId } = validateBody(body);

    // Mark the task finished and include related relations (assignee, from, to)
    const task = await markTaskFinished(taskId);

    // If the task has an assignee, mark that employee available
    if (task && (task as any).assignee && (task as any).assignee.id) {
      await markEmployeeAvailable((task as any).assignee.id);
    }

    return {
      success: true,
      task,
    };
  } catch (error: any) {
    console.error("Error marking task finished in DB:", error);

    // Re-throw HTTP errors thrown by validateBody so the framework preserves the status code.
    if (error && (error.statusCode || error.status)) {
      throw error;
    }

    throw createError({
      statusCode: 500,
      message: "Failed to mark task as finished",
    });
  }
});

const validateBody = (body: any): { taskId: number } => {
  if (!body || typeof body !== "object") {
    throw createError({
      statusCode: 400,
      message: "Request body must be an object",
    });
  }

  const taskId = parseInt(body.taskId, 10);

  if (Number.isNaN(taskId) || taskId <= 0) {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `taskId` field",
    });
  }

  return { taskId };
};
