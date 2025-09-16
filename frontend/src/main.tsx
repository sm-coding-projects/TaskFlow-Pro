import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

console.log('TaskFlow Pro is starting...');

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('Root element not found!');
  document.body.innerHTML = '<h1>Error: Root element not found</h1>';
} else {
  console.log('Root element found, rendering app...');
  try {
    ReactDOM.createRoot(rootElement).render(
      <App />
    );
    console.log('App rendered successfully!');
  } catch (error) {
    console.error('Error rendering app:', error);
    rootElement.innerHTML = `<div style="padding: 20px; font-family: system-ui;">
      <h1>Error Loading Application</h1>
      <p>Please check the browser console for details.</p>
      <pre>${error}</pre>
    </div>`;
  }
}