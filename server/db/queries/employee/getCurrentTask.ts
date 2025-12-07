import prisma from "../..";

const getCurrentTask = async (id: number): Promise<Task | null> =>
  prisma.task.findFirst({
    where: { assigneeId: id, finished: false },
    include: { assignee: true, from: true, to: true },
    orderBy: { updatedAt: "desc" },
  });

export default getCurrentTask;
