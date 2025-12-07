import prisma from "../..";

const getStationByName = async (name: string) => {
  return prisma.station.findFirst({
    where: { name },
  });
};

export default getStationByName;
