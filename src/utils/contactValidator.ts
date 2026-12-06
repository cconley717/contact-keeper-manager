import { InputSanitizer } from "./sanitizer.js";
import { isPositiveInteger } from "./validation.js";
import { ERROR_MESSAGES, VALIDATION, WORKBOOK_PROGRAMS } from "../constants.js";
import type { CreateContactDto, ProgramAssignment } from "../types/dto.js";

export interface SanitizedContactData {
  contact_id: number;
  first_name: string;
  last_name: string;
  client_id: string;
  client_name: string;
  email_address: string;
  law_firm_id: string;
  law_firm_name: string;
  program_assignments?: ProgramAssignment[];
}

export interface ContactValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedData: SanitizedContactData;
}

/**
 * Validate and sanitize contact data for create/update operations
 * Implements fixes for issues #38-47
 */
export function validateContactData(data: CreateContactDto): ContactValidationResult {
  const errors: string[] = [];

  // Sanitize all input fields
  const sanitizedData = InputSanitizer.sanitizeContactData(data);

  // Validate required fields exist and are not empty
  if (!sanitizedData.contact_id) {
    errors.push("Contact ID is required and cannot be empty");
  }

  if (!sanitizedData.first_name || sanitizedData.first_name.trim() === "") {
    errors.push("First Name is required");
  }

  if (!sanitizedData.last_name || sanitizedData.last_name.trim() === "") {
    errors.push("Last Name is required");
  }

  // If any required field is missing, return early
  if (errors.length > 0) {
    return { isValid: false, errors, sanitizedData };
  }

  // Validate data types and formats
  if (!isPositiveInteger(sanitizedData.contact_id)) {
    errors.push(ERROR_MESSAGES.INVALID_CONTACT_ID);
  }

  if (!sanitizedData.email_address && InputSanitizer.parseDelimitedList(data.email_address).length) {
    errors.push("Enter valid email addresses separated by semicolons");
  }

  const assignments = data.program_assignments;
  if (assignments !== undefined) {
    if (!Array.isArray(assignments) || assignments.length > WORKBOOK_PROGRAMS.length) {
      errors.push("Program assignments must be a list with one entry per program");
    } else {
      const programs = new Set<ProgramAssignment["program"]>();
      const confirmed: ProgramAssignment[] = [];
      for (const assignment of assignments) {
        if (!assignment || !WORKBOOK_PROGRAMS.includes(assignment.program)) {
          errors.push("Select a program for each assignment");
          continue;
        }
        if (programs.has(assignment.program)) {
          errors.push(`Only one assignment is allowed for ${assignment.program}`);
          continue;
        }
        const { firm_name, firm_ids } = assignment;
        if (
          typeof firm_name !== "string" || !firm_name.trim() ||
          typeof firm_ids !== "string" || !firm_ids.trim() ||
          firm_name.length > VALIDATION.MAX_STRING_LENGTH ||
          firm_ids.length > VALIDATION.MAX_STRING_LENGTH
        ) {
          errors.push(`Enter a firm name and firm ID(s) for ${assignment.program}`);
          continue;
        }
        programs.add(assignment.program);
        confirmed.push({
          program: assignment.program,
          firm_name: firm_name.trim(),
          firm_ids: firm_ids.trim(),
        });
      }
      sanitizedData.program_assignments = confirmed;
    }
  }

  // Return validation result
  if (errors.length > 0) {
    return { isValid: false, errors, sanitizedData };
  }

  const contactValidationResult: ContactValidationResult = {
    isValid: true,
    errors: [],
    sanitizedData,
  };

  return contactValidationResult;
}
