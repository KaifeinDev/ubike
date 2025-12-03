import prisma from "..";

const setEmployeeUnavailable = async (id: number) =>
  prisma.employee.update({
    where: { id },
    data: { available: false },
  });

export default setEmployeeUnavailable;
