import { z } from "zod";
import { CompetencyTypeSchema, RequirementKindSchema } from "./classification.ts";
import { CompetencyRefSchema } from "./analytics.ts";
import { SOURCE_SLUGS } from "./job.ts";

// Esquema para ImportRun
export const ImportRunSchema = z.object({
    id: z.number().int(),
    source: z.enum(SOURCE_SLUGS),
    startedAt: z.string(),
    finishedAt: z.string().nullable(),
    status: z.enum(["running", "succeeded", "failed"]),
    newCount: z.number().int().nonnegative(),
    updatedCount: z.number().int().nonnegative(),
    errorCount: z.number().int().nonnegative(),
    errorMessage: z.string().nullable()
});
export type ImportRun = z.infer<typeof ImportRunSchema>;

// Esquema para PendingCompetency
export const PendingCompetencySchema = z.object({
    id: z.number().int(),
    name: z.string(),
    type: CompetencyTypeSchema,
    uses: z.number().int().nonnegative(),
    aliases: z.array(z.string())
});
export type PendingCompetency = z.infer<typeof PendingCompetencySchema>;

// Esquema para ApproveCompetency
export const ApproveCompetencySchema = z.object({
    name: z.string().trim().min(1).max(40),
    type: CompetencyTypeSchema
});
export type ApproveCompetency = z.infer<typeof ApproveCompetencySchema>;

// Esquema para MergeCompetency
export const MergeCompetencySchema = z.object({
    intoId: z.number().int().positive()
});
export type MergeCompetency = z.infer<typeof MergeCompetencySchema>;

// Esquema para ReviewJob
export const ReviewJobSchema = z.object({
    id: z.number().int(),
    title: z.string(),
    source: z.enum(SOURCE_SLUGS),
    originalUrl: z.string(),
    status: z.enum(["pending", "classified", "needs_review"]),
    classifiedAt: z.string().nullable(),
    reviewedAt: z.string().nullable()
});
export type ReviewJob = z.infer<typeof ReviewJobSchema>;

// Esquema para RequirementOptionView
export const RequirementOptionViewSchema = CompetencyRefSchema.extend({
    isApproved: z.boolean()
});
export type RequirementOptionView = z.infer<typeof RequirementOptionViewSchema>;

// Esquema para RequirementGroup
export const RequirementGroupSchema = z.object({
    id: z.number().int(),
    kind: RequirementKindSchema,
    options: z.array(RequirementOptionViewSchema)
});
export type RequirementGroup = z.infer<typeof RequirementGroupSchema>;

// Esquema para RequirementsInput
export const RequirementsInputSchema = z.array(z.object({
    kind: RequirementKindSchema,
    competencyIds: z.array(z.number().int().positive()).min(1).max(6)
})).max(20);
export type RequirementsInput = z.infer<typeof RequirementsInputSchema>;

// Esquema para AuditEntry
export const AuditEntrySchema = z.object({
    id: z.number().int(),
    adminEmail: z.string(),
    action: z.enum(["approve_competency", "merge_competency", "reject_competency", "edit_requirements"]),
    target: z.string(),
    createdAt: z.string()
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;

