import type { ProgramAssignment } from "../types/dto.js";

export const SPREADSHEET_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

const fonts = {
  body: { size: 12, family: 2, bold: false },
  small: { size: 11, family: 1, bold: false },
  label: { size: 11, family: 1, bold: true },
  title: { size: 12, family: 1, bold: true },
  contactsHeading: { size: 14, family: 1, bold: true },
};

const fills = {
  none: "",
  gray125: "",
  amber: "FFFFC000",
  yellow: "FFFFFF00",
  green: "FF92D050",
  red: "FFFF0000",
};

const borders = {
  none: [],
  grid: ["left", "right", "top", "bottom"],
  headerLeft: ["left", "right", "bottom"],
  titleLeft: ["left", "top", "bottom"],
  titleRight: ["right", "top", "bottom"],
};

interface Style {
  font?: keyof typeof fonts;
  fill?: keyof typeof fills;
  border?: keyof typeof borders;
  numberFormat?: number;
  alignment?: string;
}

const styles = {
  default: {},
  contact: { alignment: 'horizontal="left"' },
  contactHeading: { font: "contactsHeading", fill: "amber", alignment: 'horizontal="center"' },

  caeTitle: { font: "title", fill: "red" },
  caeTitleFill: { fill: "red" },
  caeFirmHeading: {
    font: "label",
    fill: "red",
    border: "grid",
    alignment: 'horizontal="center" vertical="center" wrapText="1"',
  },
  caeHeading: {
    font: "label",
    fill: "red",
    border: "grid",
    alignment: 'horizontal="left" wrapText="1"',
  },
  caeFirm: { font: "small", border: "grid", alignment: 'horizontal="left" vertical="center"' },
  caeId: {
    font: "small",
    border: "grid",
    numberFormat: 1,
    alignment: 'horizontal="center" vertical="center"',
  },

  eatonTitle: { font: "title", fill: "amber" },
  eatonTitleFill: { fill: "amber" },
  eatonFirmHeading: {
    font: "label",
    fill: "amber",
    border: "grid",
    alignment: 'horizontal="left" vertical="distributed" readingOrder="1"',
  },
  eatonIdHeading: { font: "label", fill: "amber", alignment: 'horizontal="left"' },
  eatonFirm: {
    font: "small",
    border: "grid",
    alignment: 'horizontal="left" vertical="distributed" readingOrder="1"',
  },
  eatonId: {
    font: "small",
    border: "grid",
    numberFormat: 1,
    alignment: 'horizontal="left" vertical="distributed" readingOrder="1"',
  },

  palisadesTitle: { font: "title", fill: "green" },
  palisadesFirmHeading: {
    font: "label",
    fill: "green",
    border: "grid",
    alignment: 'horizontal="left" vertical="top" wrapText="1" readingOrder="1"',
  },
  palisadesIdHeading: {
    font: "title",
    fill: "green",
    border: "grid",
    alignment: 'horizontal="left"',
  },
  palisadesNotesHeading: { font: "title", fill: "green", border: "grid" },
  palisadesFirm: { border: "grid" },
  palisadesId: { border: "grid", alignment: 'horizontal="left"' },

  lacvaTitle: { font: "title", fill: "yellow", border: "titleLeft" },
  lacvaTitleFill: { fill: "yellow", border: "titleRight" },
  lacvaFirmHeading: {
    font: "label",
    fill: "yellow",
    border: "headerLeft",
    alignment: 'horizontal="left" vertical="top" wrapText="1" readingOrder="1"',
  },
  lacvaIdHeading: { fill: "yellow", border: "grid", alignment: 'horizontal="left"' },
  lacvaFirm: { font: "title", border: "grid", alignment: 'vertical="center" wrapText="1"' },
  lacvaId: { border: "grid", alignment: 'horizontal="left" vertical="center"' },
} satisfies Record<string, Style>;

export type CellStyle = keyof typeof styles;
const styleNames = Object.keys(styles) as CellStyle[];

export function styleIndex(style: CellStyle): number {
  return styleNames.indexOf(style);
}

interface HeaderRow {
  values: readonly string[];
  styles: readonly CellStyle[];
  height?: number;
}

export interface SheetLayout {
  name: string;
  widths: readonly number[];
  headers: readonly HeaderRow[];
  bodyStyles: readonly CellStyle[];
  autoFilter?: boolean;
}

const contactHeadings = ["Program", "Firm", "Firm ID", "Last Name", "First Name", "Email", "CK ID"];

export const CONTACT_SHEET: SheetLayout = {
  name: "Kitty Gray Firms",
  widths: [21.25, 18.75, 14, 16.75, 16.75, 42, 16.125],
  headers: [
    {
      values: contactHeadings,
      styles: contactHeadings.map(() => "contactHeading"),
      height: 18.75,
    },
  ],
  bodyStyles: contactHeadings.map(() => "contact"),
  autoFilter: true,
};

