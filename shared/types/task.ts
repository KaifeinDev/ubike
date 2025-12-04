import type { Employee } from "./employee";
import type { Station } from "./station";

export interface Task {
  id: number;
  from: Station;
  to: Station;
  assignee: Employee | null;
  finished: boolean;
  createdAt: Date;
  updatedAt: Date;
}
