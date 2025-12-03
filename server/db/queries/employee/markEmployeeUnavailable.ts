import prisma from "../..";

const markEmployeeUnavailable = async (id: number) =>
  prisma.employee.update({
    where: { id },
    data: { available: false },
  });

export default markEmployeeUnavailable;
