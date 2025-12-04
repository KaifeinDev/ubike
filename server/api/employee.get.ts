import getAllEmployee from "~~/server/db/queries/getAllAvailableEmployees";

export default eventHandler(async (_) => await getAllEmployee());
