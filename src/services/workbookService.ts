import { strToU8, zipSync } from "fflate";
import type { DataSource } from "typeorm";
import { WORKBOOK_PROGRAMS } from "../constants.js";
import { Contact } from "../entities/Contact.js";
import type { ProgramAssignment } from "../types/dto.js";
import { InputSanitizer } from "../utils/sanitizer.js";
import {
  CONTACT_SHEET,
  FIRM_SHEETS,
  SPREADSHEET_NS,
  WORKBOOK_STYLES,
  styleIndex,
  type CellStyle,
  type SheetLayout,
} from "./workbookLayout.js";

const COLUMNS = "ABCDEFG";
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const CONTENT_TYPES_NS = "http://schemas.openxmlformats.org/package/2006/content-types";
const PACKAGE_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const OFFICE_REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

type WorkbookProgram = ProgramAssignment["program"];
type CellValue = string | number;
type Sheet = { layout: SheetLayout; rows: CellValue[][] };

const knownPrograms = new Map<string, WorkbookProgram>([
  ...WORKBOOK_PROGRAMS.map((program) => [program.toLowerCase(), program] as const),
  ["cae", "Combat Arms Earplugs"],
  ["eaton", "Eaton Fire Litigation"],
]);

function matchProgram(label: string): WorkbookProgram | undefined {
  const names = InputSanitizer.parseDelimitedList(label.toLowerCase());
  const program = knownPrograms.get(names[0]);
  return program && names.every((name) => knownPrograms.get(name) === program)
    ? program
    : undefined;
}

function numericFirmId(value: string): CellValue {
  return /^(0|[1-9]\d{0,14})$/.test(value) ? Number(value) : value;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function excelText(value: string): string {
  return escapeXml(
    value
      // Excel interprets strings such as _x000D_ as encoded characters.
      .replaceAll(/_x[0-9a-f]{4}_/gi, (escape) => "_x005F_" + escape)
      .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, "")
  ).replaceAll("\r", "&#13;");
}

function rowXml(
  row: number,
  values: readonly CellValue[],
  styles: readonly CellStyle[],
  height?: number
) {
  const cells = values.map((value, index) => {
    const address = COLUMNS[index] + row;
    const start = '<c r="' + address + '" s="' + styleIndex(styles[index]) + '"';
    if (typeof value === "number") return start + "><v>" + value + "</v></c>";
    if (value === "") return start + "/>";
    return (
      start + ' t="inlineStr"><is><t xml:space="preserve">' + excelText(value) + "</t></is></c>"
    );
  });
  const size = height ? ' ht="' + height + '" customHeight="1"' : "";
  return '<row r="' + row + '"' + size + ">" + cells.join("") + "</row>";
}

function sheetXml({ layout, rows }: Sheet) {
  const range = "A1:" + COLUMNS[layout.widths.length - 1] + (layout.headers.length + rows.length);
  const columns = layout.widths.map((width, index) => {
    const column = index + 1;
    return '<col min="' + column + '" max="' + column + '" width="' + width + '" customWidth="1"/>';
  });
  const headings = layout.headers.map((header, index) =>
    rowXml(index + 1, header.values, header.styles, header.height)
  );
  const data = rows.map((values, index) =>
    rowXml(layout.headers.length + index + 1, values, layout.bodyStyles)
  );
  const active = layout.autoFilter ? ' tabSelected="1"' : "";
  return (
    '<worksheet xmlns="' +
    SPREADSHEET_NS +
    '">' +
    '<dimension ref="' +
    range +
    '"/><sheetViews><sheetView workbookViewId="0"' +
    active +
    '/></sheetViews><sheetFormatPr defaultRowHeight="15.75"/><cols>' +
    columns.join("") +
    "</cols><sheetData>" +
    headings.join("") +
    data.join("") +
    "</sheetData>" +
    (layout.autoFilter ? '<autoFilter ref="' + range + '"/>' : "") +
    '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>' +
    "</worksheet>"
  );
}

function relationship(id: number, type: string, target: string) {
  return (
    '<Relationship Id="rId' +
    id +
    '" Type="' +
    OFFICE_REL_NS +
    "/" +
    type +
    '" Target="' +
    target +
    '"/>'
  );
}

