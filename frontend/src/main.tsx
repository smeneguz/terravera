import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { IotaClientProvider, WalletProvider } from '@iota/dapp-kit';
import '@iota/dapp-kit/dist/index.css';
import './index.css';
import App from './App';
import { RPC_URL, NETWORK } from './config/constants';

const queryClient = new QueryClient();

const networks = {
  [NETWORK]: { url: RPC_URL },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <IotaClientProvider networks={networks} defaultNetwork={NETWORK}>
        <WalletProvider>
          <App />
        </WalletProvider>
      </IotaClientProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
