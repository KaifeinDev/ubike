import prisma from "../..";

const getAllStations = async () => {
  return prisma.station.findMany({
    orderBy: {
      id: 'asc',
    },
  });
};

export default getAllStations;
