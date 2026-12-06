import type { WORKBOOK_PROGRAMS } from "../constants.js";

export interface ProgramAssignment {
  program: (typeof WORKBOOK_PROGRAMS)[number];
  firm_name: string;
  firm_ids: string;
}

export interface CreateContactDto {
  contact_id: number | string;
  first_name: string;
  last_name: string;
  client_id: string;
  client_name: string;
  email_address: string;
  law_firm_id: string;
  law_firm_name: string;
  program_assignments?: ProgramAssignment[];
}

export interface UpdateContactDto extends CreateContactDto {
  // Same as CreateContactDto, allows changing contact_id
}
