import { getPubSubClient } from "../config/pubsub";
import markEmployeeUnavailable from "../db/queries/employee/markEmployeeUnavailable";
import createTask from "../db/queries/task/createTask";
import updateTaskAssignee from "../db/queries/task/updateTaskAssignee";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const { assignedTo, fromId, toId } = validateBody(body);

  try {
    // Step 1: Create the task
    console.log(`Creating task from station ${fromId} to station ${toId}...`);
    const newTask = await createTask({ fromId, toId });

    // Step 2: Assign the task to the employee
    console.log(`Assigning task ${newTask.id} to employee ${assignedTo}...`);
    await updateTaskAssignee({ assigneeId: assignedTo, task: newTask });
    await markEmployeeUnavailable(assignedTo);

    console.log("Task created and assigned successfully!");

    // Step 3: Publish to Pub/Sub
    const config = useRuntimeConfig();
    const pubSubClient = getPubSubClient();

    if (!pubSubClient) {
      console.error("PubSub Client not initialized");
      return {
        success: true,
        task: { ...newTask, assignee: { id: assignedTo } },
        message: "Task created and assigned, but PubSub skipped",
      };
    }

    try {
      const payload = {
        ...newTask,
        assignee: { id: assignedTo },
      };

      const messageId = await pubSubClient
        .topic("projects/datasciencefinal-479211/topics/task-assignments")
        .publishMessage({
          json: payload,
          attributes: {
            userId: assignedTo.toString(),
            type: "task-assigned",
          },
        });

      console.log(`✅ Message ${messageId} published for user ${assignedTo}`);

      return {
        success: true,
        task: payload,
        messageId,
      };
    } catch (error) {
      console.error("Error publishing to Pub/Sub:", error);
      return {
        success: true,
        task: { ...newTask, assignee: { id: assignedTo } },
        message: "Task created and assigned, but PubSub failed",
      };
    }
  } catch (error) {
    console.error("Error creating and assigning task:", error);
    throw createError({
      statusCode: 500,
      message: "Failed to create and assign task",
    });
  }
});

const validateBody = (body: any): { assignedTo: number; fromId: number; toId: number } => {
  if (!body || typeof body !== "object") {
    throw createError({
      statusCode: 400,
      message: "Request body must be an object",
    });
  }

  const assignedTo = parseInt(body.assignedTo);
  const fromId = parseInt(body.fromId);
  const toId = parseInt(body.toId);

  if (isNaN(assignedTo) || assignedTo <= 0) {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `assignedTo` (employee id) field",
    });
  }

  if (isNaN(fromId) || fromId < 0) {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `fromId` (station id) field",
    });
  }

  if (isNaN(toId) || toId < 0) {
    throw createError({
      statusCode: 400,
      message: "Missing or invalid `toId` (station id) field",
    });
  }

  return { assignedTo, fromId, toId };
};
