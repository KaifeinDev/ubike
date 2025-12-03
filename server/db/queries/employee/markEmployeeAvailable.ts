import prisma from "../..";

const markEmployeeUnavailable = async (id: number) =>
  prisma.employee.update({
    where: { id },
    data: { available: true },
  });

export default markEmployeeUnavailable;
