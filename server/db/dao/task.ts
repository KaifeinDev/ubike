import { Station } from "~~/shared/types/station";

export interface TaskDAO {
  id: number;
  from: Station | null
  to: Station | null
  assignee: Employee | null
  finished: boolean;
  updateAt: Date;
}
