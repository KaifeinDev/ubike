import { getPubSubClient } from "../config/pubsub";
import type { Task } from "#shared/types/task";
import { updateTaskAssignee } from "../db/queries/updateTaskAssignee";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const task: Task = await validateBody(body);

  // persist assignment in DB
  await updateTaskAssignee(task);

  // Publish to Pub/Sub
  const config = useRuntimeConfig();
  const pubSubClient = getPubSubClient();

  try {
    const messageId = await pubSubClient.topic(config.pubsubTopic).publishMessage({
      json: task,
      attributes: {
        userId: task.assignee.id.toString(),
        type: "task-assigned",
      },
    });

    console.log(`Message ${messageId} published for user ${task.assignee.id}`);

    return {
      success: true,
      task,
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

const validateBody = async (body: any): Promise<Task> => {
  // Basic presence checks
  if (!body || typeof body !== "object") {
    throw createError({
      statusCode: 400,
      message: "Request body must be an object",
    });
  }

  const assignedTo = body.assignedTo;
  const task = body.task;

  if (typeof assignedTo !== "number") {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `assignedTo` (employee id) field",
    });
  }

  if (!task || typeof task !== "object") {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `task` object",
    });
  }

  if (!isTask(task)) {
    throw createError({
      statusCode: 400,
      message:
        "`task` is missing required fields or has invalid field types. Expected { id:number, from:Station, to:Station, assignee?:Employee }",
    });
  }

  // Build a Task object that is safe to pass to updateTaskAssignee
  const assignee =
    task.assignee && typeof task.assignee === "object"
      ? {
          id: task.assignee.id,
          name: typeof task.assignee.name === "string" ? task.assignee.name : "",
          available: typeof task.assignee.available === "boolean" ? task.assignee.available : false,
        }
      : {
          id: assignedTo,
          name: "",
          available: false,
        };

  const resultTask: Task = {
    id: task.id,
    from: task.from,
    to: task.to,
    assignee,
  } as Task;

  return resultTask;
};

// Runtime validators for Task, Station and Employee shapes
const isStation = (s: any): boolean => {
  return (
    s &&
    typeof s === "object" &&
    typeof s.id === "string" &&
    typeof s.name === "string" &&
    typeof s.area === "string" &&
    typeof s.latitude === "number" &&
    typeof s.longitude === "number"
  );
};

const isEmployee = (e: any): boolean => {
  return (
    e &&
    typeof e === "object" &&
    typeof e.id === "number" &&
    (typeof e.name === "string" || typeof e.name === "undefined") &&
    (typeof e.available === "boolean" || typeof e.available === "undefined")
  );
};

const isTask = (t: any): boolean => {
  return (
    t &&
    typeof t === "object" &&
    typeof t.id === "number" &&
    isStation(t.from) &&
    isStation(t.to) &&
    // assignee may be missing from the payload (we'll set it from assignedTo)
    (typeof t.assignee === "undefined" || isEmployee(t.assignee))
  );
};
