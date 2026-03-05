import { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } from "discord.js";
import { db, schema } from "../db";
import { eq, and } from "drizzle-orm";

// Bot configuration
const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN || "";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
});

// Command prefix
const PREFIX = "!";

// Store for pending interactions
const purchaseSessions = new Map<string, {
  userId: number;
  productId: number;
  step: string;
}>();

// Helper function to get or create user
async function getOrCreateUser(discordId: string, username: string) {
  let [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.discordId, discordId));
  
  if (!user) {
    [user] = await db
      .insert(schema.users)
      .values({
        discordId,
        username,
      })
      .returning();
  }
  
  return user;
}

// Helper to create order number
function generateOrderNumber() {
  return `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
}

// Command handlers
async function handleProducts(interaction: any) {
  const products = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.isPublished, true));
  
  if (products.length === 0) {
    await interaction.reply({ content: "No products available yet!", ephemeral: true });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("🛍️ Available Products")
    .setDescription("Select a product to view details")
    .setColor(0x6366f1);

  for (const product of products) {
    embed.addFields({
      name: `${product.name} - $${product.price.toFixed(2)}`,
      value: product.description?.substring(0, 100) || "No description",
      inline: false,
    });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleProductDetails(interaction: any, productId: number) {
  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, productId));

  if (!product) {
    await interaction.reply({ content: "Product not found!", ephemeral: true });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle(product.name)
    .setDescription(product.description || "No description")
    .setColor(0x6366f1)
    .addFields(
      { name: "Price", value: `$${product.price.toFixed(2)}`, inline: true },
      { name: "Stock", value: product.stock > 0 ? `${product.stock} available` : "Out of stock", inline: true },
      { name: "Type", value: product.productType === "download" ? "Download" : "License Key", inline: true }
    );

  const row = new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`buy_${product.id}`)
        .setLabel("Buy Now")
        .setStyle(ButtonStyle.Success)
        .setDisabled(product.stock <= 0)
    );

  await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
}

async function handleBuy(interaction: any, productId: number) {
  const [product] = await db
    .select()
    .from(schema.products)
    .where(eq(schema.products.id, productId));

  if (!product) {
    await interaction.reply({ content: "Product not found!", ephemeral: true });
    return;
  }

  if (product.stock <= 0) {
    await interaction.reply({ content: "This product is out of stock!", ephemeral: true });
    return;
  }

  // Get user
  const user = await getOrCreateUser(interaction.user.id, interaction.user.username);

  // Create order
  const [order] = await db
    .insert(schema.orders)
    .values({
      orderNumber: generateOrderNumber(),
      userId: user.id,
      vendorId: product.vendorId,
      productId: product.id,
      paymentMethod: "manual",
      amount: product.price,
      status: "pending",
      paymentStatus: "pending",
    })
    .returning();

  // Get payment instructions from settings
  let [paymentSettings] = await db
    .select()
    .from(schema.botSettings)
    .where(eq(schema.botSettings.key, "payment_instructions"));
  
  const paymentInstructions = paymentSettings?.value || "Please contact the seller for payment details.";

  const embed = new EmbedBuilder()
    .setTitle("💳 Purchase Initiated")
    .setColor(0xf59e0b)
    .addFields(
      { name: "Order Number", value: order.orderNumber, inline: true },
      { name: "Amount", value: `$${order.amount.toFixed(2)}`, inline: true },
      { name: "Payment Instructions", value: paymentInstructions, inline: false }
    );

  const row = new ActionRowBuilder<ButtonBuilder>()
    .addComponents(
      new ButtonBuilder()
        .setCustomId(`confirm_payment_${order.id}`)
        .setLabel("I've Made Payment")
        .setStyle(ButtonStyle.Primary)
    );

  await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });

  // Store purchase session
  purchaseSessions.set(interaction.user.id, {
    userId: user.id,
    productId: product.id,
    step: "awaiting_payment",
  });
}

async function handleConfirmPayment(interaction: any, orderId: number) {
  const [order] = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.id, orderId));

  if (!order) {
    await interaction.reply({ content: "Order not found!", ephemeral: true });
    return;
  }

  if (order.status !== "pending") {
    await interaction.reply({ content: "This order is not pending payment!", ephemeral: true });
    return;
  }

  // Ask user to upload payment proof
  const embed = new EmbedBuilder()
    .setTitle("📤 Upload Payment Proof")
    .setDescription("Please upload an image of your payment proof (screenshot of payment)")
    .setColor(0x3b82f6);

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleMyOrders(interaction: any) {
  const user = await getOrCreateUser(interaction.user.id, interaction.user.username);
  
  const orders = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.userId, user.id))
    .orderBy(schema.orders.createdAt);

  if (orders.length === 0) {
    await interaction.reply({ content: "You have no orders yet!", ephemeral: true });
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("📦 Your Orders")
    .setColor(0x6366f1);

  for (const order of orders.slice(0, 5)) {
    const [product] = await db
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, order.productId));
    
    const statusEmoji = {
      pending: "⏳",
      pending_approval: "👀",
      approved: "✅",
      fulfilled: "🎉",
      rejected: "❌",
      cancelled: "🚫",
    }[order.status] || "❓";

    embed.addFields({
      name: `${statusEmoji} ${order.orderNumber}`,
      value: `${product?.name || "Unknown"} - $${order.amount.toFixed(2)}\nStatus: ${order.status.replace("_", " ")}`,
      inline: false,
    });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleHelp(interaction: any) {
  const embed = new EmbedBuilder()
    .setTitle("📚 Marketplace Commands")
    .setColor(0x6366f1)
    .addFields(
      { name: `${PREFIX}products`, value: "Browse available products", inline: true },
      { name: `${PREFIX}product <id>`, value: "View product details", inline: true },
      { name: `${PREFIX}buy <id>`, value: "Purchase a product", inline: true },
      { name: `${PREFIX}orders`, value: "View your orders", inline: true },
      { name: `${PREFIX}help`, value: "Show this help message", inline: true },
    );

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

// Message handler
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).split(/ +/);
  const command = args.shift()?.toLowerCase();

  try {
    switch (command) {
      case "products":
        await handleProducts(message);
        break;
      case "product":
        const productId = parseInt(args[0]);
        if (isNaN(productId)) {
          await message.reply("Please provide a valid product ID.");
        } else {
          await handleProductDetails(message, productId);
        }
        break;
      case "buy":
        const buyProductId = parseInt(args[0]);
        if (isNaN(buyProductId)) {
          await message.reply("Please provide a valid product ID.");
        } else {
          await handleBuy(message, buyProductId);
        }
        break;
      case "orders":
        await handleMyOrders(message);
        break;
      case "help":
        await handleHelp(message);
        break;
    }
  } catch (error) {
    console.error("Command error:", error);
    await message.reply("An error occurred while processing your command.");
  }
});

// Interaction handler
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton() && !interaction.isStringSelectMenu()) return;

  try {
    const customId = interaction.customId;

    if (customId.startsWith("buy_")) {
      const productId = parseInt(customId.replace("buy_", ""));
      await handleBuy(interaction, productId);
    } else if (customId.startsWith("confirm_payment_")) {
      const orderId = parseInt(customId.replace("confirm_payment_", ""));
      await handleConfirmPayment(interaction, orderId);
    }
  } catch (error) {
    console.error("Interaction error:", error);
    await interaction.reply({ content: "An error occurred.", ephemeral: true });
  }
});

// Handle payment proof attachments
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  
  const session = purchaseSessions.get(message.author.id);
  if (!session || session.step !== "awaiting_payment") return;
  
  // Check for attachments
  if (message.attachments.size === 0) return;

  const attachment = message.attachments.first();
  if (!attachment) return;

  // Find the pending order for this user
  const orders = await db
    .select()
    .from(schema.orders)
    .where(and(
      eq(schema.orders.userId, session.userId),
      eq(schema.orders.status, "pending")
    ));

  if (orders.length === 0) {
    await message.reply("No pending order found.");
    return;
  }

  const order = orders[0];

  // Update order with payment proof
  await db
    .update(schema.orders)
    .set({
      paymentProofUrl: attachment.url,
      status: "pending_approval",
      updatedAt: new Date(),
    })
    .where(eq(schema.orders.id, order.id));

  // Clear session
  purchaseSessions.delete(message.author.id);

  await message.reply("✅ Payment proof received! Your order is now pending approval.");
});

// Start the bot
if (BOT_TOKEN) {
  client.login(BOT_TOKEN);
  console.log("Discord bot started!");
} else {
  console.log("No Discord bot token provided. Bot not started.");
}

export { client };
