import getAllEmployee from "~~/db/queries/getAllAvailableEmployees";

export default eventHandler(async (_) => await getAllEmployee());
