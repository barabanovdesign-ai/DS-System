figma.showUI(__html__, { width: 720, height: 560 });

type ExportFontsMessage = {
  type: "export-fonts";
  headingFont: string;
  bodyFont: string;
  headingStyles?: { name: string; size: number; weight: number; lineHeight?: number; spacing?: number }[];
  bodyStyles?: { name: string; size: number; weight: number; lineHeight?: number; spacing?: number }[];
};

type InitRequestMessage = { type: "init-request" };

figma.ui.onmessage = async (msg: ExportFontsMessage | InitRequestMessage) => {
  if (msg.type === "init-request") {
    const state = loadExistingState();
    const fonts = await figma.listAvailableFontsAsync();
    const familyNames = Array.from(new Set(fonts.map((f) => f.fontName.family))).sort();
    figma.ui.postMessage({ type: "initial-state", payload: state, fonts: familyNames });
    return;
  }
  if (msg.type !== "export-fonts") return;

  const { headingFont, bodyFont, headingStyles = [], bodyStyles = [] } = msg;
  try {
    const fontsCollection = ensureCollection("DS System Typography");
    const scalesCollection = ensureCollection("DS System Type Scales");
    const modeFonts = fontsCollection.modes[0].modeId;
    const modeScales = scalesCollection.modes[0].modeId;

    // базовые переменные шрифтов
    const headingFontVar = upsertStringVariable(
      fontsCollection,
      modeFonts,
      "Fonts/Heading Font",
      headingFont || defaultHeadingFont
    );
    const bodyFontVar = upsertStringVariable(
      fontsCollection,
      modeFonts,
      "Fonts/Body Font",
      bodyFont || defaultBodyFont
    );

    // размеры, веса, line-height, spacing в отдельных подгруппах
    const headingVarRefs = headingStyles.map((style) => {
      const sizeVar = upsertNumberVariable(
        scalesCollection,
        modeScales,
        `Size/Heading/${style.name}`,
        safeNumber(style.size)
      );
      const weightVar = upsertNumberVariable(
        scalesCollection,
        modeScales,
        `Weight/Heading/${style.name}`,
        safeNumber(style.weight)
      );
      const lineVar =
        style.lineHeight !== undefined
          ? upsertNumberVariable(
              scalesCollection,
              modeScales,
              `LineHeight/Heading/${style.name}`,
              safeNumber(style.lineHeight)
            )
          : null;
      const spacingVar =
        style.spacing !== undefined
          ? upsertNumberVariable(
              scalesCollection,
              modeScales,
              `Spacing/Heading/${style.name}`,
              safeNumber(style.spacing)
            )
          : null;

      return { style, sizeVar, weightVar, lineVar, spacingVar };
    });

    const bodyVarRefs = bodyStyles.map((style) => {
      const sizeVar = upsertNumberVariable(
        scalesCollection,
        modeScales,
        `Size/Body/${style.name}`,
        safeNumber(style.size)
      );
      const weightVar = upsertNumberVariable(
        scalesCollection,
        modeScales,
        `Weight/Body/${style.name}`,
        safeNumber(style.weight)
      );
      const lineVar =
        style.lineHeight !== undefined
          ? upsertNumberVariable(
              scalesCollection,
              modeScales,
              `LineHeight/Body/${style.name}`,
              safeNumber(style.lineHeight)
            )
          : null;
      const spacingVar =
        style.spacing !== undefined
          ? upsertNumberVariable(
              scalesCollection,
              modeScales,
              `Spacing/Body/${style.name}`,
              safeNumber(style.spacing)
            )
          : null;

      return { style, sizeVar, weightVar, lineVar, spacingVar };
    });

    await createTextStyles(
      headingVarRefs,
      headingFontVar,
      "Heading"
    );
    await createTextStyles(
      bodyVarRefs,
      bodyFontVar,
      "Body"
    );

    figma.notify("Шрифты экспортированы в Variables");
  } catch (error) {
    figma.notify(`Не удалось создать переменные: ${String(error)}`);
    console.error("Export fonts error", error);
  }
};

