import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const App = () => {
  return (
    <div className="layout">
      <div className="card">
        <h1 className="title">DS System</h1>
        <p className="muted">Функционал появится позже.</p>
        <button className="button" disabled>
          Скоро будут компоненты shadcn/ui
        </button>
        <button className="button button--primary">
          Добавить
        </button>
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(<App />);
