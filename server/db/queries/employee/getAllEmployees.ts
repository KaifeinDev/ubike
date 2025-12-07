import prisma from "../.."; // 沿用你原本的 prisma路徑
import type { Employee } from "#shared/types/employee";

// 這個函式沒有 where 條件，所以會回傳所有人
const getAllEmployees = async (): Promise<Employee[]> =>
  prisma.employee.findMany({
    orderBy: {
      id: 'asc', // 加個排序，讓列表不會亂跳
    },
  });

export default getAllEmployees;