function archiveWorkbook(sheets: readonly Sheet[]): Buffer {
  const files: Record<string, Uint8Array> = {};
  const write = (path: string, xml: string) => {
    files[path] = strToU8(XML_DECLARATION + xml);
  };
  const worksheetPaths = sheets.map((sheet, index) => {
    const path = "worksheets/sheet" + (index + 1) + ".xml";
    write("xl/" + path, sheetXml(sheet));
    return path;
  });

  write(
    "[Content_Types].xml",
    '<Types xmlns="' +
      CONTENT_TYPES_NS +
      '">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' +
      XLSX_CONTENT_TYPE +
      '.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="' +
      XLSX_CONTENT_TYPE +
      '.styles+xml"/>' +
      worksheetPaths
        .map(
          (path) =>
            '<Override PartName="/xl/' +
            path +
            '" ContentType="' +
            XLSX_CONTENT_TYPE +
            '.worksheet+xml"/>'
        )
        .join("") +
      "</Types>"
  );
  write(
    "_rels/.rels",
    '<Relationships xmlns="' +
      PACKAGE_REL_NS +
      '">' +
      relationship(1, "officeDocument", "xl/workbook.xml") +
      "</Relationships>"
  );
  write(
    "xl/_rels/workbook.xml.rels",
    '<Relationships xmlns="' +
      PACKAGE_REL_NS +
      '">' +
      worksheetPaths.map((path, index) => relationship(index + 1, "worksheet", path)).join("") +
      relationship(sheets.length + 1, "styles", "styles.xml") +
      "</Relationships>"
  );
  write("xl/styles.xml", WORKBOOK_STYLES);

  const sheetNames = sheets.map(
    ({ layout }, index) =>
      '<sheet name="' +
      escapeXml(layout.name) +
      '" sheetId="' +
      (index + 1) +
      '" r:id="rId' +
      (index + 1) +
      '"/>'
  );
  const filterRange = "'" + CONTACT_SHEET.name + "'!$A$1:$G$" + (sheets[0].rows.length + 1);
  write(
    "xl/workbook.xml",
    '<workbook xmlns="' +
      SPREADSHEET_NS +
      '" xmlns:r="' +
      OFFICE_REL_NS +
      '"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
      sheetNames.join("") +
      '</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">' +
      escapeXml(filterRange) +
      "</definedName></definedNames></workbook>"
  );

  return Buffer.from(zipSync(files));
}

export class WorkbookService {
  constructor(private readonly dataSource: DataSource) {}

  async exportContacts(): Promise<{ content: Buffer; rowCount: number }> {
    const contacts = await this.dataSource.getRepository(Contact).find();
    const rows = contacts.flatMap((contact) => {
      const assignments = contact.program_assignments?.length
        ? contact.program_assignments
        : [
            {
              program: contact.client_name,
              firm_name: contact.law_firm_name,
              firm_ids: contact.law_firm_id,
            },
          ];
      return assignments.map((assignment) => ({
        contact,
        assignment,
        program: matchProgram(assignment.program),
      }));
    });
    const programOrder = (program: WorkbookProgram | undefined) =>
      program ? WORKBOOK_PROGRAMS.indexOf(program) : WORKBOOK_PROGRAMS.length;
    rows.sort(
      (left, right) =>
        programOrder(left.program) - programOrder(right.program) ||
        left.assignment.firm_name.localeCompare(right.assignment.firm_name) ||
        left.contact.last_name.localeCompare(right.contact.last_name) ||
        left.contact.first_name.localeCompare(right.contact.first_name) ||
        left.contact.contact_id - right.contact.contact_id
    );

    const sheets: Sheet[] = [
      {
        layout: CONTACT_SHEET,
        rows: rows.map(({ contact, assignment }) => [
          assignment.program,
          assignment.firm_name,
          numericFirmId(assignment.firm_ids),
          contact.last_name,
          contact.first_name,
          contact.email_address,
          contact.contact_id,
        ]),
      },
    ];
    for (const layout of FIRM_SHEETS) {
      const firms = new Map<string, [string, CellValue]>();
      for (const row of rows) {
        if (row.program !== layout.program) continue;
        const name = row.assignment.firm_name.trim();
        const ids = row.assignment.firm_ids.trim();
        if (!name && !ids) continue;
        const key = JSON.stringify([name.toLowerCase(), ids]);
        if (!firms.has(key)) firms.set(key, [name, numericFirmId(ids)]);
      }
      sheets.push({ layout, rows: [...firms.values()] });
    }

    return { content: archiveWorkbook(sheets), rowCount: rows.length };
  }
}
