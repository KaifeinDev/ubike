import { createError, readBody } from "h3";
import getCurrentTask from "../db/queries/employee/getCurrentTask";

export default eventHandler(async (event) => {
  const body = await readBody(event);

  if (!body || typeof body !== "object") {
    throw createError({ statusCode: 400, statusMessage: "Request body must be a JSON object" });
  }

  const { id } = body as { id?: unknown };

  if (id === undefined || id === null) {
    throw createError({ statusCode: 400, statusMessage: "Missing required field: id" });
  }

  const employeeId = Number(id);
  if (!Number.isInteger(employeeId) || employeeId <= 0) {
    throw createError({ statusCode: 400, statusMessage: "Invalid id: must be a positive integer" });
  }

  try {
    const task = await getCurrentTask(employeeId);
    // return the task (or null if none)
    return task ?? null;
  } catch (err) {
    throw createError({ statusCode: 500, statusMessage: "Failed to retrieve current task" });
  }
});
