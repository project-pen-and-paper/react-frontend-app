import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './domain/rtc/services/connectionManager.ts'
import App from './app/App.tsx'

import { persistor, store } from './app/store'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import ModalProvider from './shared/components/modal/ModalProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate persistor={persistor} loading={null}>
        <ModalProvider>
          <App />
        </ModalProvider>
      </PersistGate>
    </Provider>
  </StrictMode>,
)
