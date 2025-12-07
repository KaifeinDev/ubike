import prisma from "../..";

const getTodayAllTasks = async (today: Date): Promise<Task[]> =>
  await prisma.task.findMany({
    where: {
      OR: [{ createdAt: { gte: today } }, { finished: false }],
    },
    include: {
      assignee: true,
      from: true,
      to: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

export default getTodayAllTasks;
