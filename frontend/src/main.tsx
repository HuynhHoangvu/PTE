import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { useLanguageStore } from './stores/languageStore';

function updateDocumentLanguage() {
  const { language } = useLanguageStore.getState();
  document.documentElement.lang = language;
  document.title = language === 'en' ? 'PTE Study – PTE Academic Practice' : 'PTE Study – Luyện thi PTE Academic';
}
updateDocumentLanguage();
useLanguageStore.subscribe(updateDocumentLanguage);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
