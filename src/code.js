"use strict";
figma.showUI(__html__, { width: 420, height: 760 });
figma.ui.onmessage = (msg) => {
    if (msg.type !== "create-card")
        return;
    const { radius, padding, fontSize, accent, title, body } = msg.payload;
    const card = figma.createFrame();
    card.name = "DS Card (Gravity UI)";
    card.layoutMode = "VERTICAL";
    card.counterAxisSizingMode = "AUTO";
    card.primaryAxisSizingMode = "AUTO";
    card.paddingTop = padding;
    card.paddingRight = padding;
    card.paddingBottom = padding;
    card.paddingLeft = padding;
    card.itemSpacing = padding * 0.6;
    card.cornerRadius = radius;
    card.fills = [
        {
            type: "SOLID",
            color: hexToRgb(accent),
            opacity: 0.08,
        },
    ];
    card.strokes = [
        {
            type: "SOLID",
            color: hexToRgb(accent),
            opacity: 0.45,
        },
    ];
    card.strokeWeight = 1;
    card.effects = [
        {
            type: "DROP_SHADOW",
            color: { r: 0, g: 0, b: 0, a: 0.1 },
            offset: { x: 0, y: 12 },
            radius: 24,
            spread: 0,
            visible: true,
            blendMode: "NORMAL",
        },
    ];
    const titleText = figma.createText();
    titleText.name = "Title";
    titleText.characters = title;
    titleText.fontSize = fontSize + 2;
    titleText.fontName = { family: "Inter", style: "Semi Bold" };
    const bodyText = figma.createText();
    bodyText.name = "Body";
    bodyText.characters = body;
    bodyText.fontSize = fontSize;
    bodyText.lineHeight = { unit: "PERCENT", value: 140 };
    bodyText.fontName = { family: "Inter", style: "Regular" };
    bodyText.opacity = 0.8;
    Promise.all([
        figma.loadFontAsync({ family: "Inter", style: "Semi Bold" }),
        figma.loadFontAsync({ family: "Inter", style: "Regular" }),
    ]).then(() => {
        card.appendChild(titleText);
        card.appendChild(bodyText);
        figma.currentPage.appendChild(card);
        figma.notify("Карточка собрана с настройками Gravity UI");
    });
};
function hexToRgb(hex) {
    const normalized = hex.replace("#", "");
    const bigint = parseInt(normalized, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return { r: r / 255, g: g / 255, b: b / 255 };
}
