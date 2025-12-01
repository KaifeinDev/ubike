import type { Message } from "@google-cloud/pubsub";
import { ensureSubscription } from "~~/server/config/pubsub";

export default defineEventHandler(async (event) => {
  const userId = getRouterParam(event, "userId");

  if (!userId) {
    throw createError({
      statusCode: 400,
      message: "User ID is required",
    });
  }

  // Set SSE headers
  setResponseHeaders(event, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // Disable nginx buffering
  });

  // Ensure user-specific subscription exists
  const subscription = await ensureSubscription(userId);

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      // Send initial connection message
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`));

      // Listen for messages
      const messageHandler = (message: Message) => {
        try {
          const taskData = JSON.parse(message.data.toString());
          const data = `data: ${JSON.stringify({ type: "task", data: taskData })}\n\n`;
          controller.enqueue(encoder.encode(data));
          message.ack();
        } catch (error) {
          console.error("Error processing message:", error);
          message.nack();
        }
      };

      subscription.on("message", messageHandler);

      // Send heartbeat every 30 seconds to keep connection alive
      const heartbeatInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeatInterval);
        }
      }, 30000);

      // Cleanup on disconnect
      event.node.req.on("close", () => {
        console.log(`SSE connection closed for user ${userId}`);
        subscription.removeListener("message", messageHandler);
        clearInterval(heartbeatInterval);
        controller.close();
      });
    },
  });

  return stream;
});
