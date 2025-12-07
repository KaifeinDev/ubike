import prisma from "../..";

const getEmployeeFinishedTasksToday = async (employeeId: number): Promise<Task[]> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return prisma.task.findMany({
    where: {
      assigneeId: employeeId,
      finished: true,
    },
    include: {
      assignee: true,
      from: true,
      to: true,
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });
};

export default getEmployeeFinishedTasksToday;
