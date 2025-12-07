import { PubSub } from "@google-cloud/pubsub";

let pubSubClient: PubSub | null = null;

export function getPubSubClient() {
  if (!pubSubClient) {
    const config = useRuntimeConfig();

    console.log("Debug PubSub Config:", {
      id: config.gcpProjectId,
      email: config.gcpClientEmail,
      topic: config.pubsubTopic,
      keyExists: !!config.gcpPrivateKey, // true 代表有抓到
      keyLength: config.gcpPrivateKey?.length,
    });

    pubSubClient = new PubSub({
      projectId: config.gcpProjectId,
      credentials: {
        client_email: config.gcpClientEmail,
        private_key: config.gcpPrivateKey?.replace(/\\n/g, "\n"),
      },
    });
  }

  return pubSubClient;
}

export async function ensureSubscription(userId: string) {
  const config = useRuntimeConfig();
  const client = getPubSubClient();
  const subscriptionName = `projects/datasciencefinal-479211/subscriptions/task-assignments-sub`;
  const topicName = config.pubsubTopic;

  try {
    const [subscription] = await client.subscription(subscriptionName).get();
    return subscription;
  } catch {
    const [subscription] = await client.topic(topicName).createSubscription(subscriptionName, {
      filter: `attributes.userId="${userId}"`,
    });

    return subscription;
  }
}