export const FIRM_SHEETS: readonly (SheetLayout & { program: ProgramAssignment["program"] })[] = [
  {
    name: "CAE",
    program: "Combat Arms Earplugs",
    widths: [30.75, 11.75, 18.625],
    headers: [
      { values: ["CAE", "", ""], styles: ["caeTitle", "caeTitleFill", "caeTitleFill"] },
      {
        values: ["Primary Counsel Law Firm", "No. ", "Additional LFC"],
        styles: ["caeFirmHeading", "caeHeading", "caeHeading"],
      },
    ],
    bodyStyles: ["caeFirm", "caeId"],
  },
  {
    name: "EATON",
    program: "Eaton Fire Litigation",
    widths: [42.375, 10.5],
    headers: [
      { values: ["Eaton", ""], styles: ["eatonTitle", "eatonTitleFill"] },
      { values: ["Firm ", "Firm ID"], styles: ["eatonFirmHeading", "eatonIdHeading"] },
    ],
    bodyStyles: ["eatonFirm", "eatonId"],
  },
  {
    name: "PALISADES",
    program: "Palisades",
    widths: [38.75, 14.375, 24.875],
    headers: [
      {
        values: ["Palisades", "", ""],
        styles: ["palisadesTitle", "palisadesTitle", "palisadesTitle"],
      },
      {
        values: ["Law Firm Name", "Firm ID", "Additional LFC"],
        styles: ["palisadesFirmHeading", "palisadesIdHeading", "palisadesNotesHeading"],
      },
    ],
    bodyStyles: ["palisadesFirm", "palisadesId"],
  },
  {
    name: "LACVA",
    program: "LACVA",
    widths: [36.125, 13.5],
    headers: [
      { values: ["LACVA", ""], styles: ["lacvaTitle", "lacvaTitleFill"] },
      { values: ["Law Firm Name", "Firm ID"], styles: ["lacvaFirmHeading", "lacvaIdHeading"] },
    ],
    bodyStyles: ["lacvaFirm", "lacvaId"],
  },
];

const fontXml = Object.values(fonts).map(
  ({ size, bold, family }) =>
    "<font>" +
    (bold ? "<b/>" : "") +
    '<sz val="' +
    size +
    '"/><color rgb="FF000000"/><name val="Times New Roman"/><family val="' +
    family +
    '"/></font>'
);
const fillXml = Object.entries(fills).map(([name, color]) =>
  color
    ? '<fill><patternFill patternType="solid"><fgColor rgb="' +
      color +
      '"/><bgColor indexed="64"/></patternFill></fill>'
    : '<fill><patternFill patternType="' + name + '"/></fill>'
);
const borderXml = Object.values<readonly string[]>(borders).map(
  (sides) =>
    "<border>" +
    ["left", "right", "top", "bottom"]
      .map((side) =>
        sides.includes(side)
          ? "<" + side + ' style="thin"><color indexed="64"/></' + side + ">"
          : "<" + side + "/>"
      )
      .join("") +
    "<diagonal/></border>"
);
const cellFormatXml = Object.values<Style>(styles).map((style) => {
  const fontId = Object.keys(fonts).indexOf(style.font ?? "body");
  const fillId = Object.keys(fills).indexOf(style.fill ?? "none");
  const borderId = Object.keys(borders).indexOf(style.border ?? "none");
  const attributes = [
    'numFmtId="' + (style.numberFormat ?? 0) + '"',
    'fontId="' + fontId + '"',
    'fillId="' + fillId + '"',
    'borderId="' + borderId + '"',
    'xfId="0"',
    style.numberFormat ? 'applyNumberFormat="1"' : "",
    fontId ? 'applyFont="1"' : "",
    fillId ? 'applyFill="1"' : "",
    borderId ? 'applyBorder="1"' : "",
    style.alignment ? 'applyAlignment="1"' : "",
  ]
    .filter(Boolean)
    .join(" ");
  if (!style.alignment) return "<xf " + attributes + "/>";
  return "<xf " + attributes + "><alignment " + style.alignment + "/></xf>";
});

function styleTable(name: string, entries: readonly string[]) {
  return "<" + name + ' count="' + entries.length + '">' + entries.join("") + "</" + name + ">";
}

export const WORKBOOK_STYLES =
  '<styleSheet xmlns="' +
  SPREADSHEET_NS +
  '">' +
  styleTable("fonts", fontXml) +
  styleTable("fills", fillXml) +
  styleTable("borders", borderXml) +
  styleTable("cellStyleXfs", ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>']) +
  styleTable("cellXfs", cellFormatXml) +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
