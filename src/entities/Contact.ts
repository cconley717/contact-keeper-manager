import { Entity, PrimaryColumn, Column, Index } from "typeorm";
import type { ProgramAssignment } from "../types/dto.js";

@Entity("contacts")
export class Contact {
  @PrimaryColumn("integer")
  contact_id!: number;

  @Index()
  @Column("text", { default: "" })
  first_name: string = "";

  @Index()
  @Column("text", { default: "" })
  last_name: string = "";

  @Index()
  @Column("text", { default: "" })
  client_id: string = "";

  @Index()
  @Column("text", { default: "" })
  client_name: string = "";

  @Index()
  @Column("text", { default: "" })
  email_address: string = "";

  @Index()
  @Column("text", { default: "" })
  law_firm_id: string = "";

  @Index()
  @Column("text", { default: "" })
  law_firm_name: string = "";

  // Program assignments are optional. Existing contacts may have NULL here.
  @Column("simple-json", { nullable: true })
  program_assignments!: ProgramAssignment[] | null;
}
