import { constants } from "node:fs";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { Contact } from "../entities/Contact.js";
const textFields = [
    "first_name",
    "last_name",
    "client_id",
    "client_name",
    "law_firm_id",
    "law_firm_name",
];
const legacyCharacters = new Map([
    ["amp", "&"],
    ["quot", '"'],
    ["lt", "<"],
    ["gt", ">"],
    ["#x27", "'"],
    ["#x2F", "/"],
    ["#x5C", "\\"],
    ["#96", "`"],
]);
// A legacy client-list merge could split an entity at its semicolon.
const splitEntity = /&(?:amp;)*(?:amp|quot|lt|gt|#x27|#x2F|#x5C|#96)(?=[,\s]|$)/;
export function restoreLegacyContactText(value) {
    if (splitEntity.test(value))
        return undefined;
    return value.replace(/&(?:amp;)*(amp|quot|lt|gt|#x27|#x2F|#x5C|#96);/g, (entity, code) => {
        return legacyCharacters.get(code) ?? entity;
    });
}
export class RestoreContactPunctuation1796558400000 {
    async up(queryRunner) {
        if (!(await queryRunner.hasTable("contacts")))
            return;
        const repository = queryRunner.manager.getRepository(Contact);
        const contacts = await repository.find({ select: ["contact_id", ...textFields] });
        const updates = [];
        let fieldsForReview = 0;
        for (const contact of contacts) {
            const fields = {};
            for (const field of textFields) {
                const restored = restoreLegacyContactText(contact[field]);
                if (restored === undefined) {
                    fieldsForReview++;
                }
                else if (restored !== contact[field]) {
                    fields[field] = restored;
                }
            }
            if (Object.keys(fields).length > 0)
                updates.push({ id: contact.contact_id, fields });
        }
        if (updates.length > 0) {
            const options = queryRunner.connection.options;
            if (options.type === "sqljs" && options.location) {
                const { dir, name, ext } = path.parse(options.location);
                const backup = path.join(dir, `${name}-before-punctuation-cleanup${ext}`);
                try {
                    await copyFile(options.location, backup, constants.COPYFILE_EXCL);
                }
                catch (error) {
                    if (error.code !== "EEXIST")
                        throw error;
                }
            }
            for (const { id, fields } of updates)
                await repository.update(id, fields);
            console.log(`Restored punctuation in ${updates.length} contacts`);
        }
        if (fieldsForReview > 0) {
            console.warn(`${fieldsForReview} contact fields contain split HTML entities and need review`);
        }
    }
    async down() {
        throw new Error("To undo the punctuation cleanup, restore the database backup.");
    }
}
//# sourceMappingURL=RestoreContactPunctuation.js.map