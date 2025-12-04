import prisma from "../..";

const updateTaskAssignee = async (params: { assigneeId: number; task: Task }): Promise<Task> =>
  prisma.task.update({
    where: { id: params.task.id },
    data: { assigneeId: params.assigneeId },
    include: { assignee: true, from: true, to: true },
  });

export default updateTaskAssignee;
