import getUnassignedTasks from "../db/queries/task/getUnassignedTasks";

export default eventHandler(async (_) => getUnassignedTasks());
