import React from 'react';
import ChatWindow from './components/ChatWindow';
import './App.css';


function App() {
  return (
    <div className="app-root">
      <header className="app-header">
        <h1>How Can I Help?</h1>
      </header>

      <main className="app-main">
        <ChatWindow />
      </main>
    </div>
  );
}

export default App;
