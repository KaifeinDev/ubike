import prisma from "../..";

const markTaskFinished = async (taskId: number): Promise<Task> =>
  prisma.task.update({
    where: { id: taskId },
    data: { finished: true },
    include: { assignee: true, from: true, to: true },
  });

export default markTaskFinished;
