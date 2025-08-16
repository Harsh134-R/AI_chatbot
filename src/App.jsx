import { useEffect, useState } from 'react';
import { NhostClient } from '@nhost/nhost-js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import SignIn from './components/SignIn';
import SignUp from './components/SignUp';
import ChatApp from './components/ChatApp';
import './index.css';

// Initialize Nhost client
const nhost = new NhostClient({
  subdomain: 'lbhnahteqnfddofxglue', // Replace with your Nhost subdomain
  region: 'ap-south-1' // Replace with your Nhost region, e.g., 'eu-central-1'
});

// Create React Query client with optimizations
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // Cache data for 5 minutes
      refetchOnWindowFocus: true, // Refetch when window is focused
      retry: 1 // Retry failed queries once
    }
  }
});

function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    nhost.auth.onAuthStateChanged((event, session) => {
      setSession(session);
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            path="/signin"
            element={session ? <Navigate to="/chat" /> : <SignIn nhost={nhost} />}
          />
          <Route
            path="/signup"
            element={session ? <Navigate to="/chat" /> : <SignUp nhost={nhost} />}
          />
          <Route
            path="/chat"
            element={session ? <ChatApp nhost={nhost} /> : <Navigate to="/signin" />}
          />
          <Route path="/" element={<Navigate to="/signin" />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;