import prisma from "../..";

const createTask = async (params: { fromId: number; toId: number }) =>
  prisma.task.create({
    data: {
      fromId: params.fromId,
      toId: params.toId,
    },
  });

export default createTask;
