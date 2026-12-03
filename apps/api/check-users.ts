import prisma from "./src/lib/prisma.js";
(async () => {
  const u = await prisma.analyticsUser.findMany();
  console.log(u);
})();
