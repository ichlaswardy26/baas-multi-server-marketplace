import { db, schema } from "./index";
import { hashPassword } from "../lib/auth";
import { setSetting } from "../lib/marketplace";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Create default admin user
  const existingAdmin = await db
    .select()
    .from(schema.dashboardUsers)
    .where(eq(schema.dashboardUsers.email, "admin@marketplace.local"));

  if (!existingAdmin.length) {
    const passwordHash = await hashPassword("admin123");
    await db.insert(schema.dashboardUsers).values({
      email: "admin@marketplace.local",
      passwordHash,
      role: "admin",
      isActive: true,
    });
    console.log("Created admin user: admin@marketplace.local / admin123");
  }

  // Create default settings
  const defaultSettings = [
    { key: "command_prefix", value: "!", description: "Bot command prefix" },
    { key: "welcome_message", value: "Welcome to the marketplace! Use !products to browse.", description: "Welcome message" },
    { key: "payment_instructions", value: "Please send payment to the address provided by the seller.", description: "Payment instructions" },
    { key: "log_level", value: "info", description: "Logging level" },
  ];

  for (const setting of defaultSettings) {
    await setSetting(setting.key, setting.value, setting.description);
  }

  console.log("Database seeded successfully!");
}

seed().catch(console.error);
