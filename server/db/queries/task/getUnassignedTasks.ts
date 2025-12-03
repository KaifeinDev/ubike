import prisma from "../..";

const getUnassignedTasks = async (): Promise<Task[]> =>
  prisma.task.findMany({
    where: { assigneeId: null },
    include: { assignee: true, from: true, to: true },
  });

export default getUnassignedTasks;
