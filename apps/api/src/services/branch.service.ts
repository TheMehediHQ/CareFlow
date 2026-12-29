import { prisma } from "../lib/prisma";

export const listBranches = async () => {
  return prisma.branch.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      address: true,
      phone: true,
    },
  });
};
