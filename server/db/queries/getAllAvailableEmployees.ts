import db from "../index";
import type { Employee } from "#shared/types/employee";

const getAllAvailableEmployees = async (): Promise<Employee[]> => {
  return db.query.employeeTable.findMany({
    where: (employee, { eq }) => eq(employee.available, true),
  });
};

export default getAllAvailableEmployees;
