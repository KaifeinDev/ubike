import getAllEmployee from "~~/server/db/queries/employee/getAllAvailableEmployees";

export default eventHandler(async (_) => await getAllEmployee());
