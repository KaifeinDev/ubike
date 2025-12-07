import getAllStations from "../db/queries/station/getAllStations";

export default defineEventHandler(async (event) => {
  try {
    const stations = await getAllStations();
    return stations;
  } catch (error) {
    console.error("Error fetching stations:", error);
    throw createError({
      statusCode: 500,
      message: "Failed to fetch stations",
    });
  }
});