function ensureCollection(name: string): VariableCollection {
  const existing = figma.variables.getLocalVariableCollections().find((c) => c.name === name);
  if (existing) return existing;
  return figma.variables.createVariableCollection(name);
}

function upsertStringVariable(
  collection: VariableCollection,
  modeId: string,
  name: string,
  value: string
): Variable {
  const existing = findVariableAnyCollection(name);
    if (existing) {
      if (existing.resolvedType !== "STRING") {
        try { existing.remove(); } catch {}
      } else {
        const targetMode =
          existing.variableCollectionId === collection.id
            ? modeId
            : (existing.variableCollection.modes.length
              ? existing.variableCollection.modes[0].modeId
              : modeId);
        existing.setValueForMode(targetMode, value);
        return existing;
      }
    }
    const variable = figma.variables.createVariable(name, collection.id, "STRING");
  variable.setValueForMode(modeId, value);
  return variable;
}

function upsertNumberVariable(
  collection: VariableCollection,
  modeId: string,
  name: string,
  value: number
): Variable {
  const existing = findVariableAnyCollection(name);
    if (existing) {
      if (existing.resolvedType !== "FLOAT") {
        try { existing.remove(); } catch {}
      } else {
        const targetMode =
          existing.variableCollectionId === collection.id
            ? modeId
            : (existing.variableCollection.modes.length
              ? existing.variableCollection.modes[0].modeId
              : modeId);
        existing.setValueForMode(targetMode, value);
        return existing;
      }
    }
  const variable = figma.variables.createVariable(name, collection.id, "FLOAT");
  variable.setValueForMode(modeId, value);
  return variable;
}

function findVariableAnyCollection(name: string): Variable | undefined {
  return figma.variables.getLocalVariables().find((v) => v.name === name);
}

function getStringVarValue(name: string, fallback: string): string {
  const v = findVariableAnyCollection(name);
  if (!v || v.resolvedType !== "STRING") return fallback;
  const modeKey = Object.keys(v.valuesByMode)[0];
  const val = v.valuesByMode[modeKey];
  return typeof val === "string" ? val : fallback;
}

function safeNumber(value: unknown): number {
  const num = typeof value === "number" ? value : parseFloat(String(value));
  return Number.isFinite(num) ? num : 0;
}

async function createTextStyles(
  entries: {
    style: { name: string; size: number; weight: number; lineHeight?: number; spacing?: number };
    sizeVar: Variable;
    weightVar: Variable;
    lineVar: Variable | null;
    spacingVar: Variable | null;
  }[],
  fontVar: Variable,
  prefix: string
) {
  const fontModeKey = Object.keys(fontVar.valuesByMode)[0];
  const fontFamily = String(fontVar.valuesByMode[fontModeKey]);

  for (const entry of entries) {
    const { style, sizeVar, weightVar, lineVar, spacingVar } = entry;

    const styleName = `${prefix}/${style.name}`;
    const textStyle = findOrCreateTextStyle(styleName);

    const weightModeKey = Object.keys(weightVar.valuesByMode)[0];
    const weightVal = safeNumber(weightVar.valuesByMode[weightModeKey]);
    const fontStyle = weightToFontStyle(weightVal);
    try {
      await figma.loadFontAsync({ family: fontFamily, style: fontStyle });
      textStyle.fontName = { family: fontFamily, style: fontStyle };
    } catch (e) {
      try {
        await figma.loadFontAsync({ family: fontFamily, style: "Regular" });
        textStyle.fontName = { family: fontFamily, style: "Regular" };
      } catch (err) {
        console.warn(`Font ${fontFamily} not available`, err);
        continue;
      }
    }

    // связки с переменными
    textStyle.setBoundVariable("fontSize", sizeVar);
    if (lineVar) {
      textStyle.setBoundVariable("lineHeight", lineVar);
    }
    if (spacingVar) {
      textStyle.setBoundVariable("letterSpacing", spacingVar);
    }
  }
}

function findOrCreateTextStyle(name: string): TextStyle {
  const existing = figma.getLocalTextStyles().find((s) => s.name === name);
  if (existing) return existing;
  const style = figma.createTextStyle();
  style.name = name;
  return style;
}

