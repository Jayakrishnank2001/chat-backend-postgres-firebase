import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { env } from "../src/config/env.js";

const adapter = new PrismaNeon({
  connectionString: env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

const seedUsers = async (): Promise<void> => {
  try {
    const users = [
      {
        name: "John Doe",
        email: "john@example.com",
      },
      {
        name: "Jane Doe",
        email: "jane@example.com",
      },
      {
        name: "Alex Smith",
        email: "alex@example.com",
      },
      {
        name: "David",
        email: "david@example.com"
      },
      {
        name: "Emma",
        email: "emma@example.com"
      },
    ];

    for (const user of users) {
      await prisma.user.upsert({
        where: { email: user.email },
        update: {},
        create: user,
      });
    }

    console.log("Seed users created successfully");
  } catch (error) {
    console.error("Error seeding users:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

void seedUsers();