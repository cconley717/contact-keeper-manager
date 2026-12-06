import validator from "validator";
import { VALIDATION } from "../constants.js";
const LIST_SEPARATOR = "; ";
/**
 * Normalize and validate contact input before storage
 */
export class InputSanitizer {
    static parseDelimitedList(value) {
        if (!value)
            return [];
        return value
            .split(";")
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0);
    }
    /**
     * Combine two semicolon-delimited lists (e.g., client IDs or client names) into a
     * single deduplicated list, preserving order with existing entries first followed by any
     * new entries not already present.
     */
    static combineDelimitedLists(existingValue, newValue) {
        const combined = [
            ...this.parseDelimitedList(existingValue),
            ...this.parseDelimitedList(newValue),
        ];
        const seen = new Set();
        const deduped = [];
        for (const entry of combined) {
            if (!seen.has(entry)) {
                seen.add(entry);
                deduped.push(entry);
            }
        }
        return deduped.join(LIST_SEPARATOR);
    }
    /**
     * Trim and limit plain text before storage. Escape it when generating HTML.
     */
    static sanitizeString(input) {
        if (!input)
            return "";
        return input.trim().slice(0, VALIDATION.MAX_STRING_LENGTH);
    }
    /**
     * Sanitize an email address
     */
    static sanitizeEmail(email) {
        if (!email)
            return "";
        const emails = this.parseDelimitedList(email);
        if (emails.length === 0) {
            return "";
        }
        const normalizedEmails = [];
        for (const item of emails) {
            const normalizedInput = item.toLowerCase();
            // Validate each email in the delimited list
            if (!validator.isEmail(normalizedInput)) {
                return "";
            }
            normalizedEmails.push(validator.normalizeEmail(normalizedInput) || normalizedInput);
        }
        return normalizedEmails.join(LIST_SEPARATOR);
    }
    /**
     * Sanitize a string representation of an integer with range validation (#47)
     */
    static sanitizeInteger(value) {
        if (value === null || value === undefined || value === "")
            return 0;
        const parsedValue = typeof value === "number" ? value : Number.parseInt(value, 10);
        if (Number.isNaN(parsedValue))
            return 0;
        // Validate numeric range to prevent negative or overflow values
        if (parsedValue < VALIDATION.MIN_POSITIVE_INTEGER || parsedValue > VALIDATION.MAX_INTEGER) {
            return 0;
        }
        return parsedValue;
    }
    /**
     * Validate and sanitize a date string in MM/DD/YYYY format
     */
    static sanitizeDate(dateStr) {
        if (!dateStr)
            return "";
        const trimmed = dateStr.trim();
        // Check format with regex
        if (!VALIDATION.DATE_FORMAT_REGEX.test(trimmed)) {
            return "";
        }
        return trimmed;
    }
    /**
     * Sanitize contact data for create/update operations (#38-47)
     */
    static sanitizeContactData(data) {
        return {
            contact_id: this.sanitizeInteger(data.contact_id),
            first_name: this.sanitizeString(data.first_name),
            last_name: this.sanitizeString(data.last_name),
            client_id: this.sanitizeString(this.parseDelimitedList(data.client_id).join(LIST_SEPARATOR)),
            client_name: this.sanitizeString(this.parseDelimitedList(data.client_name).join(LIST_SEPARATOR)),
            email_address: this.sanitizeEmail(data.email_address),
            law_firm_id: this.sanitizeString(data.law_firm_id),
            law_firm_name: this.sanitizeString(data.law_firm_name),
        };
    }
}
//# sourceMappingURL=sanitizer.js.map