import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Card, Label, Text, TextInput, ThemeProvider, } from "@gravity-ui/uikit";
import "@gravity-ui/uikit/styles/fonts.css";
import "@gravity-ui/uikit/styles/styles.css";
import "./styles.css";
const DEFAULT_SETTINGS = {
    title: "Gravity UI Card",
    body: "Компоненты Gravity UI подключены. Настройте значения и экспортируйте карточку в Figma.",
    accent: "#2754C5",
    fontSize: 16,
    radius: 14,
    padding: 16,
};
const App = () => {
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const previewStyle = useMemo(() => ({
        borderRadius: settings.radius,
        padding: settings.padding,
        border: `1px solid ${settings.accent}33`,
        boxShadow: "0 14px 28px rgba(0,0,0,0.12)",
        background: `${settings.accent}14`,
        color: "#0B1F33",
    }), [settings]);
    const handleChange = (key) => (value) => {
        setSettings((prev) => (Object.assign(Object.assign({}, prev), { [key]: typeof value === "string" && key !== "accent" ? Number(value) || 0 : value })));
    };
    const handleSubmit = () => {
        parent.postMessage({
            pluginMessage: {
                type: "create-card",
                payload: settings,
            },
        }, "*");
    };
    return (<ThemeProvider theme="light">
      <div className="layout">
        <header className="layout__header">
          <div>
            <Text variant="subheader-3">DS System Clean</Text>
            <Text variant="caption-1" color="secondary">
              Gravity UI теперь в интерфейсе плагина
            </Text>
          </div>
          <Label theme="info" size="m">
            Gravity UI
          </Label>
        </header>

        <section className="panel">
          <Text variant="subheader-2" className="panel__title">
            Параметры карточки
          </Text>
          <div className="grid">
            <div className="grid__item">
              <Label theme="normal">Заголовок</Label>
              <TextInput size="l" value={settings.title} onUpdate={handleChange("title")}/>
            </div>
            <div className="grid__item">
              <Label theme="normal">Описание</Label>
              <TextInput size="l" value={settings.body} onUpdate={handleChange("body")}/>
            </div>
            <div className="grid__item grid__item--row">
              <div>
                <Label theme="normal">Брендовый цвет</Label>
                <TextInput size="l" value={settings.accent} onUpdate={handleChange("accent")} type="color"/>
              </div>
              <div>
                <Label theme="normal">Размер шрифта</Label>
                <TextInput size="l" value={String(settings.fontSize)} onUpdate={handleChange("fontSize")} type="number" min={12} max={32}/>
              </div>
            </div>
            <div className="grid__item grid__item--row">
              <div>
                <Label theme="normal">Скругление</Label>
                <TextInput size="l" value={String(settings.radius)} onUpdate={handleChange("radius")} type="number" min={0} max={40}/>
              </div>
              <div>
                <Label theme="normal">Отступы</Label>
                <TextInput size="l" value={String(settings.padding)} onUpdate={handleChange("padding")} type="number" min={8} max={48}/>
              </div>
            </div>
          </div>
          <Button view="action" size="l" onClick={handleSubmit}>
            Экспортировать в Figma
          </Button>
        </section>

        <section>
          <Text variant="subheader-2" className="panel__title">
            Превью карточки (Gravity UI)
          </Text>
          <Card className="preview" style={previewStyle}>
            <Text variant="header-3" style={{ marginBottom: 6, fontSize: settings.fontSize + 2 }}>
              {settings.title}
            </Text>
            <Text variant="body-2" style={{ marginBottom: 12, fontSize: settings.fontSize }}>
              {settings.body}
            </Text>
            <Button view="primary">Действие</Button>
          </Card>
        </section>
      </div>
    </ThemeProvider>);
};
const root = createRoot(document.getElementById("root"));
root.render(<App />);
