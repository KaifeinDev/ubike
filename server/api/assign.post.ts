import { getPubSubClient } from "../config/pubsub";
import type { Task } from "#shared/types/task";
import updateTaskAssignee from "../db/queries/task/updateTaskAssignee";
import { isTask } from "../utils/validation";
import markEmployeeUnavailable from "../db/queries/employee/markEmployeeUnavailable";

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const validatedBody = validateBody(body);
    await updateTaskAssignee(validatedBody);
    await markEmployeeUnavailable(validatedBody.assigneeId);
  } catch (error) {
    console.error("Error updating task assignee in DB:", error);
  }

  // Publish to Pub/Sub
  const config = useRuntimeConfig();
  // const pubSubClient = getPubSubClient();

  // try {
  //   if (!task.assignee) {
  //     throw createError({
  //       statusCode: 400,
  //       message: "`task` is missing required assignee fields",
  //     });
  //   }
  //   const messageId = await pubSubClient.topic(config.pubsubTopic).publishMessage({
  //     json: task,
  //     attributes: {
  //       userId: task.assignee.id.toString(),
  //       type: "task-assigned",
  //     },
  //   });

  //   console.log(`Message ${messageId} published for user ${task.assignee.id}`);

  //   return {
  //     success: true,
  //     task,
  //     messageId,
  //   };
  // } catch (error) {
  //   console.error("Error publishing to Pub/Sub:", error);
  //   throw createError({
  //     statusCode: 500,
  //     message: "Failed to publish task",
  //   });
  // }
});

const validateBody = (body: any): { assigneeId: number; task: Task } => {
  // Basic presence checks
  if (!body || typeof body !== "object") {
    throw createError({
      statusCode: 400,
      message: "Request body must be an object",
    });
  }

  const assignedTo = parseInt(body.assignedTo);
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

  const resultTask: Task = {
    id: task.id,
    from: task.from,
    to: task.to,
  } as Task;

  return { assigneeId: assignedTo, task: resultTask };
};
