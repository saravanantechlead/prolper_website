import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './styles/fonts.css'
import './styles/tokens.css'
import './index.css'
import App from './App.jsx'
import './styles/bootstrap.subset.css';
import './styles/icons.generated.css';


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
)
