import prisma from "../..";

const createTask = async (params: { fromId: number; toId: number }) =>
  prisma.task.create({
    data: {
      fromId: params.fromId,
      toId: params.toId,
    },
    include: {
      assignee: true,
      from: true,
      to: true,
    },
  });

export default createTask;
