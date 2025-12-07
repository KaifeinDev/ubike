import createTask from "../db/queries/task/createTask";

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const { fromId, toId } = validateBody(body);

    const task = await createTask({ fromId, toId });

    return {
      success: true,
      task,
    };
  } catch (error: any) {
    console.error("Error creating task in DB:", error);

    // If it's an HTTP error produced by validateBody, rethrow so the framework handles the status code.
    if (error && (error.statusCode || error.status)) {
      throw error;
    }

    throw createError({
      statusCode: 500,
      message: "Failed to create task",
    });
  }
});

const validateBody = (body: any): { fromId: number; toId: number } => {
  if (!body || typeof body !== "object") {
    throw createError({
      statusCode: 400,
      message: "Request body must be an object",
    });
  }

  const fromId = parseInt(body.fromId, 10);
  const toId = parseInt(body.toId, 10);

  if (Number.isNaN(fromId) || fromId <= 0) {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `fromId` (station id) field",
    });
  }

  if (Number.isNaN(toId) || toId <= 0) {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `toId` (station id) field",
    });
  }

  return { fromId, toId };
};
