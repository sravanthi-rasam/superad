import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import store from "./store/index.js";
import App from "./App.jsx";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: false, // Prevent duplicate calls on mount
      refetchOnReconnect: false, // Prevent refetch on reconnect
      staleTime: Infinity, // Data never becomes stale by default - use cache forever
      gcTime: 1000 * 60 * 60, // Keep in cache for 1 hour
      retry: false, // NEVER retry by default - call only once
    },
  },
});

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </Provider>
);
