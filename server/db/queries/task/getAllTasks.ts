import prisma from "../..";

const getAllTasks = async (): Promise<Task[]> =>
  prisma.task.findMany({
    include: { assignee: true, from: true, to: true },
  });

export default getAllTasks;
