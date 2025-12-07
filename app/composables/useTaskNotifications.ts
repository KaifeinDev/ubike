import type { Task } from "#shared/types/task";

export function useTaskNotifications(userId: string) {
  const tasks = ref<Task[]>([]);
  const isConnected = ref(false);
  const error = ref<string | null>(null);
  let eventSource: EventSource | null = null;

  const connect = () => {
    if (eventSource) return;

    eventSource = new EventSource(`/api/notification/${userId}`);

    eventSource.onopen = () => {
      isConnected.value = true;
      error.value = null;
      console.log("SSE connection established");
    };

    eventSource.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.type === "connected") {
          console.log("Connected to notification stream");
        } else if (message.type === "task") {
          console.log(message)
          tasks.value.unshift(message.data);
        }
      } catch (err) {
        console.error("Error parsing SSE message:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.error("SSE error:", err);
      isConnected.value = false;
      error.value = "Connection error. Reconnecting...";
    };
  };

  const disconnect = () => {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
      isConnected.value = false;
    }
  };

  const requestNotificationPermission = async () => {
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
  };

  onMounted(() => {
    connect();
    requestNotificationPermission();
  });

  onUnmounted(() => {
    disconnect();
  });

  return {
    tasks,
    isConnected,
    error,
    connect,
    disconnect,
  };
}
