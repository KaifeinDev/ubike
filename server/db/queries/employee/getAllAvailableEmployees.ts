import prisma from "../..";
import type { Employee } from "#shared/types/employee";

const getAllAvailableEmployees = async (): Promise<Employee[]> =>
  prisma.employee.findMany({
    where: { available: true },
  });

export default getAllAvailableEmployees;