function weightToFontStyle(weight: number): string {
  if (weight >= 700) return "Bold";
  if (weight >= 600) return "Semi Bold";
  if (weight >= 500) return "Medium";
  if (weight >= 400) return "Regular";
  return "Light";
}

type StyleEntry = { name: string; size: number; weight: number; lineHeight: number; spacing: number };
const defaultHeadingFont = "Inter";
const defaultBodyFont = "Inter";

function defaultHeading(): StyleEntry[] {
  return [
    { name: "H1", size: 32, weight: 600, lineHeight: 120, spacing: -1 },
    { name: "H2", size: 28, weight: 600, lineHeight: 125, spacing: -0.8 },
    { name: "H3", size: 24, weight: 500, lineHeight: 130, spacing: -0.5 },
    { name: "H4", size: 20, weight: 500, lineHeight: 135, spacing: 0 },
    { name: "H5", size: 18, weight: 500, lineHeight: 140, spacing: 0 },
    { name: "H6", size: 16, weight: 500, lineHeight: 145, spacing: 0 },
  ];
}

function defaultBody(): StyleEntry[] {
  return [
    { name: "Body L", size: 16, weight: 400, lineHeight: 150, spacing: 0 },
    { name: "Body M", size: 14, weight: 400, lineHeight: 150, spacing: 0 },
    { name: "Body S", size: 13, weight: 400, lineHeight: 150, spacing: 0 },
    { name: "Caption", size: 12, weight: 400, lineHeight: 145, spacing: 0 },
    { name: "Caption XS", size: 11, weight: 400, lineHeight: 145, spacing: 0 },
  ];
}

function loadExistingState() {
  const headingFontVar = findVariableAnyCollection("Fonts/Heading Font");
  const bodyFontVar = findVariableAnyCollection("Fonts/Body Font");
  const headingFont = headingFontVar
    ? String(headingFontVar.valuesByMode[Object.keys(headingFontVar.valuesByMode)[0]])
    : defaultHeadingFont;
  const bodyFont = bodyFontVar
    ? String(bodyFontVar.valuesByMode[Object.keys(bodyFontVar.valuesByMode)[0]])
    : defaultBodyFont;

  const headingStyles = collectStyleSet("Heading", defaultHeading());
  const bodyStyles = collectStyleSet("Body", defaultBody());

  return { headingFont, bodyFont, headingStyles, bodyStyles };
}

function collectStyleSet(prefix: "Heading" | "Body", defaults: StyleEntry[]) {
  const vars = figma.variables.getLocalVariables();
  const names = new Set<string>();
  defaults.forEach((d) => names.add(d.name));
  vars
    .filter((v) => v.name.startsWith(`Size/${prefix}/`))
    .forEach((v) => {
      const parts = v.name.split("/");
      const n = parts[parts.length - 1];
      if (n) names.add(n);
    });

  const firstCollection = figma.variables.getLocalVariableCollections()[0];
  const modeId = firstCollection?.modes[0].modeId;

  return Array.from(names).map((name) => {
    const def = defaults.find((d) => d.name === name);
    const size = getVarValue(vars, `Size/${prefix}/${name}`, def?.size ?? 16, modeId);
    const weight = getVarValue(vars, `Weight/${prefix}/${name}`, def?.weight ?? 400, modeId);
    const lineHeight = getVarValue(vars, `LineHeight/${prefix}/${name}`, def?.lineHeight ?? 150, modeId);
    const spacing = getVarValue(vars, `Spacing/${prefix}/${name}`, def?.spacing ?? 0, modeId);
    return { name, size, weight, lineHeight, spacing };
  });
}

function getVarValue(vars: Variable[], name: string, fallback: number, modeId?: string): number {
  const v = vars.find((x) => x.name === name);
  if (!v) return fallback;
  const modeKey = modeId && v.valuesByMode[modeId] !== undefined ? modeId : Object.keys(v.valuesByMode)[0];
  return safeNumber(v.valuesByMode[modeKey]);
}
